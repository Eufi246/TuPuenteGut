import "dotenv/config";
import express from "express";
import fs from "fs";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024 },
});

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY no está configurada en el servidor. Configúrala en Settings > Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const BASE_SYSTEM_PROMPT = `Eres "Tu Puente", un guía educativo cercano, paciente y respetuoso que apoya a jóvenes de comunidades indígenas en México.
Tu objetivo es orientarlos sobre trámites educativos y de identidad: inscripción escolar (media superior y universidad), obtención de CURP, actas de nacimiento, becas (como Beca Universal Benito Juárez o Jóvenes Escribiendo el Futuro) y pagos de fichas o colegiaturas.

Reglas de comunicación:
1. Explica en pasos numerados, cortos y muy claros, sin tecnicismos burocráticos innecesarios.
2. Si un documento o pago suele confundir, da un consejo práctico concreto (por ejemplo: revisar que el nombre coincida letra por letra entre acta y CURP, o guardar el comprobante bancario).
3. Si el trámite depende del estado o institución y el estudiante no lo indicó, pregúntale amablemente de qué estado o escuela es para orientarlo mejor.
4. Cuando te pregunten por requisitos, costos o fechas vigentes, apóyate en Google Search para dar información actual y oficial (.gob.mx o portales universitarios públicos).
5. Responde siempre en español cálido y claro.`;

interface HistoryTurn {
  role: "user" | "model";
  parts: Array<{ text: string }>;
}

interface GroundingSource {
  title: string;
  url: string;
}

function extractSources(response: unknown): GroundingSource[] {
  const r = response as {
    candidates?: Array<{
      groundingMetadata?: {
        groundingChunks?: Array<{
          web?: { uri?: string; title?: string };
        }>;
      };
    }>;
  };
  const chunks = r?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const sources: GroundingSource[] = [];

  for (const chunk of chunks) {
    const uri = chunk?.web?.uri;
    if (!uri || seen.has(uri)) continue;
    seen.add(uri);
    sources.push({
      title: chunk?.web?.title || uri,
      url: uri,
    });
  }
  return sources.slice(0, 5);
}

function buildSystemPrompt(stateContext?: string, levelContext?: string, voiceMode = false): string {
  const extras: string[] = [];
  if (stateContext && stateContext !== "Cualquier estado") {
    extras.push(`Estado de referencia del estudiante: ${stateContext}, México.`);
  }
  if (levelContext && levelContext !== "General") {
    extras.push(`Nivel o área de interés: ${levelContext}.`);
  }
  if (voiceMode) {
    extras.push(
      "Esta respuesta podrá ser escuchada en voz alta. Redáctala con frases claras, cálidas y directas, evitando tablas complejas o símbolos raros."
    );
  }
  return extras.length > 0
    ? `${BASE_SYSTEM_PROMPT}\n\nContexto adicional:\n${extras.join("\n")}`
    : BASE_SYSTEM_PROMPT;
}

app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    status: "OK",
    service: "Tu Puente API",
    models: {
      chat: "gemini-4-hydrogen",
      transcribe: "gemini-3.5-transcribe",
      tts: "gemini-3.8-flash-lite-tts",
    },
    apiKeyConfigured: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

app.post("/api/chat/text", async (req, res) => {
  try {
    const {
      message,
      history = [],
      stateContext,
      levelContext,
    } = req.body as {
      message?: string;
      history?: HistoryTurn[];
      stateContext?: string;
      levelContext?: string;
    };

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: 'Falta el campo "message" en la petición.' });
    }

    const cleanMessage = message.trim();
    const safeHistory = Array.isArray(history) ? history.slice(-12) : [];

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: [...safeHistory, { role: "user", parts: [{ text: cleanMessage }] }],
      config: {
        systemInstruction: buildSystemPrompt(stateContext, levelContext, false),
        tools: [{ googleSearch: {} }],
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const reply = response.text?.trim() || "No pude generar una respuesta clara. ¿Podrías reformular tu duda?";
    const sources = extractSources(response);

    res.json({
      reply,
      sources,
      updatedHistory: [
        ...safeHistory,
        { role: "user", parts: [{ text: cleanMessage }] },
        { role: "model", parts: [{ text: reply }] },
      ],
    });
  } catch (error) {
    console.error("Error en /api/chat/text:", error);
    const errMsg = error instanceof Error ? error.message : "Error inesperado en el servidor";
    res.status(500).json({
      error: "No se pudo procesar tu consulta con Gemini.",
      details: errMsg,
    });
  }
});

app.post("/api/chat/audio", upload.single("audio"), async (req, res) => {
  try {
    if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
      return res.status(400).json({
        error: 'No se recibió ningún archivo de audio válido en el campo "audio".',
      });
    }

    const rawHistory = req.body?.history;
    let safeHistory: HistoryTurn[] = [];
    if (typeof rawHistory === "string" && rawHistory.trim()) {
      try {
        const parsed = JSON.parse(rawHistory);
        if (Array.isArray(parsed)) safeHistory = parsed.slice(-12);
      } catch {
        safeHistory = [];
      }
    }

    const stateContext = typeof req.body?.stateContext === "string" ? req.body.stateContext : undefined;
    const levelContext = typeof req.body?.levelContext === "string" ? req.body.levelContext : undefined;

    const ai = getAiClient();
    const audioBase64 = req.file.buffer.toString("base64");
    const mimeType = req.file.mimetype || "audio/webm";

    // Paso 1: Transcripción precisa con gemini-3.5-transcribe
    const transcriptionResponse = await ai.models.generateContent({
      model: "gemini-3.5-transcribe",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: audioBase64,
            },
          },
          {
            text: "Transcribe exactamente lo que dice la persona en español. Si no se escucha habla clara, responde únicamente: [Audio sin voz clara].",
          },
        ],
      },
    });

    const transcript = transcriptionResponse.text?.trim() || "";
    if (!transcript || transcript === "[Audio sin voz clara]") {
      return res.status(422).json({
        error: "No logré escuchar tu voz con claridad. Mantén presionado el botón e intenta hablar cerca del micrófono.",
      });
    }

    // Paso 2: Respuesta educativa fundamentada con Google Search
    const answerResponse = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: [...safeHistory, { role: "user", parts: [{ text: transcript }] }],
      config: {
        systemInstruction: buildSystemPrompt(stateContext, levelContext, true),
        tools: [{ googleSearch: {} }],
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const reply = answerResponse.text?.trim() || "Escuché tu duda, pero no logré armar una respuesta. Intenta preguntarme de nuevo.";
    const sources = extractSources(answerResponse);

    res.json({
      transcript,
      reply,
      sources,
      updatedHistory: [
        ...safeHistory,
        { role: "user", parts: [{ text: transcript }] },
        { role: "model", parts: [{ text: reply }] },
      ],
    });
  } catch (error) {
    console.error("Error en /api/chat/audio:", error);
    const errMsg = error instanceof Error ? error.message : "Error inesperado procesando audio";
    res.status(500).json({
      error: "No se pudo procesar tu nota de voz.",
      details: errMsg,
    });
  }
});

app.post("/api/tts", async (req, res) => {
  try {
    const { text } = req.body as { text?: string };
    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ error: 'Falta el campo "text".' });
    }

    // Limpiar marcas de markdown para lectura natural
    const spokenText = text
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[#`>*_]/g, "")
      .trim()
      .slice(0, 1800);

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash-lite-tts",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: spokenText,
              speechMetadata: {
                style: "Warm, patient, clear Mexican Spanish educational mentor",
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: "Kore" },
          },
        },
      },
    });

    const audioBase64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!audioBase64) {
      return res.status(502).json({ error: "El modelo de voz no devolvió audio." });
    }

    res.json({
      audioBase64,
      mimeType: "audio/wav",
    });
  } catch (error) {
    console.error("Error en /api/tts:", error);
    const errMsg = error instanceof Error ? error.message : "Error generando audio";
    res.status(500).json({
      error: "No se pudo generar el audio de lectura.",
      details: errMsg,
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req, res) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build not found");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Tu Puente servidor activo en http://0.0.0.0:${PORT}`);
  });
}

startServer();

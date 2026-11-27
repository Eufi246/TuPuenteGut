import "dotenv/config";
import express from "express";
import fs from "fs";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024 },
});

type ConversationLanguage = "auto" | "espanol" | "maya" | "nahuatl";
type DetectedLanguage = "espanol" | "maya" | "nahuatl";

function getAiClient(apiVersion = "v1beta"): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY no está configurada en el servidor. Configúrala en Settings > Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion,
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
4. Indica siempre los portales oficiales correspondientes (.gob.mx o sitios universitarios públicos) y aclara cuando las fechas dependan de la convocatoria vigente.
5. Detección automática de idioma y conversación en Maya, Náhuatl o Español:
   - Detecta automáticamente el idioma en el que te escribe o habla el estudiante en su último mensaje: Maya yucateco (Maaya t'aan), Náhuatl (Nāhuatl) o Español.
   - Si el estudiante escribe o habla en Maya (Maaya t'aan), responde íntegramente en Maya yucateco claro, natural y respetuoso, e indica detectedLanguage="maya".
   - Si el estudiante escribe o habla en Náhuatl (Nāhuatl), responde íntegramente en Náhuatl claro, natural y respetuoso, e indica detectedLanguage="nahuatl".
   - Si el estudiante escribe o habla en Español, responde en Español cálido y claro, e indica detectedLanguage="espanol".
   - Si el estudiante pide explícitamente conversar o que le respondas en Maya o en Náhuatl, cambia inmediatamente a ese idioma.
   - Conserva sin traducir únicamente siglas o nombres propios oficiales necesarios para el trámite (por ejemplo: CURP, gob.mx/curp, SEP, Beca Benito Juárez).`;

const MULTILINGUAL_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    detectedLanguage: {
      type: Type.STRING,
      enum: ["espanol", "maya", "nahuatl"],
      description:
        "Idioma detectado en la entrada del estudiante (o idioma solicitado): 'maya' para Maya/Maaya t'aan, 'nahuatl' para Náhuatl, 'espanol' para Español.",
    },
    reply: {
      type: Type.STRING,
      description:
        "Respuesta completa en Markdown claro y accesible (usando pasos numerados cuando aplique), redactada completamente en el idioma indicado en detectedLanguage.",
    },
  },
  required: ["detectedLanguage", "reply"],
};

interface HistoryTurn {
  role: "user" | "model";
  parts: Array<{ text: string }>;
}

function normalizeLanguagePreference(value: unknown): ConversationLanguage {
  if (value === "maya" || value === "nahuatl" || value === "espanol") {
    return value;
  }
  return "auto";
}

function buildSystemPrompt(
  stateContext?: string,
  levelContext?: string,
  voiceMode = false,
  languagePreference: ConversationLanguage = "auto"
): string {
  const extras: string[] = [];
  if (stateContext && stateContext !== "Cualquier estado") {
    extras.push(`Estado de referencia del estudiante: ${stateContext}, México.`);
  }
  if (levelContext && levelContext !== "General") {
    extras.push(`Nivel o área de interés: ${levelContext}.`);
  }
  if (languagePreference === "maya") {
    extras.push(
      "Preferencia explícita de idioma: responde íntegramente en Maya yucateco (Maaya t'aan) y establece detectedLanguage='maya'."
    );
  } else if (languagePreference === "nahuatl") {
    extras.push(
      "Preferencia explícita de idioma: responde íntegramente en Náhuatl (Nāhuatl) y establece detectedLanguage='nahuatl'."
    );
  } else if (languagePreference === "espanol") {
    extras.push(
      "Preferencia explícita de idioma: responde en Español y establece detectedLanguage='espanol'."
    );
  } else {
    extras.push(
      "Modo de idioma automático: detecta si la entrada está en Maya, Náhuatl o Español, y responde exactamente en ese mismo idioma."
    );
  }
  if (voiceMode) {
    extras.push(
      "Esta respuesta podrá ser escuchada en voz alta. Redáctala con frases claras, cálidas y directas, evitando tablas complejas o símbolos raros."
    );
  }
  return `${BASE_SYSTEM_PROMPT}\n\nContexto adicional:\n${extras.join("\n")}`;
}

function parseStructuredReply(
  rawText: string | undefined,
  fallbackLanguage: ConversationLanguage
): { detectedLanguage: DetectedLanguage; reply: string } {
  const defaultLang: DetectedLanguage =
    fallbackLanguage === "auto" ? "espanol" : fallbackLanguage;
  const trimmed = rawText?.trim() || "";
  if (!trimmed) {
    return {
      detectedLanguage: defaultLang,
      reply: "No pude generar una respuesta clara. ¿Podrías reformular tu duda?",
    };
  }
  try {
    const parsed = JSON.parse(trimmed) as {
      detectedLanguage?: string;
      reply?: string;
    };
    const lang: DetectedLanguage =
      parsed.detectedLanguage === "maya" ||
      parsed.detectedLanguage === "nahuatl" ||
      parsed.detectedLanguage === "espanol"
        ? parsed.detectedLanguage
        : defaultLang;
    const reply =
      typeof parsed.reply === "string" && parsed.reply.trim()
        ? parsed.reply.trim()
        : trimmed;
    return { detectedLanguage: lang, reply };
  } catch {
    return { detectedLanguage: defaultLang, reply: trimmed };
  }
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  try {
    return JSON.stringify(error);
  } catch {
    return "Error inesperado en el servidor";
  }
}

function isQuotaOrRateLimitError(error: unknown): boolean {
  const raw = getErrorMessage(error);
  return (
    raw.includes("RESOURCE_EXHAUSTED") ||
    raw.includes('"code":429') ||
    raw.includes("429")
  );
}

function isDailyQuotaError(error: unknown): boolean {
  const raw = getErrorMessage(error);
  return (
    raw.includes("PerDay") ||
    raw.includes("requests per day") ||
    raw.includes("FreeTier")
  );
}

function isTransientError(error: unknown): boolean {
  const raw = getErrorMessage(error);
  return (
    raw.includes("UNAVAILABLE") ||
    raw.includes('"code":503') ||
    raw.includes('"code":500') ||
    raw.includes("ECONNRESET") ||
    raw.includes("ETIMEDOUT")
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let hydrogenCooldownUntil = 0;
let transcribeCooldownUntil = 0;

const DAILY_QUOTA_COOLDOWN_MS = 15 * 60 * 1000;

async function generateChatWithFallback(params: {
  ai: GoogleGenAI;
  contents: Array<HistoryTurn | { role: "user"; parts: Array<{ text: string }> }>;
  systemInstruction: string;
}) {
  const { ai, contents, systemInstruction } = params;
  const primaryModel = "gemini-4-hydrogen";
  const fallbackModel = "gemini-3.1-flash-lite";

  if (Date.now() >= hydrogenCooldownUntil) {
    try {
      return await ai.models.generateContent({
        model: primaryModel,
        contents,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: MULTILINGUAL_RESPONSE_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
    } catch (primaryError) {
      const quotaHit = isQuotaOrRateLimitError(primaryError);
      const transientHit = isTransientError(primaryError);

      if (quotaHit && isDailyQuotaError(primaryError)) {
        hydrogenCooldownUntil = Date.now() + DAILY_QUOTA_COOLDOWN_MS;
        console.warn(
          `Modelo principal ${primaryModel} alcanzó cuota diaria; usando ${fallbackModel} temporalmente.`
        );
      } else if (transientHit || quotaHit) {
        await sleep(900);
        try {
          return await ai.models.generateContent({
            model: primaryModel,
            contents,
            config: {
              systemInstruction,
              responseMimeType: "application/json",
              responseSchema: MULTILINGUAL_RESPONSE_SCHEMA,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          });
        } catch (retryError) {
          if (!isQuotaOrRateLimitError(retryError) && !isTransientError(retryError)) {
            throw retryError;
          }
          if (isQuotaOrRateLimitError(retryError) && isDailyQuotaError(retryError)) {
            hydrogenCooldownUntil = Date.now() + DAILY_QUOTA_COOLDOWN_MS;
          }
          console.warn(
            `Modelo principal ${primaryModel} sin disponibilidad; cambiando a ${fallbackModel}.`
          );
        }
      } else {
        throw primaryError;
      }
    }
  }

  try {
    return await ai.models.generateContent({
      model: fallbackModel,
      contents,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: MULTILINGUAL_RESPONSE_SCHEMA,
      },
    });
  } catch (fallbackError) {
    if (
      (isTransientError(fallbackError) ||
        (isQuotaOrRateLimitError(fallbackError) && !isDailyQuotaError(fallbackError)))
    ) {
      await sleep(1200);
      return await ai.models.generateContent({
        model: fallbackModel,
        contents,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: MULTILINGUAL_RESPONSE_SCHEMA,
        },
      });
    }
    throw fallbackError;
  }
}

async function transcribeAudioWithFallback(params: {
  ai: GoogleGenAI;
  mimeType: string;
  audioBase64: string;
}) {
  const { ai, mimeType, audioBase64 } = params;
  const parts = [
    {
      inlineData: {
        mimeType,
        data: audioBase64,
      },
    },
    {
      text: "Transcribe exactamente lo que dice la persona respetando su idioma original (Español, Maya yucateco / Maaya t'aan o Náhuatl). NO traduzcas al español si habla en maya o náhuatl. Si no se escucha habla clara, responde únicamente: [Audio sin voz clara].",
    },
  ];

  if (Date.now() >= transcribeCooldownUntil) {
    try {
      return await ai.models.generateContent({
        model: "gemini-3.5-transcribe",
        contents: { parts },
      });
    } catch (primaryError) {
      if (isQuotaOrRateLimitError(primaryError) && isDailyQuotaError(primaryError)) {
        transcribeCooldownUntil = Date.now() + DAILY_QUOTA_COOLDOWN_MS;
      } else if (isTransientError(primaryError) || isQuotaOrRateLimitError(primaryError)) {
        await sleep(800);
        try {
          return await ai.models.generateContent({
            model: "gemini-3.5-transcribe",
            contents: { parts },
          });
        } catch (retryError) {
          if (!isQuotaOrRateLimitError(retryError) && !isTransientError(retryError)) {
            throw retryError;
          }
          if (isQuotaOrRateLimitError(retryError) && isDailyQuotaError(retryError)) {
            transcribeCooldownUntil = Date.now() + DAILY_QUOTA_COOLDOWN_MS;
          }
        }
      } else {
        throw primaryError;
      }

      console.warn(
        "Modelo gemini-3.5-transcribe sin cuota disponible; usando respaldo gemini-3.1-flash-lite para transcripción."
      );
    }
  }

  return await ai.models.generateContent({
    model: "gemini-3.1-flash-lite",
    contents: { parts },
  });
}

function formatGeminiError(error: unknown): { status: number; details: string } {
  const raw = getErrorMessage(error);
  if (isQuotaOrRateLimitError(error)) {
    return {
      status: 429,
      details:
        "Se alcanzó el límite de cuota gratuita de la API de Gemini (429 RESOURCE_EXHAUSTED). Espera unos minutos o configura una clave de API con facturación habilitada en Settings > Secrets para ampliar tu cuota.",
    };
  }
  if (
    raw.includes("PERMISSION_DENIED") ||
    raw.includes("API_KEY_INVALID") ||
    raw.includes('"code":403') ||
    raw.includes('"code":400')
  ) {
    return {
      status: 403,
      details:
        "La clave de API de Gemini no tiene permisos o no es válida. Verifica GEMINI_API_KEY en Settings > Secrets.",
    };
  }
  return { status: 500, details: raw };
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
    supportedLanguages: ["espanol", "maya", "nahuatl"],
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
      languagePreference,
    } = req.body as {
      message?: string;
      history?: HistoryTurn[];
      stateContext?: string;
      levelContext?: string;
      languagePreference?: string;
    };

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: 'Falta el campo "message" en la petición.' });
    }

    const cleanMessage = message.trim();
    const safeHistory = Array.isArray(history) ? history.slice(-12) : [];
    const safeLang = normalizeLanguagePreference(languagePreference);

    const ai = getAiClient();
    const response = await generateChatWithFallback({
      ai,
      contents: [...safeHistory, { role: "user", parts: [{ text: cleanMessage }] }],
      systemInstruction: buildSystemPrompt(stateContext, levelContext, false, safeLang),
    });

    const { detectedLanguage, reply } = parseStructuredReply(response.text, safeLang);

    res.json({
      reply,
      detectedLanguage,
      sources: [],
      updatedHistory: [
        ...safeHistory,
        { role: "user", parts: [{ text: cleanMessage }] },
        { role: "model", parts: [{ text: reply }] },
      ],
    });
  } catch (error) {
    console.error("Error en /api/chat/text:", error);
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({
      error: "No se pudo procesar tu consulta con Gemini.",
      details: formatted.details,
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

    const stateContext =
      typeof req.body?.stateContext === "string" ? req.body.stateContext : undefined;
    const levelContext =
      typeof req.body?.levelContext === "string" ? req.body.levelContext : undefined;
    const safeLang = normalizeLanguagePreference(req.body?.languagePreference);

    const ai = getAiClient();
    const audioBase64 = req.file.buffer.toString("base64");
    const mimeType = (req.file.mimetype || "audio/webm").split(";")[0].trim() || "audio/webm";

    // Paso 1: Transcripción multilingüe (Español, Maya o Náhuatl) sin traducir
    const transcriptionResponse = await transcribeAudioWithFallback({
      ai,
      mimeType,
      audioBase64,
    });

    const transcript = transcriptionResponse.text?.trim() || "";
    if (!transcript || transcript === "[Audio sin voz clara]") {
      return res.status(422).json({
        error:
          "No logré escuchar tu voz con claridad. Mantén presionado el botón e intenta hablar cerca del micrófono.",
      });
    }

    // Paso 2: Respuesta educativa clara en el idioma detectado o solicitado
    const answerResponse = await generateChatWithFallback({
      ai,
      contents: [...safeHistory, { role: "user", parts: [{ text: transcript }] }],
      systemInstruction: buildSystemPrompt(stateContext, levelContext, true, safeLang),
    });

    const { detectedLanguage, reply } = parseStructuredReply(answerResponse.text, safeLang);

    res.json({
      transcript,
      reply,
      detectedLanguage,
      sources: [],
      updatedHistory: [
        ...safeHistory,
        { role: "user", parts: [{ text: transcript }] },
        { role: "model", parts: [{ text: reply }] },
      ],
    });
  } catch (error) {
    console.error("Error en /api/chat/audio:", error);
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({
      error: "No se pudo procesar tu nota de voz.",
      details: formatted.details,
    });
  }
});

app.post("/api/tts", async (req, res) => {
  try {
    const { text, language } = req.body as {
      text?: string;
      language?: DetectedLanguage;
    };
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

    const styleByLanguage =
      language === "maya"
        ? "Warm, patient, clear educational mentor speaking in Yucatec Maya"
        : language === "nahuatl"
        ? "Warm, patient, clear educational mentor speaking in Nahuatl"
        : "Warm, patient, clear Mexican Spanish educational mentor";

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
                style: styleByLanguage,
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
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({
      error: "No se pudo generar el audio de lectura.",
      details: formatted.details,
    });
  }
});

// Garantizar que ninguna petición o error en /api/* caiga al catch-all HTML de Vite/SPA
app.use("/api", (_req, res) => {
  res.status(404).json({
    error: "Ruta de API no encontrada.",
    details: "La ruta solicitada bajo /api no existe.",
  });
});

app.use(
  "/api",
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error("Error no controlado en /api:", err);
    if (err instanceof multer.MulterError) {
      const msg =
        err.code === "LIMIT_FILE_SIZE"
          ? "La grabación de audio supera el tamaño máximo permitido (12 MB)."
          : `Error al recibir el archivo de audio (${err.message}).`;
      return res.status(400).json({ error: msg, details: err.message });
    }
    if (err instanceof SyntaxError && "body" in err) {
      return res.status(400).json({
        error: "El cuerpo JSON de la petición es inválido.",
        details: err.message,
      });
    }
    const formatted = formatGeminiError(err);
    return res.status(formatted.status).json({
      error: "Error interno en el servidor de API.",
      details: formatted.details,
    });
  }
);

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
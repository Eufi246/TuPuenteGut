import React, { useEffect, useRef, useState } from "react";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import {
  Check,
  Copy,
  CreditCard,
  FileText,
  GraduationCap,
  IdCard,
  MessageSquareText,
  Mic,
  Monitor,
  RotateCcw,
  School,
  Send,
  Smartphone,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  EDUCATION_LEVELS,
  MEXICAN_STATES,
  TRAMITES_DATA,
} from "../data/tramites";
import {
  ChatMessage,
  ConversationLanguage,
  DetectedLanguage,
  HistoryTurn,
  InputMode,
  TramiteItem,
} from "../types";
import { MarkdownMessage } from "./MarkdownMessage";

const LANGUAGE_LABELS: Record<DetectedLanguage, string> = {
  espanol: "Español",
  maya: "Maya (Maaya t'aan)",
  nahuatl: "Náhuatl",
};

const INDIGENOUS_SAMPLE_PROMPTS: Array<{
  id: string;
  languageLabel: string;
  prompt: string;
}> = [
  {
    id: "sample-maya",
    languageLabel: "Maya",
    prompt: "Bix a beel, ¿bix je'el in jóok'sik in CURP?",
  },
  {
    id: "sample-nahuatl",
    languageLabel: "Náhuatl",
    prompt: "Cualli tonalli, ¿quenijkatsaj uelis nikisas noCURP?",
  },
];

interface AssistantWorkspaceProps {
  pendingTramite: TramiteItem | null;
  onClearPendingTramite: () => void;
  resetSignal: number;
}

type FrameMode = "desktop" | "mobile";

function getTramiteIcon(id: string) {
  switch (id) {
    case "curp":
      return <IdCard className="w-4 h-4 text-[#C8195B] shrink-0" />;
    case "acta":
      return <FileText className="w-4 h-4 text-[#C8195B] shrink-0" />;
    case "inscripcion":
      return <School className="w-4 h-4 text-[#226628] shrink-0" />;
    case "becas":
      return <GraduationCap className="w-4 h-4 text-[#226628] shrink-0" />;
    case "pagos":
      return <CreditCard className="w-4 h-4 text-[#9A7148] shrink-0" />;
    default:
      return <FileText className="w-4 h-4 text-[#9A7148] shrink-0" />;
  }
}

function formatTimeNow(): string {
  return new Date().toLocaleTimeString("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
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

function getAiClient(apiVersion = "v1beta"): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY no está configurada. Configúrala en Settings > Secrets o en tu archivo .env."
    );
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion,
  });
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
      reply:
        "No pude generar una respuesta clara. ¿Podrías reformular tu duda?",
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

function formatGeminiErrorMessage(error: unknown): string {
  const raw =
    error instanceof Error ? error.message : "Error inesperado al consultar Gemini.";
  if (raw.includes("RESOURCE_EXHAUSTED") || raw.includes('"code":429')) {
    return "Se alcanzó el límite de cuota de la API de Gemini (429 RESOURCE_EXHAUSTED). Verifica tu plan o selecciona una clave de API con facturación habilitada en Settings > Secrets.";
  }
  if (
    raw.includes("PERMISSION_DENIED") ||
    raw.includes("API_KEY_INVALID") ||
    raw.includes('"code":403')
  ) {
    return "La clave de API de Gemini no tiene permisos o no es válida. Verifica GEMINI_API_KEY en Settings > Secrets.";
  }
  return raw;
}

async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export const AssistantWorkspace: React.FC<AssistantWorkspaceProps> = ({
  pendingTramite,
  onClearPendingTramite,
  resetSignal,
}) => {
  const [frameMode, setFrameMode] = useState<FrameMode>("desktop");
  const [inputMode, setInputMode] = useState<InputMode>("texto");
  const [selectedState, setSelectedState] = useState<string>("Cualquier estado");
  const [selectedLevel, setSelectedLevel] = useState<string>("General");
  const [selectedLanguage, setSelectedLanguage] =
    useState<ConversationLanguage>("auto");

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [history, setHistory] = useState<HistoryTurn[]>([]);
  const [textInput, setTextInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [autoSpeakVoice, setAutoSpeakVoice] = useState(true);

  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedGuideId, setSelectedGuideId] = useState<string>("curp");

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  useEffect(() => {
    if (resetSignal > 0) {
      handleResetChat();
    }
  }, [resetSignal]);

  useEffect(() => {
    if (pendingTramite) {
      setSelectedGuideId(pendingTramite.id);
      setInputMode("texto");
      void sendTextMessage(pendingTramite.prompt);
      onClearPendingTramite();
    }
  }, [pendingTramite]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
      }
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function stopCurrentAudio() {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingMessageId(null);
  }

  function handleResetChat() {
    stopCurrentAudio();
    setMessages([]);
    setHistory([]);
    setVoiceError(null);
    setTextInput("");
  }

  async function speakText(
    messageId: string,
    text: string,
    language?: DetectedLanguage
  ) {
    if (playingMessageId === messageId) {
      stopCurrentAudio();
      return;
    }

    stopCurrentAudio();
    setPlayingMessageId(messageId);

    try {
      const spokenText = text
        .replace(/\*\*(.*?)\*\*/g, "$1")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/[#`>*_]/g, "")
        .trim()
        .slice(0, 1800);

      if (spokenText) {
        const styleByLanguage =
          language === "maya"
            ? "Warm, patient, clear educational mentor speaking in Yucatec Maya"
            : language === "nahuatl"
            ? "Warm, patient, clear educational mentor speaking in Nahuatl"
            : "Warm, patient, clear Mexican Spanish educational mentor";

        const ai = getAiClient("v1beta");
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

        const inlineAudio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
        if (inlineAudio?.data) {
          const audio = new Audio(
            `data:${inlineAudio.mimeType || "audio/wav"};base64,${inlineAudio.data}`
          );
          activeAudioRef.current = audio;
          audio.onended = () => setPlayingMessageId(null);
          audio.onerror = () => setPlayingMessageId(null);
          await audio.play();
          return;
        }
      }
    } catch {
      // Fallback al sintetizador del navegador si la llamada TTS falla
    }

    if ("speechSynthesis" in window) {
      const clean = text.replace(/\*\*/g, "").replace(/[#`>*_]/g, "");
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.lang = "es-MX";
      utterance.rate = 0.96;
      utterance.onend = () => setPlayingMessageId(null);
      utterance.onerror = () => setPlayingMessageId(null);
      window.speechSynthesis.speak(utterance);
    } else {
      setPlayingMessageId(null);
    }
  }

  async function sendTextMessage(overrideText?: string) {
    const content = (overrideText ?? textInput).trim();
    if (!content || isLoading) return;

    setVoiceError(null);
    if (!overrideText) setTextInput("");

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: content,
      mode: "texto",
      timestamp: formatTimeNow(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const safeHistory = history.slice(-12);
      const ai = getAiClient("v1beta");
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: [...safeHistory, { role: "user", parts: [{ text: content }] }],
        config: {
          systemInstruction: buildSystemPrompt(
            selectedState,
            selectedLevel,
            false,
            selectedLanguage
          ),
          responseMimeType: "application/json",
          responseSchema: MULTILINGUAL_RESPONSE_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const { detectedLanguage, reply } = parseStructuredReply(
        response.text,
        selectedLanguage
      );

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        sender: "assistant",
        text: reply,
        mode: "texto",
        timestamp: formatTimeNow(),
        detectedLanguage,
        sources: [],
      };

      setMessages((prev) => [...prev, assistantMsg]);
      setHistory([
        ...safeHistory,
        { role: "user", parts: [{ text: content }] },
        { role: "model", parts: [{ text: reply }] },
      ]);
    } catch (err) {
      const errText = formatGeminiErrorMessage(err);
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          sender: "assistant",
          text: `No fue posible responder en este momento: ${errText}`,
          mode: "texto",
          timestamp: formatTimeNow(),
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  async function startRecording() {
    if (isRecording || isLoading) return;
    setVoiceError(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      setVoiceError(
        "Tu navegador no permite grabar audio desde este contexto. Usa el modo de texto o abre la app en HTTPS / localhost."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const preferredMime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "";

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const chunks = audioChunksRef.current;
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;

        if (chunks.length === 0) {
          setVoiceError("No se capturó audio. Intenta hablar unos segundos más.");
          return;
        }
        const blob = new Blob(chunks, {
          type: recorder.mimeType || "audio/webm",
        });
        if (blob.size < 800) {
          setVoiceError("La nota de voz fue muy corta. Mantén presionado al hablar.");
          return;
        }
        void sendAudioBlob(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);
      setRecordingSeconds(0);

      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((sec) => sec + 1);
      }, 1000);
    } catch {
      setVoiceError(
        "Necesitamos permiso de micrófono para escucharte. Puedes activar el permiso en tu navegador o cambiar a Escribir duda."
      );
    }
  }

  function stopRecording() {
    if (!isRecording) return;
    setIsRecording(false);
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }
  }

  async function sendAudioBlob(audioBlob: Blob) {
    setIsLoading(true);
    setVoiceError(null);

    try {
      const ai = getAiClient("v1beta");
      const audioBase64 = await blobToBase64(audioBlob);
      const mimeType =
        (audioBlob.type || "audio/webm").split(";")[0].trim() || "audio/webm";

      // Paso 1: Transcripción multilingüe (Español, Maya o Náhuatl) sin traducir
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
              text: "Transcribe exactamente lo que dice la persona respetando su idioma original (Español, Maya yucateco / Maaya t'aan o Náhuatl). NO traduzcas al español si habla en maya o náhuatl. Si no se escucha habla clara, responde únicamente: [Audio sin voz clara].",
            },
          ],
        },
      });

      const transcript = transcriptionResponse.text?.trim() || "";
      if (!transcript || transcript === "[Audio sin voz clara]") {
        setVoiceError(
          "No logré escuchar tu voz con claridad. Mantén presionado el botón e intenta hablar cerca del micrófono."
        );
        return;
      }

      // Paso 2: Respuesta educativa clara en el idioma detectado o solicitado
      const safeHistory = history.slice(-12);
      const answerResponse = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: [...safeHistory, { role: "user", parts: [{ text: transcript }] }],
        config: {
          systemInstruction: buildSystemPrompt(
            selectedState,
            selectedLevel,
            true,
            selectedLanguage
          ),
          responseMimeType: "application/json",
          responseSchema: MULTILINGUAL_RESPONSE_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const { detectedLanguage, reply } = parseStructuredReply(
        answerResponse.text,
        selectedLanguage
      );

      const userMsg: ChatMessage = {
        id: `uv-${Date.now()}`,
        sender: "user",
        text: transcript,
        mode: "voz",
        timestamp: formatTimeNow(),
      };

      const assistantId = `av-${Date.now() + 1}`;
      const assistantMsg: ChatMessage = {
        id: assistantId,
        sender: "assistant",
        text: reply,
        mode: "voz",
        timestamp: formatTimeNow(),
        detectedLanguage,
        sources: [],
      };

      setMessages((prev) => [...prev, userMsg, assistantMsg]);
      setHistory([
        ...safeHistory,
        { role: "user", parts: [{ text: transcript }] },
        { role: "model", parts: [{ text: reply }] },
      ]);

      if (autoSpeakVoice && reply) {
        void speakText(assistantId, reply, detectedLanguage);
      }
    } catch (err) {
      setVoiceError(formatGeminiErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }

  function handleCopyMessage(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1800);
  }

  const activeGuide =
    TRAMITES_DATA.find((t) => t.id === selectedGuideId) || TRAMITES_DATA[0];

  const assistantPanel = (
    <div
      className={`bg-white border border-stone-200 flex flex-col overflow-hidden ${
        frameMode === "mobile"
          ? "w-full max-w-[390px] mx-auto rounded-[32px] shadow-xl border-stone-300"
          : "rounded-2xl"
      }`}
    >
      {frameMode === "mobile" && (
        <div className="bg-stone-900 text-white px-5 py-2.5 flex items-center justify-between text-xs">
          <span className="font-semibold">Vista previa móvil · 390px</span>
          <span className="text-stone-400">Tu Puente</span>
        </div>
      )}

      {/* Encabezado del asistente */}
      <div className="px-5 py-4 border-b border-stone-200 bg-[#FAF8F5]/70 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-stone-900">
            Tu Puente · Guía Comunitaria
          </h2>
          <p className="text-xs text-stone-600">
            Elige cómo prefieres preguntar: texto o voz
          </p>
        </div>

        <div className="flex items-center gap-2">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleResetChat}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:text-[#C8195B] bg-white border border-stone-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reiniciar</span>
            </button>
          )}
        </div>
      </div>

      {/* Dos botones grandes de modo (fiel al boceto original, accesibles >= 48px) */}
      <div className="p-4 sm:p-5 border-b border-stone-200 grid grid-cols-2 gap-3 bg-white">
        <button
          type="button"
          onClick={() => {
            setInputMode("texto");
            setVoiceError(null);
          }}
          className={`flex items-center gap-3 p-3.5 sm:p-4 rounded-2xl text-left transition-all cursor-pointer border-2 ${
            inputMode === "texto"
              ? "bg-[#C8195B] text-white border-[#C8195B] shadow-sm"
              : "bg-stone-50 text-stone-800 border-stone-200 hover:border-[#C8195B]/40"
          }`}
        >
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              inputMode === "texto"
                ? "bg-white/20 text-white"
                : "bg-[#C8195B]/10 text-[#C8195B]"
            }`}
          >
            <MessageSquareText className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-sm sm:text-base leading-tight truncate">
              Escribir duda
            </div>
            <div
              className={`text-xs mt-0.5 truncate ${
                inputMode === "texto" ? "text-rose-100" : "text-stone-500"
              }`}
            >
              Por chat o teclado
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setInputMode("voz")}
          className={`flex items-center gap-3 p-3.5 sm:p-4 rounded-2xl text-left transition-all cursor-pointer border-2 ${
            inputMode === "voz"
              ? "bg-[#226628] text-white border-[#226628] shadow-sm"
              : "bg-stone-50 text-stone-800 border-stone-200 hover:border-[#226628]/40"
          }`}
        >
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              inputMode === "voz"
                ? "bg-white/20 text-white"
                : "bg-[#226628]/10 text-[#226628]"
            }`}
          >
            <Mic className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-sm sm:text-base leading-tight truncate">
              Hablar
            </div>
            <div
              className={`text-xs mt-0.5 truncate ${
                inputMode === "voz" ? "text-emerald-100" : "text-stone-500"
              }`}
            >
              Nota de voz y lectura
            </div>
          </div>
        </button>
      </div>

      {/* Contexto regional y de idioma */}
      <div className="px-4 sm:px-5 py-3 bg-[#FAF8F5] border-b border-stone-200 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <label className="flex items-center justify-between gap-2 text-xs text-stone-600 bg-white border border-stone-200 rounded-xl px-3 py-2">
          <span className="font-semibold text-stone-700 shrink-0">Estado:</span>
          <select
            value={selectedState}
            onChange={(e) => setSelectedState(e.target.value)}
            className="bg-transparent text-stone-900 font-medium focus:outline-none text-right min-w-0 truncate cursor-pointer"
          >
            {MEXICAN_STATES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center justify-between gap-2 text-xs text-stone-600 bg-white border border-stone-200 rounded-xl px-3 py-2">
          <span className="font-semibold text-stone-700 shrink-0">Nivel:</span>
          <select
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            className="bg-transparent text-stone-900 font-medium focus:outline-none text-right min-w-0 truncate cursor-pointer"
          >
            {EDUCATION_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center justify-between gap-2 text-xs text-stone-600 bg-white border border-stone-200 rounded-xl px-3 py-2">
          <span className="font-semibold text-stone-700 shrink-0">Idioma:</span>
          <select
            value={selectedLanguage}
            onChange={(e) =>
              setSelectedLanguage(e.target.value as ConversationLanguage)
            }
            className="bg-transparent text-stone-900 font-medium focus:outline-none text-right min-w-0 truncate cursor-pointer"
          >
            <option value="auto">Detectar (ES / Maya / Náhuatl)</option>
            <option value="espanol">Español</option>
            <option value="maya">Maya (Maaya t'aan)</option>
            <option value="nahuatl">Náhuatl</option>
          </select>
        </label>
      </div>

      {/* Historial de conversación */}
      <div
        className={`flex-1 p-4 sm:p-5 overflow-y-auto space-y-4 bg-[#FAF8F5]/40 ${
          frameMode === "mobile" ? "h-[340px]" : "min-h-[360px] max-h-[460px]"
        }`}
      >
        {messages.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
            <p className="font-bold text-stone-900 text-base">
              ¡Hola! Soy Tu Puente, tu guía de trámites escolares.
            </p>
            <p className="text-sm text-stone-600 leading-relaxed">
              Puedes preguntarme en <strong>Español</strong>, <strong>Maya</strong> o <strong>Náhuatl</strong>. Detecto tu idioma automáticamente para responderte igual, paso a paso, sobre tu CURP, Acta de Nacimiento, inscripciones o becas.
            </p>
            <div className="pt-1 flex flex-wrap gap-2">
              {TRAMITES_DATA.slice(0, 3).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setSelectedGuideId(t.id);
                    void sendTextMessage(t.prompt);
                  }}
                  className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold bg-[#FAF8F5] hover:bg-stone-100 text-stone-800 border border-stone-200 rounded-xl transition-colors cursor-pointer"
                >
                  {getTramiteIcon(t.id)}
                  <span>{t.shortLabel}</span>
                </button>
              ))}
            </div>
            <div className="pt-2 border-t border-stone-100 space-y-1.5">
              <p className="text-xs font-semibold text-stone-500">
                Prueba conversar en Maya o Náhuatl:
              </p>
              <div className="flex flex-wrap gap-2">
                {INDIGENOUS_SAMPLE_PROMPTS.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => {
                      setSelectedLanguage("auto");
                      void sendTextMessage(sample.prompt);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#FAF8F5] hover:bg-stone-100 text-stone-800 border border-stone-200 rounded-xl transition-colors cursor-pointer"
                  >
                    <span className="font-bold text-[#226628]">
                      {sample.languageLabel}:
                    </span>
                    <span className="truncate max-w-[240px]">
                      {sample.prompt}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.sender === "user";
            const isPlaying = playingMessageId === msg.id;

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  isUser ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3.5 ${
                    isUser
                      ? "bg-[#C8195B] text-white rounded-tr-xs"
                      : msg.isError
                      ? "bg-rose-50 text-rose-900 border border-rose-200 rounded-tl-xs"
                      : "bg-white text-stone-800 border border-stone-200 rounded-tl-xs"
                  }`}
                >
                  <MarkdownMessage
                    text={msg.text}
                    sources={msg.sources}
                    isUser={isUser}
                  />
                </div>

                <div className="mt-1.5 flex items-center gap-3 px-1 text-xs text-stone-500">
                  <span className="tabular-nums">
                    {isUser
                      ? msg.mode === "voz"
                        ? `Nota de voz · ${msg.timestamp}`
                        : `Tú · ${msg.timestamp}`
                      : `Tu Puente · ${msg.timestamp}${
                          msg.detectedLanguage
                            ? ` · ${LANGUAGE_LABELS[msg.detectedLanguage]}`
                            : ""
                        }`}
                  </span>

                  {!isUser && !msg.isError && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          void speakText(msg.id, msg.text, msg.detectedLanguage)
                        }
                        className="inline-flex items-center gap-1 font-semibold text-[#226628] hover:text-[#184D1D] cursor-pointer"
                      >
                        {isPlaying ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5" />
                            <span>Detener</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Escuchar</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyMessage(msg.id, msg.text)}
                        className="inline-flex items-center gap-1 font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#226628]" />
                            <span>Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}

        {isLoading && (
          <div className="flex items-start">
            <div className="bg-white border border-stone-200 rounded-2xl rounded-tl-xs px-4 py-3 text-sm text-stone-600">
              Buscando información oficial y preparando pasos claros...
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Zona de entrada según modo */}
      {inputMode === "texto" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendTextMessage();
          }}
          className="p-3.5 sm:p-4 border-t border-stone-200 bg-white flex items-center gap-2.5"
        >
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder="Escribe en español, maya o náhuatl (ej. Bix je'el in jóok'sik in CURP?)"
            disabled={isLoading}
            className="flex-1 min-w-0 px-4 py-3 text-sm bg-[#FAF8F5] border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C8195B]/30 focus:border-[#C8195B]"
          />
          <button
            type="submit"
            disabled={isLoading || !textInput.trim()}
            aria-label="Enviar mensaje"
            className="min-w-[46px] min-h-[46px] px-4 bg-[#C8195B] hover:bg-[#A6124A] disabled:opacity-45 text-white border-[#ffffff] rounded-xl flex items-center justify-center gap-2 font-semibold text-sm transition-colors cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Enviar</span>
          </button>
        </form>
      ) : (
        <div className="p-4 sm:p-5 border-t border-stone-200 bg-white flex flex-col items-center gap-3">
          {voiceError && (
            <div className="w-full bg-rose-50 border border-rose-200 text-rose-900 rounded-xl px-3.5 py-2.5 text-xs leading-relaxed">
              {voiceError}
            </div>
          )}

          <div className="flex items-center gap-4">
            <button
              type="button"
              onPointerDown={() => void startRecording()}
              onPointerUp={stopRecording}
              onPointerCancel={stopRecording}
              disabled={isLoading}
              aria-label={
                isRecording
                  ? "Grabando nota de voz, suelta para enviar"
                  : "Mantén presionado para hablar"
              }
              className={`w-16 h-16 rounded-full flex items-center justify-center transition-transform cursor-pointer select-none touch-none ${
                isRecording
                  ? "bg-[#C8195B] text-white scale-95 ring-4 ring-[#C8195B]/25"
                  : "bg-[#226628] hover:bg-[#184D1D] text-white ring-4 ring-[#226628]/15"
              } disabled:opacity-45`}
            >
              {isRecording ? (
                <Square className="w-6 h-6 fill-current" />
              ) : (
                <Mic className="w-7 h-7" />
              )}
            </button>

            <div className="text-left space-y-1">
              <p className="text-sm font-bold text-stone-900 tabular-nums">
                {isRecording
                  ? `Grabando... ${recordingSeconds}s (suelta para enviar)`
                  : isLoading
                  ? "Escuchando y preparando respuesta..."
                  : "Mantén presionado para hablar"}
              </p>
              <button
                type="button"
                onClick={() => {
                  if (isRecording) stopRecording();
                  else void startRecording();
                }}
                disabled={isLoading}
                className="text-xs font-semibold text-[#226628] hover:underline cursor-pointer"
              >
                {isRecording
                  ? "O haz clic aquí para detener y enviar"
                  : "O haz clic aquí para grabar sin mantener presionado"}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-stone-600 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={autoSpeakVoice}
              onChange={(e) => setAutoSpeakVoice(e.target.checked)}
              className="rounded border-stone-300 text-[#226628] focus:ring-[#226628]"
            />
            <span>Leer la respuesta en voz alta automáticamente</span>
          </label>
        </div>
      )}

      {/* En modo móvil mostramos los trámites rápidos integrados abajo tal como el boceto */}
      {frameMode === "mobile" && (
        <div className="p-4 border-t border-stone-200 bg-[#FAF8F5]">
          <p className="text-xs font-bold text-stone-700 mb-2.5">
            Trámites comunes
          </p>
          <div className="flex flex-wrap gap-2">
            {TRAMITES_DATA.slice(0, 5).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setSelectedGuideId(t.id);
                  setInputMode("texto");
                  void sendTextMessage(t.prompt);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-stone-200 rounded-xl text-stone-800 hover:border-[#C8195B]/40 cursor-pointer"
              >
                {getTramiteIcon(t.id)}
                <span>{t.shortLabel}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Barra superior del espacio de trabajo */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#9A7148]">
            Prototipo interactivo funcional · Gemini + Búsqueda Oficial
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900 text-balance">
            Orientación educativa por texto y voz
          </h1>
        </div>

        {/* Selector Vista Desktop vs Vista Boceto Móvil */}
        <div className="flex items-center gap-1 p-1 bg-stone-200/75 rounded-xl w-fit shrink-0">
          <button
            type="button"
            onClick={() => setFrameMode("desktop")}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              frameMode === "desktop"
                ? "bg-white text-stone-900 shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Vista completa</span>
          </button>
          <button
            type="button"
            onClick={() => setFrameMode("mobile")}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              frameMode === "mobile"
                ? "bg-white text-stone-900 shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Boceto móvil</span>
          </button>
        </div>
      </div>

      {frameMode === "mobile" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6">{assistantPanel}</div>
          <aside className="lg:col-span-6 bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-stone-900">
                Modo de demostración móvil (390 px)
              </h2>
              <p className="text-sm text-stone-600 leading-relaxed">
                Esta vista permite probar y capturar el boceto en formato de teléfono inteligente, manteniendo botones amplios pensados para el pulgar y lectura cómoda en pantallas pequeñas.
              </p>
            </div>

            <div className="border-t border-stone-100 pt-4 space-y-3">
              <p className="text-xs font-bold text-stone-700">
                Sugerencias rápidas para probar en la demo:
              </p>
              <div className="space-y-2">
                {TRAMITES_DATA.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setSelectedGuideId(t.id);
                      setInputMode("texto");
                      void sendTextMessage(t.prompt);
                    }}
                    className="w-full text-left px-4 py-3 rounded-xl border border-stone-200 hover:border-[#C8195B]/40 bg-[#FAF8F5]/60 hover:bg-[#FAF8F5] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {getTramiteIcon(t.id)}
                      <span className="text-sm font-semibold text-stone-800 truncate">
                        {t.title}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-[#C8195B] shrink-0">
                      Probar
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Columna principal del asistente */}
          <div className="lg:col-span-7">{assistantPanel}</div>

          {/* Columna lateral de trámites comunes y guía rápida */}
          <aside className="lg:col-span-5 space-y-5">
            <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
              <div>
                <h2 className="text-base font-bold text-stone-900">
                  Trámites comunes
                </h2>
                <p className="text-xs text-stone-600 mt-0.5">
                  Haz clic en un trámite para consultarlo al instante en el chat.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                {TRAMITES_DATA.map((item) => {
                  const isSelected = selectedGuideId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedGuideId(item.id);
                        setInputMode("texto");
                        void sendTextMessage(item.prompt);
                      }}
                      className={`w-full text-left px-3.5 py-3 rounded-xl border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                        isSelected
                          ? "bg-[#FAF8F5] border-[#9A7148]"
                          : "bg-white border-stone-200 hover:bg-stone-50"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {getTramiteIcon(item.id)}
                        <span className="text-sm font-semibold text-stone-800 truncate">
                          {item.shortLabel}
                        </span>
                      </div>
                      <span className="text-xs text-stone-500 shrink-0">
                        {item.categoryLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tarjeta informativa del trámite seleccionado */}
            <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs text-stone-500">
                <span className="font-semibold text-[#9A7148]">
                  Ficha rápida · {activeGuide.categoryLabel}
                </span>
                <span>{activeGuide.costEstimate}</span>
              </div>
              <h3 className="text-base font-bold text-stone-900">
                {activeGuide.title}
              </h3>
              <ul className="space-y-1.5">
                {activeGuide.requirements.map((req, i) => (
                  <li
                    key={i}
                    className="text-xs text-stone-600 flex items-start gap-2 leading-relaxed"
                  >
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-[#226628] mt-1.5 shrink-0"
                    />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-stone-700 bg-[#FAF8F5] rounded-xl p-3 leading-relaxed">
                <span className="font-semibold">Tip: </span>
                {activeGuide.practicalTip}
              </p>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
};

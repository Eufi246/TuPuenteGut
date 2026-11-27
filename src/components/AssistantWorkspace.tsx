import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  CreditCard,
  FileText,
  FolderOpen,
  GraduationCap,
  IdCard,
  ImagePlus,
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
  X,
} from "lucide-react";
import { API_ENDPOINTS, getApiHeaders } from "../config/api";
import {
  EDUCATION_LEVELS,
  MEXICAN_STATES,
  TRAMITES_DATA,
} from "../data/tramites";
import {
  ChatApiData,
  ChatMessage,
  ConversationLanguage,
  DetectedLanguage,
  HistorialTurn,
  InputMode,
  TramiteItem,
} from "../types";
import { MarkdownMessage } from "./MarkdownMessage";

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
}

interface BrowserSpeechRecognitionResult {
  0: BrowserSpeechRecognitionAlternative;
  isFinal: boolean;
}

interface BrowserSpeechRecognitionEvent {
  results: ArrayLike<BrowserSpeechRecognitionResult>;
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

interface PendingImage {
  base64: string;
  mime: string;
  previewUrl: string;
  name: string;
}

const LANGUAGE_LABELS: Record<DetectedLanguage, string> = {
  espanol: "Español",
  maya: "Maya (Maaya t'aan)",
  nahuatl: "Náhuatl",
};

const INDIGENOUS_SAMPLE_PROMPTS: Array<{
  id: string;
  languageLabel: string;
  language: ConversationLanguage;
  prompt: string;
}> = [
  {
    id: "sample-maya",
    languageLabel: "Maya",
    language: "maya",
    prompt: "Bix a beel, ¿bix je'el in jóok'sik in CURP?",
  },
  {
    id: "sample-nahuatl",
    languageLabel: "Náhuatl",
    language: "nahuatl",
    prompt: "Cualli tonalli, ¿quenijkatsaj uelis nikisas noCURP?",
  },
];

interface AssistantWorkspaceProps {
  pendingTramite: TramiteItem | null;
  onClearPendingTramite: () => void;
  resetSignal: number;
  onOpenDirectorio: () => void;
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

function getFriendlyHttpError(status: number, serverMessage?: string): string {
  if (status === 401) {
    return "No se pudo validar el acceso de la aplicación (401). Verifica el token configurado.";
  }
  if (status === 413 || status === 422) {
    return (
      serverMessage ||
      "Los datos, imagen o audio enviados no cumplen con el formato o tamaño permitido (422)."
    );
  }
  if (status === 429) {
    return (
      serverMessage ||
      "Realizaste varias consultas seguidas (429). Espera un minuto e intenta de nuevo."
    );
  }
  if (status === 504) {
    return (
      serverMessage ||
      "El servidor tardó demasiado en responder (504). Intenta de nuevo en unos segundos."
    );
  }
  if (status === 502 || status >= 500) {
    return (
      serverMessage ||
      "El servicio de orientación no está disponible en este momento (500/502). Intenta más tarde."
    );
  }
  return serverMessage || `Error del servidor (HTTP ${status}).`;
}

async function parsePhpApiResponse(res: Response): Promise<ChatApiData> {
  const contentType = (res.headers.get("content-type") || "").toLowerCase();
  const rawText = await res.text();

  if (!contentType.includes("application/json")) {
    const trimmed = rawText.trim();
    const isHtml =
      contentType.includes("text/html") ||
      trimmed.startsWith("<!doctype") ||
      trimmed.startsWith("<html") ||
      trimmed.startsWith("<");
    if (isHtml) {
      throw new Error(
        `El servidor devolvió HTML en lugar de JSON (HTTP ${res.status}). Verifica que el backend PHP en /tupuente/api/ esté desplegado.`
      );
    }
    throw new Error(
      trimmed.slice(0, 220) ||
        `Respuesta inesperada del servidor (HTTP ${res.status}).`
    );
  }

  let parsed: { ok?: boolean; data?: ChatApiData; error?: string; mensaje?: string };
  try {
    parsed = JSON.parse(rawText) as {
      ok?: boolean;
      data?: ChatApiData;
      error?: string;
      mensaje?: string;
    };
  } catch {
    throw new Error(
      `No se pudo interpretar la respuesta JSON del servidor (HTTP ${res.status}).`
    );
  }

  if (!res.ok || !parsed.ok || !parsed.data) {
    throw new Error(getFriendlyHttpError(res.status, parsed.mensaje || parsed.error));
  }

  return parsed.data;
}

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

async function compressImageInBrowser(file: File): Promise<PendingImage> {
  const maxDimension = 1280;
  const quality = 0.7;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("No se pudo leer la imagen seleccionada."));
      el.src = objectUrl;
    });

    let { width, height } = img;
    if (width > maxDimension || height > maxDimension) {
      if (width >= height) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      } else {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("El navegador no pudo procesar la imagen.");
    }
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    const base64 = dataUrl.split(",")[1] || "";
    if (!base64) {
      throw new Error("No se pudo comprimir la imagen.");
    }

    return {
      base64,
      mime: "image/jpeg",
      previewUrl: dataUrl,
      name: file.name,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const b64 = result.includes(",") ? result.split(",")[1] : result;
      if (!b64) {
        reject(new Error("No se pudo codificar el audio."));
        return;
      }
      resolve(b64);
    };
    reader.onerror = () => reject(new Error("Error al leer el audio grabado."));
    reader.readAsDataURL(blob);
  });
}

function buildCopyText(msg: ChatMessage): string {
  const parts: string[] = [msg.text];
  if (msg.pasos && msg.pasos.length > 0) {
    parts.push(
      msg.pasos.map((p, idx) => `${idx + 1}. ${p}`).join("\n")
    );
  }
  if (msg.consejoPractico) {
    parts.push(`Consejo práctico: ${msg.consejoPractico}`);
  }
  if (msg.resumenEs) {
    parts.push(`Versión en español: ${msg.resumenEs}`);
  }
  if (msg.derivacion) {
    parts.push(msg.derivacion);
  }
  return parts.join("\n\n");
}

function buildAssistantMessage(
  id: string,
  mode: InputMode,
  data: ChatApiData
): ChatMessage {
  return {
    id,
    sender: "assistant",
    text: data.resumen,
    mode,
    timestamp: formatTimeNow(),
    detectedLanguage: data.idioma_detectado,
    idiomaEstado: data.idioma_estado,
    puedeConfirmar: data.puede_confirmar,
    origen: data.origen,
    resumenEs: data.resumen_es,
    notaIdioma: data.nota_idioma,
    pasos: data.pasos,
    consejoPractico: data.consejo_practico,
    derivacion: data.derivacion,
    fuentes: data.fuentes,
  };
}

export const AssistantWorkspace: React.FC<AssistantWorkspaceProps> = ({
  pendingTramite,
  onClearPendingTramite,
  resetSignal,
  onOpenDirectorio,
}) => {
  const [frameMode, setFrameMode] = useState<FrameMode>("desktop");
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [inputMode, setInputMode] = useState<InputMode>("texto");
  const [selectedState, setSelectedState] = useState<string>("Cualquier estado");
  const [selectedLevel, setSelectedLevel] = useState<string>("General");
  const [selectedLanguage, setSelectedLanguage] =
    useState<ConversationLanguage>("auto");

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [history, setHistory] = useState<HistorialTurn[]>([]);
  const [textInput, setTextInput] = useState("");
  const [pendingImage, setPendingImage] = useState<PendingImage | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [voiceModeLabel, setVoiceModeLabel] = useState<string>("");
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [autoSpeakVoice, setAutoSpeakVoice] = useState(true);

  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedGuideId, setSelectedGuideId] = useState<string>("curp");

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const speechRecognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const speechTranscriptRef = useRef<string>("");
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);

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
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (speechRecognitionRef.current) {
        speechRecognitionRef.current.abort();
      }
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function stopCurrentAudio() {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingMessageId(null);
    setSpeechNotice(null);
  }

  function handleResetChat() {
    stopCurrentAudio();
    setMessages([]);
    setHistory([]);
    setVoiceError(null);
    setImageError(null);
    setPendingImage(null);
    setTextInput("");
  }

  function speakMessage(msg: ChatMessage) {
    if (playingMessageId === msg.id) {
      stopCurrentAudio();
      return;
    }

    stopCurrentAudio();

    if (!("speechSynthesis" in window)) {
      setVoiceError(
        "Tu navegador no incluye lectura en voz alta (speechSynthesis)."
      );
      return;
    }

    const isIndigenous =
      msg.detectedLanguage === "maya" || msg.detectedLanguage === "nahuatl";

    let textToSpeak = "";
    if (isIndigenous) {
      textToSpeak = (msg.resumenEs || "").trim();
      setSpeechNotice(
        "Aviso: La lectura en voz alta se reproduce en español usando el resumen en español."
      );
    } else {
      const stepsText =
        msg.pasos && msg.pasos.length > 0
          ? msg.pasos.map((s, idx) => `Paso ${idx + 1}: ${s}`).join(". ")
          : "";
      textToSpeak = [msg.text, stepsText, msg.consejoPractico]
        .filter(Boolean)
        .join(". ");
      setSpeechNotice(null);
    }

    const clean = textToSpeak
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[#`>*_]/g, "")
      .trim();

    if (!clean) {
      return;
    }

    setPlayingMessageId(msg.id);
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = "es-MX";
    utterance.rate = 0.9;
    utterance.onend = () => setPlayingMessageId(null);
    utterance.onerror = () => setPlayingMessageId(null);
    window.speechSynthesis.speak(utterance);
  }

  async function handleImageSelected(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    setImageError(null);
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      setImageError("Formato de imagen no válido. Usa JPG, PNG o WebP.");
      return;
    }

    try {
      const compressed = await compressImageInBrowser(file);
      setPendingImage(compressed);
    } catch (err) {
      setImageError(
        err instanceof Error
          ? err.message
          : "No se pudo preparar la imagen seleccionada."
      );
    }
  }

  async function sendTextMessage(
    overrideText?: string,
    overrideLanguage?: ConversationLanguage,
    viaVoice = false
  ) {
    const content = (overrideText ?? textInput).trim();
    const attachedImage = overrideText ? null : pendingImage;
    if ((!content && !attachedImage) || isLoading) return;

    setVoiceError(null);
    setImageError(null);
    if (!overrideText) {
      setTextInput("");
      setPendingImage(null);
    }

    const activeLang = overrideLanguage ?? selectedLanguage;
    if (overrideLanguage) {
      setSelectedLanguage(overrideLanguage);
    }

    const userDisplay =
      content || "Imagen adjunta de documento o aviso escolar.";

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: userDisplay,
      mode: viaVoice ? "voz" : "texto",
      hasImage: Boolean(attachedImage),
      timestamp: formatTimeNow(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      if (!navigator.onLine) {
        throw new Error(
          "Sin conexión a internet. Verifica tu red e intenta de nuevo."
        );
      }

      const payload: Record<string, unknown> = {
        pregunta: content,
        estado: selectedState,
        nivel: selectedLevel,
        idioma: activeLang,
        historial: history.slice(-6),
      };

      if (attachedImage) {
        payload.imagen_base64 = attachedImage.base64;
        payload.imagen_mime = attachedImage.mime;
      }

      const res = await fetch(API_ENDPOINTS.chat, {
        method: "POST",
        headers: getApiHeaders(true),
        body: JSON.stringify(payload),
      });

      const data = await parsePhpApiResponse(res);
      const assistantMsg = buildAssistantMessage(
        `a-${Date.now()}`,
        viaVoice ? "voz" : "texto",
        data
      );

      setMessages((prev) => [...prev, assistantMsg]);
      setHistory((prev) =>
        [
          ...prev,
          { rol: "user" as const, texto: userDisplay },
          { rol: "model" as const, texto: data.resumen },
        ].slice(-6)
      );

      if (viaVoice && autoSpeakVoice) {
        speakMessage(assistantMsg);
      }
    } catch (err) {
      const errText =
        err instanceof Error
          ? err.message
          : "No pude conectarme con el servidor de Tu Puente. Revisa tu conexión.";
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          sender: "assistant",
          text: `No fue posible responder en este momento: ${errText}`,
          mode: viaVoice ? "voz" : "texto",
          timestamp: formatTimeNow(),
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  function clearTimer() {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  async function startMediaRecorderFallback() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setVoiceError(
        "Tu navegador no permite grabar audio desde este contexto. Recuerda abrir la app con HTTPS o usa el modo Escribir duda."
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
        : MediaRecorder.isTypeSupported("audio/mp4")
        ? "audio/mp4"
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
        const rawMime = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunks, { type: rawMime });
        if (blob.size < 800) {
          setVoiceError(
            "La nota de voz fue muy corta. Mantén presionado al hablar."
          );
          return;
        }
        if (blob.size > 2 * 1024 * 1024) {
          setVoiceError(
            "La nota de voz superó los 2 MB. Intenta hacer una pregunta más breve."
          );
          return;
        }
        void sendAudioBlob(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setVoiceModeLabel("Grabando audio...");
      setIsRecording(true);
      setRecordingSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((sec) => sec + 1);
      }, 1000);
    } catch {
      setVoiceError(
        "Necesitamos permiso de micrófono para escucharte (requiere conexión HTTPS). Puedes activar el permiso o cambiar a Escribir duda."
      );
    }
  }

  async function startRecording() {
    if (isRecording || isLoading) return;
    setVoiceError(null);

    if (
      window.location.protocol !== "https:" &&
      window.location.hostname !== "localhost" &&
      window.location.hostname !== "127.0.0.1"
    ) {
      setVoiceError(
        "El uso del micrófono requiere conexión segura HTTPS. Abre https://clubdecienciafronteriza.com/tupuente/app/ o usa el modo de texto."
      );
      return;
    }

    const SpeechRecognitionCtor = getSpeechRecognitionCtor();
    const shouldTryWebSpeech =
      Boolean(SpeechRecognitionCtor) &&
      (selectedLanguage === "auto" || selectedLanguage === "espanol");

    if (shouldTryWebSpeech && SpeechRecognitionCtor) {
      try {
        const recognition = new SpeechRecognitionCtor();
        recognition.lang = "es-MX";
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;
        recognition.continuous = false;
        speechTranscriptRef.current = "";

        recognition.onresult = (event) => {
          let combined = "";
          for (let i = 0; i < event.results.length; i += 1) {
            combined += event.results[i][0]?.transcript || "";
          }
          speechTranscriptRef.current = combined.trim();
        };

        recognition.onerror = (event) => {
          clearTimer();
          setIsRecording(false);
          speechRecognitionRef.current = null;

          if (event.error === "not-allowed" || event.error === "service-not-allowed") {
            setVoiceError(
              "Permiso de micrófono denegado. Actívalo en tu navegador (requiere HTTPS) o cambia a Escribir duda."
            );
            return;
          }
          if (event.error === "aborted") {
            return;
          }
          // Respaldo automático con MediaRecorder -> voz.php si Web Speech falla
          void startMediaRecorderFallback();
        };

        recognition.onend = () => {
          clearTimer();
          setIsRecording(false);
          speechRecognitionRef.current = null;
          const captured = speechTranscriptRef.current.trim();
          speechTranscriptRef.current = "";
          if (captured) {
            void sendTextMessage(captured, selectedLanguage, true);
          }
        };

        speechRecognitionRef.current = recognition;
        recognition.start();
        setVoiceModeLabel("Escuchando (es-MX)...");
        setIsRecording(true);
        setRecordingSeconds(0);
        timerRef.current = window.setInterval(() => {
          setRecordingSeconds((sec) => sec + 1);
        }, 1000);
        return;
      } catch {
        speechRecognitionRef.current = null;
      }
    }

    await startMediaRecorderFallback();
  }

  function stopRecording() {
    if (!isRecording) return;
    setIsRecording(false);
    clearTimer();

    if (speechRecognitionRef.current) {
      try {
        speechRecognitionRef.current.stop();
      } catch {
        speechRecognitionRef.current.abort();
      }
      return;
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
      if (!navigator.onLine) {
        throw new Error(
          "Sin conexión a internet. Verifica tu red e intenta de nuevo."
        );
      }

      const audioBase64 = await blobToBase64(audioBlob);
      const cleanMime = (audioBlob.type || "audio/webm").split(";")[0].trim();

      const res = await fetch(API_ENDPOINTS.voz, {
        method: "POST",
        headers: getApiHeaders(true),
        body: JSON.stringify({
          audio_base64: audioBase64,
          audio_mime: cleanMime,
          idioma: selectedLanguage,
          estado: selectedState,
          nivel: selectedLevel,
          historial: history.slice(-6),
        }),
      });

      const data = await parsePhpApiResponse(res);
      const userTranscript = data.transcripcion || "Consulta enviada por voz";

      const userMsg: ChatMessage = {
        id: `uv-${Date.now()}`,
        sender: "user",
        text: userTranscript,
        mode: "voz",
        timestamp: formatTimeNow(),
      };

      const assistantMsg = buildAssistantMessage(
        `av-${Date.now() + 1}`,
        "voz",
        data
      );

      setMessages((prev) => [...prev, userMsg, assistantMsg]);
      setHistory((prev) =>
        [
          ...prev,
          { rol: "user" as const, texto: userTranscript },
          { rol: "model" as const, texto: data.resumen },
        ].slice(-6)
      );

      if (autoSpeakVoice) {
        speakMessage(assistantMsg);
      }
    } catch (err) {
      const errMsg =
        err instanceof Error
          ? err.message
          : "No se pudo procesar tu nota de voz.";
      setVoiceError(errMsg);
    } finally {
      setIsLoading(false);
    }
  }

  function handleCopyMessage(msg: ChatMessage) {
    navigator.clipboard.writeText(buildCopyText(msg));
    setCopiedId(msg.id);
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

      {/* Dos botones grandes de modo (>= 48px) */}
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
              Texto o foto de aviso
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
            aria-label="Seleccionar estado"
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
            aria-label="Seleccionar nivel educativo"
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
            aria-label="Seleccionar idioma de respuesta"
            className="bg-transparent text-stone-900 font-medium focus:outline-none text-right min-w-0 truncate cursor-pointer"
          >
            <option value="auto">Detectar (ES / Maya / Náhuatl)</option>
            <option value="espanol">Español</option>
            <option value="maya">Maya (en validación)</option>
            <option value="nahuatl">Náhuatl (en validación)</option>
          </select>
        </label>
      </div>

      {/* Aviso automático cuando el dispositivo no tiene internet */}
      {!isOnline && (
        <div className="mx-4 sm:mx-5 mt-4 bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-stone-900">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold">Sin conexión / No se pudo confirmar</p>
              <p className="text-stone-700 leading-relaxed">
                No te preocupes. Puedes consultar los enlaces, direcciones y teléfonos del Directorio Oficial Off-line.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenDirectorio}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold bg-stone-900 hover:bg-stone-800 text-white rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <FolderOpen className="w-3.5 h-3.5 shrink-0" />
            <span>Abrir Directorio Oficial</span>
          </button>
        </div>
      )}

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
              Pregúntame en <strong>Español</strong>, <strong>Maya</strong> o{" "}
              <strong>Náhuatl</strong> sobre tu CURP, Acta de Nacimiento,
              inscripciones o becas. También puedes adjuntar una foto de un
              aviso escolar (sin datos personales).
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
                Prueba conversar en Maya o Náhuatl (traducción en validación):
              </p>
              <div className="flex flex-wrap gap-2">
                {INDIGENOUS_SAMPLE_PROMPTS.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() =>
                      void sendTextMessage(sample.prompt, sample.language)
                    }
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
                  className={`max-w-[90%] rounded-2xl px-4 py-3.5 ${
                    isUser
                      ? "bg-[#C8195B] text-white rounded-tr-xs"
                      : msg.isError
                      ? "bg-rose-50 text-rose-900 border border-rose-200 rounded-tl-xs"
                      : "bg-white text-stone-800 border border-stone-200 rounded-tl-xs"
                  }`}
                >
                  <MarkdownMessage
                    message={msg}
                    isUser={isUser}
                    onOpenDirectorio={onOpenDirectorio}
                  />
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-3 px-1 text-xs text-stone-500">
                  <span className="tabular-nums">
                    {isUser
                      ? msg.mode === "voz"
                        ? `Nota de voz · ${msg.timestamp}`
                        : `Tú · ${msg.timestamp}`
                      : `Tu Puente · ${msg.timestamp}${
                          msg.detectedLanguage
                            ? ` · ${LANGUAGE_LABELS[msg.detectedLanguage]}${
                                msg.idiomaEstado === "en validación"
                                  ? " (en validación)"
                                  : ""
                              }`
                            : ""
                        }`}
                  </span>

                  {!isUser && !msg.isError && (
                    <>
                      <button
                        type="button"
                        onClick={() => speakMessage(msg)}
                        aria-label={
                          isPlaying
                            ? "Detener lectura en voz alta"
                            : "Escuchar respuesta en voz alta"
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
                            <span>Escuchar (ES)</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyMessage(msg)}
                        aria-label="Copiar respuesta"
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

                {isPlaying && speechNotice && (
                  <p className="mt-1 px-1 text-[11px] font-medium text-[#9A7148]">
                    {speechNotice}
                  </p>
                )}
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
        <div className="p-3.5 sm:p-4 border-t border-stone-200 bg-white space-y-2.5">
          {imageError && (
            <div className="bg-rose-50 border border-rose-200 text-rose-900 rounded-xl px-3 py-2 text-xs">
              {imageError}
            </div>
          )}

          {pendingImage && (
            <div className="flex items-center justify-between gap-3 bg-[#FAF8F5] border border-stone-200 rounded-xl p-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={pendingImage.previewUrl}
                  alt="Vista previa del aviso adjunto"
                  className="w-11 h-11 rounded-lg object-cover border border-stone-200 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-stone-800 truncate">
                    {pendingImage.name}
                  </p>
                  <p className="text-[11px] text-stone-500">
                    Comprimida automáticamente (máx. 1280 px)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingImage(null)}
                aria-label="Quitar imagen adjunta"
                className="p-1.5 text-stone-500 hover:text-stone-900 rounded-lg hover:bg-stone-200/60 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendTextMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handleImageSelected(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading}
              title="Adjuntar foto de aviso o documento (sin CURP ni identificaciones)"
              aria-label="Adjuntar foto de aviso o documento escolar"
              className="min-w-[46px] min-h-[46px] px-3 bg-[#FAF8F5] hover:bg-stone-100 text-stone-700 border border-stone-300 rounded-xl flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-45"
            >
              <ImagePlus className="w-4 h-4" />
            </button>

            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Escribe en español, maya o náhuatl..."
              disabled={isLoading}
              aria-label="Escribe tu duda educativa"
              className="flex-1 min-w-0 px-4 py-3 text-sm bg-[#FAF8F5] border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C8195B]/30 focus:border-[#C8195B]"
            />

            <button
              type="submit"
              disabled={isLoading || (!textInput.trim() && !pendingImage)}
              aria-label="Enviar mensaje"
              className="min-w-[46px] min-h-[46px] px-4 bg-[#C8195B] hover:bg-[#A6124A] disabled:opacity-45 text-white rounded-xl flex items-center justify-center gap-2 font-semibold text-sm transition-colors cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Enviar</span>
            </button>
          </form>

          <p className="text-[11px] text-stone-500">
            Privacidad: nunca envíes CURP, domicilio, identificaciones ni datos económicos.
          </p>
        </div>
      ) : (
        <div className="p-4 sm:p-5 border-t border-stone-200 bg-white flex flex-col items-center gap-3">
          {voiceError && (
            <div className="w-full bg-amber-50 border border-amber-300 text-stone-900 rounded-xl p-3.5 space-y-2.5 text-xs leading-relaxed">
              <p className="font-semibold text-rose-900">{voiceError}</p>
              <div className="space-y-1">
                <p className="font-bold text-stone-900">
                  Sin conexión / No se pudo confirmar
                </p>
                <p className="text-stone-700">
                  No te preocupes. Puedes consultar los enlaces, direcciones y teléfonos del Directorio Oficial Off-line.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenDirectorio}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-stone-900 hover:bg-stone-800 text-white rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <FolderOpen className="w-3.5 h-3.5 shrink-0" />
                <span>Abrir Directorio Oficial</span>
              </button>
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
                  ? `${voiceModeLabel} ${recordingSeconds}s (suelta para enviar)`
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
            <span>Leer la respuesta en voz alta (en español) automáticamente</span>
          </label>
          <p className="text-[11px] text-stone-500 text-center">
            El micrófono requiere HTTPS; los audios no se guardan en el servidor.
          </p>
        </div>
      )}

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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#9A7148]">
            Prototipo funcional · Catálogo oficial verificado + Respaldo Gemini
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900 text-balance">
            Orientación educativa por texto y voz
          </h1>
        </div>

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
                Permite probar el diseño en pantalla de teléfono inteligente con botones táctiles amplios y lectura cómoda.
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
          <div className="lg:col-span-7">{assistantPanel}</div>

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

export type InputMode = "texto" | "voz";

export type AppView = "prototipo" | "tramites" | "documentacion";

export type ConversationLanguage = "auto" | "espanol" | "maya" | "nahuatl";

export type DetectedLanguage = "espanol" | "maya" | "nahuatl";

export interface GroundingSource {
  title: string;
  url: string;
}

export interface HistoryTurn {
  role: "user" | "model";
  parts: Array<{ text: string }>;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
  mode: InputMode;
  timestamp: string;
  detectedLanguage?: DetectedLanguage;
  sources?: GroundingSource[];
  isError?: boolean;
}

export interface TramiteItem {
  id: string;
  category: "identidad" | "escuela" | "apoyos";
  categoryLabel: string;
  title: string;
  shortLabel: string;
  summary: string;
  prompt: string;
  costEstimate: string;
  officialPortal: string;
  officialUrl: string;
  requirements: string[];
  practicalTip: string;
}

export interface HealthResponse {
  status: string;
  service: string;
  models: {
    chat: string;
    transcribe: string;
    tts: string;
  };
  apiKeyConfigured: boolean;
  timestamp: string;
}

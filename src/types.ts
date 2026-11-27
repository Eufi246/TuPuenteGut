export type InputMode = "texto" | "voz";

export type AppView = "prototipo" | "tramites" | "directorio" | "documentacion";

export type DirectorioCategoryId =
  | "educacion"
  | "becas"
  | "identidad"
  | "atencion";

export interface DirectorioCategory {
  id: DirectorioCategoryId;
  titulo: string;
  descripcion: string;
}

export interface DirectorioSitio {
  etiqueta: string;
  url: string;
}

export interface DirectorioPortalEntry {
  id: string;
  categoria: DirectorioCategoryId;
  categoriaLabel: string;
  titulo: string;
  sitios: DirectorioSitio[];
  descripcion: string;
  telefono?: string;
  telefonoNota?: string;
  moduloPresencial: string;
  accionSinInternet: string;
}

export interface DirectorioOficialData {
  version: string;
  titulo: string;
  subtitulo: string;
  categorias: DirectorioCategory[];
  fichas: DirectorioPortalEntry[];
}

export type ConversationLanguage = "auto" | "espanol" | "maya" | "nahuatl";

export type DetectedLanguage = "espanol" | "maya" | "nahuatl";

export type LanguageValidationState = "activo" | "en validación";

export type ResponseOrigin = "fuente_verificada" | "busqueda_web";

export interface ApiFuente {
  titulo: string;
  url: string;
  fecha_consulta?: string;
}

export interface HistorialTurn {
  rol: "user" | "model";
  texto: string;
}

export interface ChatApiData {
  idioma_detectado: DetectedLanguage;
  idioma_estado: LanguageValidationState;
  puede_confirmar: boolean;
  origen: ResponseOrigin;
  resumen: string;
  resumen_es?: string;
  nota_idioma?: string;
  pasos: string[];
  consejo_practico: string;
  derivacion: string;
  fuentes: ApiFuente[];
  transcripcion?: string;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
  mode: InputMode;
  timestamp: string;
  hasImage?: boolean;
  detectedLanguage?: DetectedLanguage;
  idiomaEstado?: LanguageValidationState;
  puedeConfirmar?: boolean;
  origen?: ResponseOrigin;
  resumenEs?: string;
  notaIdioma?: string;
  pasos?: string[];
  consejoPractico?: string;
  derivacion?: string;
  fuentes?: ApiFuente[];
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

export interface PingResponse {
  ok: boolean;
  php: string;
  db: boolean;
  curl: boolean;
  config: boolean;
  hora_servidor: string;
}

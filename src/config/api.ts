/**
 * Configuración de endpoints del backend PHP en HostGator (host canónico sin www).
 *
 * IMPORTANTE sobre VITE_APP_TOKEN:
 * - El valor se lee en tiempo de compilación desde `.env.local` (archivo que NO se sube a GitHub).
 * - Al tratarse de un frontend estático en el navegador, la cabecera `X-App-Token` es visible en
 *   el paquete compilado y en las peticiones de red; sirve como filtro básico anti-abuso y es una
 *   limitación conocida de este prototipo web.
 */

const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL || "/tupuente/api").replace(/\/+$/, "");

export const API_ENDPOINTS = {
  chat: `${RAW_API_BASE}/chat.php`,
  voz: `${RAW_API_BASE}/voz.php`,
  ping: `${RAW_API_BASE}/ping.php`,
} as const;

export const APP_TOKEN: string = (import.meta.env.VITE_APP_TOKEN || "").trim();

export function getApiHeaders(includeJson = true): Record<string, string> {
  const headers: Record<string, string> = {};
  if (includeJson) {
    headers["Content-Type"] = "application/json";
  }
  if (APP_TOKEN !== "") {
    headers["X-App-Token"] = APP_TOKEN;
  }
  return headers;
}

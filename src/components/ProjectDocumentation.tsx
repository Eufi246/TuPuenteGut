import React, { useState } from "react";
import {
  Activity,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Printer,
  RefreshCw,
} from "lucide-react";
import { API_ENDPOINTS, getApiHeaders } from "../config/api";
import { AUDIT_COMPARISONS } from "../data/tramites";
import { PingResponse } from "../types";

const HERO_ILLUSTRATION_PATH = `${import.meta.env.BASE_URL}src/assets/images/tu_puente_hero_1795717047272.jpg`;
const GITHUB_REPO_URL = "https://github.com/Eufi246/TuPuenteGut";
const AI_LOG_PDF_PATH = `${import.meta.env.BASE_URL}assets/aistudio/Bitacora_de_Uso_Responsable_de_IA_-_Tu_Puente__1__d5832421.pdf`;

function generateReadmeMarkdown(): string {
  return `# Tu Puente — Asistente Educativo Comunitario

**Equipo:** Tu Puente  
**Campus:** Hermosillo  
**Integrantes:** Ariel Francisco León Bermudez, José Eufemio Carrillo Muñoz y Benjamín Morales Cordova  
**Repositorio:** https://github.com/Eufi246/TuPuenteGut

---

## 1. Resumen ejecutivo

**Tu Puente** es una aplicación web de orientación educativa (ODS 10 — Reducción de las desigualdades) diseñada para acompañar a jóvenes de 15 a 17 años y sus familias de comunidades indígenas en México durante trámites escolares y de identidad: CURP, actas de nacimiento, inscripciones a media superior y universidad, becas y pagos de fichas. Combina chat escrito, foto opcional de aviso escolar y voz con lectura en voz alta del navegador.

---

## 2. Arquitectura actual (HostGator · PHP 8 + React estático)

- **Frontend estático (\`/tupuente/app/\`):** React 19, TypeScript, Vite 8 (\`base: '/tupuente/app/'\`), Tailwind CSS 4 y Lucide React.
- **Backend PHP plano (\`/tupuente/api/\`):** PHP 8.3 con PDO sobre MySQL 8 (Percona), sin Composer ni Node en el servidor.
- **Configuración fuera de \`public_html\`:** \`/home2/beceacbf/config/tupuente_config.php\`, donde viven \`GEMINI_API_KEY\`, \`GEMINI_MODEL\`, credenciales de MySQL, \`APP_TOKEN\`, límites de tamaño y tasa por minuto.
- **Flujo de consulta (\`chat.php\` y \`voz.php\`):**
  1. Busca fuentes oficiales activas y verificadas en MySQL (\`origen: "fuente_verificada"\`).
  2. Si no existen fuentes locales verificadas, consulta la API REST \`v1beta\` de Google Gemini con búsqueda web (\`tools: [{google_search: {}}]\`), marcando \`puede_confirmar: false\` y \`origen: "busqueda_web"\`.
  3. Para **Maya** o **Náhuatl**, marca \`idioma_estado: "en validación"\`, agrega \`resumen_es\` en español sencillo y muestra aviso comunitario.
  4. Registra métricas anónimas en MySQL (\`consultas\`) sin guardar texto del usuario, imágenes ni audios.

---

## 3. Documentación funcional

1. **Selector dual (Escribir duda / Hablar):** Chat por teclado (con foto comprimida opcional de aviso escolar) o consulta por voz usando \`SpeechRecognition\` (\`es-MX\`) del navegador con respaldo \`MediaRecorder\` hacia \`voz.php\`.
2. **Contexto regional, nivel e idioma:** Selectores de **Estado**, **Nivel** e **Idioma** (\`Detectar\`, \`Español\`, \`Maya\`, \`Náhuatl\`).
3. **Lectura en voz alta (\`speechSynthesis\`):** Reproduce la orientación directamente en el navegador (\`es-MX\`, velocidad \`0.9\`). Si la respuesta está en Maya o Náhuatl, lee el campo \`resumen_es\` e informa que la voz se reproduce en español.
4. **Directorio de trámites frecuentes:** Pestaña **Trámites y guías** con filtros, requisitos habituales, costo estimado y enlaces a portales oficiales.

---

## 4. Compilación local y despliegue

1. Clonar el repositorio: \`git clone https://github.com/Eufi246/TuPuenteGut.git\` y entrar a \`TuPuenteGut\`
2. Instalar dependencias: \`npm install\`
3. Crear \`.env.local\` (no subir a GitHub) con \`VITE_APP_TOKEN=...\`
4. Compilar archivos estáticos: \`npm run build\`
5. Subir \`dist/\` a \`/home2/beceacbf/public_html/tupuente/app/\` y \`php_backend/\` a \`/home2/beceacbf/public_html/tupuente/\`.

---

## 5. Futuro alcance (siguiente versión funcional)

1. **Interfaz web adaptativa por idioma (Maya y Náhuatl simplificados):** Adaptar también encabezados, navegación y botones clave de la página cuando se elija Maya o Náhuatl.
2. **Base de datos de respuestas predeterminadas ante fallos de API:** Servir respuestas guiadas y verificadas desde MySQL si falla la conexión con Gemini o se alcanza un límite de cuota.
3. **Ampliación a más lenguas indígenas, iniciando con Seri (*Comcaac*) de Sonora:** Incorporar nuevas lenguas originarias de la región con acompañamiento comunitario.
`;
}

const FUNCTIONAL_ITEMS = [
  {
    title: "Selector dual (Escribir duda / Hablar)",
    desc: "Chat escrito con foto comprimida opcional de aviso escolar y captura de voz mediante Web Speech API (es-MX) con respaldo MediaRecorder hacia voz.php.",
  },
  {
    title: "Fuentes verificadas + respaldo web",
    desc: "Prioriza fuentes oficiales curadas en MySQL (fuente_verificada). Si no hay coincidencia local, consulta la API REST de Gemini con búsqueda en Google y muestra aviso de verificación.",
  },
  {
    title: "Lectura en voz alta en navegador",
    desc: "Usa speechSynthesis (es-MX, velocidad 0.9) sin depender de un servicio TTS en servidor. En Maya o Náhuatl lee el resumen en español (resumen_es) con aviso claro.",
  },
  {
    title: "Lenguas indígenas en validación",
    desc: "Responde en Maya o Náhuatl solo cuando el usuario las elige o escribe en ellas, mostrando etiqueta 'en validación', nota comunitaria y equivalente en español.",
  },
  {
    title: "Privacidad y registro anónimo",
    desc: "Nunca solicita CURP, domicilio, identificaciones ni datos económicos. No guarda imágenes ni audios; en MySQL solo registra métricas anónimas.",
  },
  {
    title: "Compilación estática bajo /tupuente/app/",
    desc: "Frontend compilado con Vite (base: '/tupuente/app/') para hospedarse en hosting compartido Apache/HostGator junto a WordPress + SpeedyCache.",
  },
];

export const ProjectDocumentation: React.FC = () => {
  const [imageFailed, setImageFailed] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);
  const [pingData, setPingData] = useState<PingResponse | null>(null);
  const [pingLoading, setPingLoading] = useState(false);
  const [pingError, setPingError] = useState<string | null>(null);

  async function runPingCheck() {
    setPingLoading(true);
    setPingError(null);
    try {
      const res = await fetch(API_ENDPOINTS.ping, {
        method: "GET",
        headers: getApiHeaders(false),
      });
      const contentType = (res.headers.get("content-type") || "").toLowerCase();
      if (!contentType.includes("application/json")) {
        throw new Error(
          `El endpoint ${API_ENDPOINTS.ping} no devolvió JSON (HTTP ${res.status}). Verifica el despliegue PHP.`
        );
      }
      const data = (await res.json()) as PingResponse;
      if (!res.ok || !data.ok) {
        throw new Error(`El servidor respondió con estado HTTP ${res.status}.`);
      }
      setPingData(data);
    } catch (err) {
      setPingError(
        err instanceof Error
          ? err.message
          : "No se pudo consultar /tupuente/api/ping.php."
      );
    } finally {
      setPingLoading(false);
    }
  }

  function handleCopyMarkdown() {
    navigator.clipboard.writeText(generateReadmeMarkdown());
    setCopiedMd(true);
    window.setTimeout(() => setCopiedMd(false), 2200);
  }

  function handlePrint() {
    window.print();
  }

  return (
    <article className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Portada + 1. Resumen ejecutivo */}
      <header className="bg-white border border-stone-200 rounded-2xl overflow-hidden print-break-inside-avoid">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#9A7148]">
                <span>Documentación técnica</span>
                <span aria-hidden="true">·</span>
                <span>Campus Hermosillo</span>
                <span aria-hidden="true">·</span>
                <span>ODS 10 · HostGator PHP 8 + React</span>
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-stone-900 text-balance leading-tight">
                Tu Puente — Arquitectura de producción y manual
              </h1>

              <div className="space-y-1.5 pt-1">
                <h2 className="text-xs font-bold text-stone-800">
                  1. Resumen ejecutivo
                </h2>
                <p className="text-stone-600 text-[15px] leading-relaxed">
                  <strong className="text-stone-900">Tu Puente</strong> orienta a
                  jóvenes de 15 a 17 años y sus familias de comunidades indígenas
                  en México sobre CURP, actas de nacimiento, inscripciones,
                  becas y pagos escolares. Opera como aplicación web estática en{" "}
                  <code className="font-mono text-xs">/tupuente/app/</code>{" "}
                  conectada a una API en PHP 8.3 y MySQL 8 en{" "}
                  <code className="font-mono text-xs">/tupuente/api/</code>, sin
                  Node.js en el servidor y sin exponer llaves al navegador.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500 pt-1">
                <span>
                  Integrantes: Ariel Francisco León Bermudez, José Eufemio
                  Carrillo Muñoz y Benjamín Morales Cordova
                </span>
                <span aria-hidden="true">·</span>
                <a
                  href={GITHUB_REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-stone-700 underline decoration-stone-300 hover:text-[#C8195B]"
                >
                  <span>Repositorio GitHub: Eufi246/TuPuenteGut</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 no-print">
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#C8195B] hover:bg-[#A6124A] text-white rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir o guardar PDF</span>
              </button>

              <button
                type="button"
                onClick={handleCopyMarkdown}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-white hover:bg-stone-50 text-stone-800 border border-stone-300 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {copiedMd ? (
                  <>
                    <Check className="w-4 h-4 text-[#226628]" />
                    <span>README.md copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copiar README.md (Markdown)</span>
                  </>
                )}
              </button>

              <a
                href={AI_LOG_PDF_PATH}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#226628] hover:bg-[#184D1D] text-white rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <FileText className="w-4 h-4" />
                <span>Bitácora de IA (PDF)</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#FAF8F5] border-t lg:border-t-0 lg:border-l border-stone-200 min-h-[240px]">
            {!imageFailed ? (
              <img
                src={HERO_ILLUSTRATION_PATH}
                alt="Ilustración editorial de un puente de piedra y adobe conectando una comunidad rural mexicana con un campus universitario"
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full min-h-[240px] flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#FAF8F5] via-stone-100 to-stone-200">
                <p className="font-serif text-lg font-semibold text-stone-800">
                  Tu Puente
                </p>
                <p className="text-xs text-stone-600 mt-1">
                  Comunidad · Educación · Accesibilidad
                </p>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 2. Evolución arquitectónica */}
      <section className="space-y-5 print-break-inside-avoid">
        <h2 className="font-serif text-2xl font-semibold text-stone-900">
          2. Concepto, ODS 10 y migración a hosting compartido
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-2">
            <p className="text-xs font-semibold text-[#C8195B]">
              ODS 10 · Reducción de las desigualdades
            </p>
            <p className="text-sm text-stone-600 leading-relaxed">
              Reduce barreras lingüísticas, tecnológicas y burocráticas para que
              estudiantes de comunidades indígenas consulten trámites escolares y
              de identidad sin intermediarios ni entrega de datos personales.
            </p>
          </div>

          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-2">
            <p className="text-xs font-semibold text-[#226628]">
              Entorno HostGator (sin Node.js)
            </p>
            <p className="text-sm text-stone-600 leading-relaxed">
              Frontend compilado como SPA estática en{" "}
              <code className="font-mono text-xs">/tupuente/app/</code> y
              backend en PHP 8.3 + PDO MySQL 8 en{" "}
              <code className="font-mono text-xs">/tupuente/api/</code>, bajo
              el host canónico{" "}
              <code className="font-mono text-xs">
                https://clubdecienciafronteriza.com
              </code>
              .
            </p>
          </div>
        </div>

        <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-stone-200 bg-[#FAF8F5]/70">
            <h3 className="text-sm font-bold text-stone-900">
              Comparativa: prototipo AI Studio vs. arquitectura en producción
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#FAF8F5] border-b border-stone-200 text-stone-700">
                  <th className="py-3 px-4 font-bold w-48">Componente</th>
                  <th className="py-3 px-4 font-bold">Versión prototipo</th>
                  <th className="py-3 px-4 font-bold">Arquitectura PHP + Estático</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {AUDIT_COMPARISONS.map((item) => (
                  <tr key={item.area} className="align-top">
                    <td className="py-3 px-4 font-semibold text-stone-900">
                      {item.area}
                    </td>
                    <td className="py-3 px-4 text-stone-600 leading-relaxed">
                      {item.boceto}
                    </td>
                    <td className="py-3 px-4 text-stone-800 leading-relaxed">
                      {item.solucion}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 3. Documentación funcional */}
      <section className="space-y-4 print-break-inside-avoid">
        <h2 className="font-serif text-2xl font-semibold text-stone-900">
          3. Capacidades funcionales
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {FUNCTIONAL_ITEMS.map((feat, idx) => (
            <div
              key={feat.title}
              className="bg-white border border-stone-200 rounded-2xl p-5 space-y-2"
            >
              <p className="text-xs font-semibold text-[#9A7148] tabular-nums">
                0{idx + 1}
              </p>
              <h3 className="text-sm font-bold text-stone-900 leading-snug">
                {feat.title}
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                {feat.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Documentación técnica y endpoints PHP */}
      <section className="space-y-5 print-break-inside-avoid">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-stone-900">
              4. Arquitectura técnica y endpoints PHP
            </h2>
            <p className="text-sm text-stone-600">
              El modelo de Gemini se configura en el servidor mediante la constante{" "}
              <code className="font-mono text-xs">GEMINI_MODEL</code> en{" "}
              <code className="font-mono text-xs">
                /home2/beceacbf/config/tupuente_config.php
              </code>
              .
            </p>
          </div>

          <button
            type="button"
            onClick={() => void runPingCheck()}
            disabled={pingLoading}
            className="no-print inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#226628] hover:bg-[#184D1D] text-white rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {pingLoading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Activity className="w-3.5 h-3.5" />
            )}
            <span>Probar servidor (ping.php)</span>
          </button>
        </div>

        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-stretch text-sm">
            <div className="bg-[#FAF8F5] border border-stone-200 rounded-xl p-4 space-y-1">
              <p className="text-xs font-bold text-[#C8195B]">1. SPA Estática</p>
              <p className="font-semibold text-stone-900">/tupuente/app/</p>
              <p className="text-xs text-stone-600">
                React 19 + Vite, comprimiendo imágenes (máx. 1280 px) y capturando voz en navegador.
              </p>
            </div>

            <div className="bg-[#FAF8F5] border border-stone-200 rounded-xl p-4 space-y-1">
              <p className="text-xs font-bold text-[#9A7148]">2. Seguridad PHP</p>
              <p className="font-semibold text-stone-900">bootstrap.php</p>
              <p className="text-xs text-stone-600">
                Valida X-App-Token (hash_equals), rate limit por IP y zona America/Hermosillo.
              </p>
            </div>

            <div className="bg-[#FAF8F5] border border-stone-200 rounded-xl p-4 space-y-1">
              <p className="text-xs font-bold text-[#226628]">3. MySQL + Gemini</p>
              <p className="font-semibold text-stone-900">2 pasos de respuesta</p>
              <p className="text-xs text-stone-600">
                Primero fuentes verificadas en MySQL; si no hay, respaldo con Google Search.
              </p>
            </div>

            <div className="bg-[#FAF8F5] border border-stone-200 rounded-xl p-4 space-y-1">
              <p className="text-xs font-bold text-stone-700">4. Salida Segura</p>
              <p className="font-semibold text-stone-900">Pasos + Voz Browser</p>
              <p className="text-xs text-stone-600">
                Pasos cortos, fuentes con fecha, aviso de validación y speechSynthesis (es-MX).
              </p>
            </div>
          </div>

          {pingError && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-900">
              {pingError}
            </div>
          )}

          {pingData && (
            <div className="bg-[#FAF8F5] border border-stone-200 rounded-xl p-4 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <div>
                <span className="text-stone-500 block">Estado</span>
                <span className="font-bold text-[#226628]">
                  {pingData.ok ? "OK" : "Error"}
                </span>
              </div>
              <div>
                <span className="text-stone-500 block">PHP</span>
                <span className="font-mono font-semibold text-stone-900">
                  {pingData.php}
                </span>
              </div>
              <div>
                <span className="text-stone-500 block">MySQL</span>
                <span className="font-semibold text-stone-900">
                  {pingData.db ? "Conectada" : "Sin conexión"}
                </span>
              </div>
              <div>
                <span className="text-stone-500 block">cURL / Config</span>
                <span className="font-semibold text-stone-900">
                  {pingData.curl && pingData.config ? "Listos" : "Pendiente"}
                </span>
              </div>
              <div>
                <span className="text-stone-500 block">Hora Hermosillo</span>
                <span className="font-mono font-semibold text-stone-900">
                  {pingData.hora_servidor}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <code className="font-mono text-xs font-semibold text-[#C8195B]">
                POST /tupuente/api/chat.php
              </code>
              <span className="text-xs text-stone-500">X-App-Token</span>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              Recibe pregunta, estado, nivel, idioma, hasta 6 turnos de historial
              e imagen opcional comprimida. Consulta fuentes verificadas o usa
              Google Search como respaldo.
            </p>
            <pre className="font-mono text-[11px] bg-[#FAF8F5] border border-stone-200 rounded-xl p-3 overflow-x-auto text-stone-800">
{`Req: { pregunta, estado, nivel, idioma, historial, imagen_base64?, imagen_mime? }
Res: { ok, data: { idioma_detectado, idioma_estado, puede_confirmar, origen, resumen, resumen_es?, pasos[], consejo_practico, derivacion, fuentes[] }, ms }`}
            </pre>
          </div>

          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <code className="font-mono text-xs font-semibold text-[#226628]">
                POST /tupuente/api/voz.php
              </code>
              <span className="text-xs text-stone-500">Máx. 2 MB</span>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              Respaldo cuando Web Speech API no está disponible. Recibe{" "}
              <code className="font-mono">audio_base64</code> (WebM, OGG, MP4,
              MPEG o WAV), transcribe con <code className="font-mono">GEMINI_MODEL</code>{" "}
              sin guardar el archivo y reutiliza <code className="font-mono">chat.php</code>.
            </p>
            <pre className="font-mono text-[11px] bg-[#FAF8F5] border border-stone-200 rounded-xl p-3 overflow-x-auto text-stone-800">
{`Req: { audio_base64, audio_mime, idioma, estado, nivel }
Res: { ok, data: { transcripcion, ...campos_de_chat }, ms }`}
            </pre>
          </div>
        </div>
      </section>

      {/* 5. Compilación y despliegue */}
      <section className="space-y-5 print-break-inside-avoid">
        <h2 className="font-serif text-2xl font-semibold text-stone-900">
          5. Compilación y despliegue en HostGator
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-stone-900">
              A. Compilar frontend estático
            </h3>
            <ol className="space-y-2 text-xs text-stone-700 leading-relaxed list-decimal pl-4">
              <li>
                Clonar{" "}
                <code className="font-mono bg-stone-100 px-1.5 py-0.5 rounded break-all">
                  git clone https://github.com/Eufi246/TuPuenteGut.git
                </code>{" "}
                e instalar con <code className="font-mono bg-stone-100 px-1.5 py-0.5 rounded">npm install</code>.
              </li>
              <li>
                Crear <code className="font-mono bg-stone-100 px-1.5 py-0.5 rounded">.env.local</code>{" "}
                (excluido de GitHub) con{" "}
                <code className="font-mono bg-stone-100 px-1.5 py-0.5 rounded">
                  VITE_APP_TOKEN=...
                </code>
                .
              </li>
              <li>
                Ejecutar{" "}
                <code className="font-mono bg-stone-100 px-1.5 py-0.5 rounded">
                  npm run build
                </code>{" "}
                para generar <code className="font-mono">dist/</code> con{" "}
                <code className="font-mono">base: '/tupuente/app/'</code>.
              </li>
              <li>
                Subir el contenido de <code className="font-mono">dist/</code> a{" "}
                <code className="font-mono bg-stone-100 px-1.5 py-0.5 rounded">
                  /home2/beceacbf/public_html/tupuente/app/
                </code>{" "}
                (incluyendo <code className="font-mono">.htaccess</code>).
              </li>
            </ol>
          </div>

          <div className="lg:col-span-6 bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-stone-900">
              B. Backend PHP y configuración segura
            </h3>
            <ul className="space-y-2 text-xs text-stone-700 leading-relaxed list-disc pl-4">
              <li>
                Subir <code className="font-mono">php_backend/api/*</code> y{" "}
                <code className="font-mono">php_backend/lib/*</code> a{" "}
                <code className="font-mono bg-stone-100 px-1.5 py-0.5 rounded">
                  /home2/beceacbf/public_html/tupuente/
                </code>{" "}
                conservando el <code className="font-mono">.htaccess</code> de raíz de <code className="font-mono">tupuente/</code>.
              </li>
              <li>
                Importar <code className="font-mono">sql/migration_v2.sql</code> en phpMyAdmin sobre{" "}
                <code className="font-mono">beceacbf_tupuente</code>.
              </li>
              <li>
                Agregar <code className="font-mono">MAX_AUDIO_BYTES</code> en{" "}
                <code className="font-mono bg-stone-100 px-1.5 py-0.5 rounded">
                  /home2/beceacbf/config/tupuente_config.php
                </code>{" "}
                (fuera de <code className="font-mono">public_html</code>).
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 6. Repositorio y Bitácora de Uso Responsable de IA (PDF) */}
      <section className="space-y-4 print-break-inside-avoid">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-stone-900">
              6. Repositorio y bitácora de uso responsable de IA
            </h2>
            <p className="text-sm text-stone-600">
              Acceso al código fuente en GitHub y a la declaración completa de
              uso responsable de inteligencia artificial (PDF).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 no-print">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-stone-900 hover:bg-stone-800 text-white rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Abrir GitHub</span>
            </a>
            <a
              href={AI_LOG_PDF_PATH}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-white hover:bg-stone-50 text-stone-800 border border-stone-300 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Abrir PDF en pestaña</span>
            </a>
            <a
              href={AI_LOG_PDF_PATH}
              download="Bitacora_de_Uso_Responsable_de_IA_-_Tu_Puente.pdf"
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-[#226628] hover:bg-[#184D1D] text-white rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Descargar PDF</span>
            </a>
          </div>
        </div>

        <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="bg-[#FAF8F5] border border-stone-200 rounded-xl p-4 space-y-1">
              <span className="font-bold text-stone-900 block">
                Repositorio oficial en GitHub
              </span>
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-[#C8195B] underline break-all hover:text-[#A6124A]"
              >
                {GITHUB_REPO_URL}
              </a>
            </div>
            <div className="bg-[#FAF8F5] border border-stone-200 rounded-xl p-4 space-y-1">
              <span className="font-bold text-stone-900 block">
                Documento adjunto de declaración de IA
              </span>
              <a
                href={AI_LOG_PDF_PATH}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#226628] font-medium underline hover:text-[#184D1D]"
              >
                Bitácora de Uso Responsable de IA - Tu Puente (PDF)
              </a>
            </div>
          </div>

          <div className="no-print overflow-hidden rounded-xl border border-stone-200 bg-stone-50">
            <iframe
              src={AI_LOG_PDF_PATH}
              title="Bitácora de Uso Responsable de IA - Tu Puente"
              className="w-full h-[640px]"
            />
          </div>
        </div>
      </section>

      {/* 7. Futuro alcance */}
      <section className="space-y-5 print-break-inside-avoid">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-stone-900">
            7. Futuro alcance (siguiente versión funcional)
          </h2>
          <p className="text-sm text-stone-600 mt-1">
            Mejoras planificadas a partir de la retroalimentación recibida para
            la próxima iteración de Tu Puente.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-2.5">
            <p className="text-xs font-semibold text-[#C8195B]">
              01 · Interfaz multilenguaje
            </p>
            <h3 className="text-sm font-bold text-stone-900 leading-snug">
              Cambio dinámico de la página a Maya y Náhuatl simplificados
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              Vincular el selector de idioma con la interfaz web para adaptar
              encabezados, botones principales y guías rápidas a una versión
              simplificada en Maya o Náhuatl.
            </p>
          </div>

          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-2.5">
            <p className="text-xs font-semibold text-[#226628]">
              02 · Contingencia y disponibilidad
            </p>
            <h3 className="text-sm font-bold text-stone-900 leading-snug">
              Base de datos con respuestas predeterminadas ante fallos de API
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              Guardar un catálogo de respuestas validadas en MySQL para seguir
              orientando al estudiante si falla temporalmente la API de Google.
            </p>
          </div>

          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-2.5">
            <p className="text-xs font-semibold text-[#9A7148]">
              03 · Cobertura regional
            </p>
            <h3 className="text-sm font-bold text-stone-900 leading-snug">
              Nuevas lenguas indígenas, iniciando con Seri de Sonora
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              Ampliar el soporte lingüístico con hablantes de la región,
              comenzando por la lengua <strong>Seri (Comcaac)</strong> de Sonora.
            </p>
          </div>
        </div>
      </section>
    </article>
  );
};

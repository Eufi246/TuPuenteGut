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
import { AUDIT_COMPARISONS } from "../data/tramites";
import { HealthResponse } from "../types";

const HERO_ILLUSTRATION_PATH =
  "/src/assets/images/tu_puente_hero_1795717047272.jpg";
const GITHUB_REPO_URL = "https://github.com/Eufi246/TuPuenteGut";
const AI_LOG_PDF_PATH =
  "/assets/aistudio/Bitacora_de_Uso_Responsable_de_IA_-_Tu_Puente__1__d5832421.pdf";

function generateReadmeMarkdown(): string {
  return `# Tu Puente — Asistente Educativo Comunitario

**Equipo:** Tu Puente  
**Campus:** Hermosillo  
**Integrantes:** Ariel Francisco León Bermudez, José Eufemio Carrillo Muñoz y Benjamín Morales Cordova  
**Repositorio:** https://github.com/Eufi246/TuPuenteGut

---

## 1. Resumen ejecutivo

**Tu Puente** es una aplicación web de orientación educativa diseñada para acompañar a jóvenes de comunidades indígenas en México durante trámites escolares y de identidad, como CURP, actas de nacimiento, inscripciones, becas y pagos. Su propuesta innovadora combina comunicación accesible por texto y notas de voz (*Push-to-Talk*) con respuestas paso a paso en lenguaje claro, lectura en voz alta y verificación en portales oficiales mediante Gemini y búsqueda en Google. Con ello reduce barreras tecnológicas y burocráticas, acercando información confiable desde cualquier teléfono o computadora.

---

## 2. Boceto y concepto

### Problema que atiende
Muchos jóvenes provenientes de comunidades indígenas en México enfrentan dificultades para iniciar o continuar su trayectoria educativa debido a información dispersa, lenguaje burocrático técnico en portales gubernamentales y dudas sobre requisitos, pagos o convocatorias vigentes (como CURP, actas de nacimiento, fichas escolares y becas).

### Propuesta de solución
**Tu Puente** funciona como un guía cercano disponible por chat escrito o por notas de voz desde el navegador. Traduce procesos administrativos complejos en pasos cortos y concretos, permite contextualizar la consulta por estado y nivel educativo, ofrece accesos rápidos a los trámites más frecuentes y muestra enlaces a portales oficiales para verificar cada dato.

### Alineación con los Objetivos de Desarrollo Sostenible (ODS)
- **ODS 10 — Reducción de las desigualdades:** Disminuye la brecha informativa y digital que afecta a estudiantes de comunidades indígenas al facilitar el acceso a trámites de identidad, educación media superior, educación superior y programas de becas sin intermediarios.
- **ODS 11 — Ciudades y comunidades sostenibles:** Fortalece la inclusión social y el vínculo entre comunidades rurales o indígenas y los servicios públicos y educativos, reduciendo traslados innecesarios por falta de documentación completa.

---

## 3. Documentación funcional

1. **Selector dual de comunicación (Escribir duda / Hablar):** Permite enviar preguntas por chat de texto o grabar una nota de voz manteniendo presionado el botón de micrófono (*Push-to-Talk*, compatible con pantalla táctil y ratón, además de modo clic).
2. **Contexto regional y educativo:** Selectores de **Estado** de la República Mexicana y **Nivel** (*General*, *Secundaria / Media Superior*, *Universidad / Tecnológico* y *Trámite de Identidad*) para adaptar la orientación.
3. **Transcripción automática y lectura en voz alta:** Las notas de voz se transcriben al historial y cada respuesta incluye un botón **Escuchar** (y lectura automática opcional) para reproducir la explicación en audio.
4. **Trámites comunes y directorio de guías:** Accesos rápidos y sección dedicada (**Trámites y guías**) con filtros, buscador, requisitos habituales, costo estimado, consejos prácticos y consulta directa para CURP, Acta de Nacimiento, Inscripción Escolar, Becas Benito Juárez, Pagos/Fichas y Constancia de Estudios.
5. **Fuentes oficiales verificables:** Debajo de cada respuesta se enlistan los enlaces consultados mediante búsqueda en Google.
6. **Vista de demostración móvil y ficha técnica integrada:** Alternancia entre **Vista completa** y **Boceto móvil** (\`390 px\`) más documentación exportable.

---

## 4. Documentación técnica

### Arquitectura general y stack tecnológico
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, Lucide React.
- **Backend:** Node.js, Express 4, Multer 2.5, \`dotenv\`, \`tsx\` en un único servicio en el puerto \`3000\`.
- **Inteligencia Artificial:** SDK \`@google/genai\` (\`^3.6.1\`) ejecutado exclusivamente en el servidor (\`server.ts\`).

### Integración de Gemini en el flujo de la aplicación
- \`POST /api/chat/text\` → \`gemini-4-hydrogen\` + \`googleSearch\`: responde dudas escritas en pasos claros con fuentes oficiales.
- \`POST /api/chat/audio\` → \`gemini-3.5-transcribe\` + \`gemini-4-hydrogen\`: transcribe la nota de voz en español y genera la respuesta educativa fundamentada.
- \`POST /api/tts\` → \`gemini-3.8-flash-lite-tts\`: sintetiza la respuesta en audio WAV (\`audio/wav\`, voz \`Kore\`).
- \`GET /api/health\` → Verifica el estado del servidor, los modelos y la disponibilidad de \`GEMINI_API_KEY\`.

---

## 5. Manual de usuario

### A. Acceso y ejecución local
1. Clonar el repositorio: \`git clone https://github.com/Eufi246/TuPuenteGut.git\` y entrar a la carpeta \`TuPuenteGut\`
2. Instalar dependencias: \`npm install\`
3. Configurar \`GEMINI_API_KEY\` en el entorno o en \`.env\` local.
4. Ejecutar \`npm run dev\` (o \`npm run build\` y \`npm start\`) y abrir \`http://localhost:3000\`.

### B. Uso paso a paso
1. Elige **Escribir duda** o **Hablar** en **Prototipo en vivo**.
2. Selecciona opcionalmente tu **Estado** y **Nivel**.
3. Escribe tu pregunta o presiona un botón de **Trámites comunes**.
4. Si usas voz, permite el micrófono, mantén presionado el botón para hablar y suéltalo para enviar.
5. Escucha, copia o revisa los enlaces oficiales, o explora la pestaña **Trámites y guías**.

---

## 6. Accesibilidad e impacto

- **Interacción por voz y lectura asistida** para facilitar el uso desde teléfonos celulares.
- **Lenguaje claro y sin tecnicismos** con pasos numerados y consejos prácticos.
- **Botones amplios y diseño responsivo** aptos para uso táctil con una mano.
- **Orientación libre de intermediarios** con enlaces oficiales gratuitos (\`gob.mx\`).

---

## 7. Bitácora de uso responsable de IA

La declaración completa de herramientas, modelos, prompts y validación humana está disponible en el documento **Bitácora de Uso Responsable de IA - Tu Puente (PDF)** integrado en la sección de Documentación de la aplicación web.
`;
}

const FUNCTIONAL_ITEMS = [
  {
    title: "Selector dual (Escribir duda / Hablar)",
    desc: "Permite elegir entre chat por teclado o notas de voz Push-to-Talk (mantener presionado o activar por clic), compatible con pantallas táctiles y ratón.",
  },
  {
    title: "Contexto regional y nivel educativo",
    desc: "Selectores de Estado de la República Mexicana y Nivel escolar para adaptar requisitos, portales y pasos a la entidad del estudiante.",
  },
  {
    title: "Transcripción y lectura en voz alta",
    desc: "Convierte el audio hablado en texto visible en el chat y permite escuchar cualquier respuesta con el botón Escuchar o de forma automática.",
  },
  {
    title: "Trámites comunes y directorio de guías",
    desc: "Accesos rápidos y catálogo filtrable con requisitos, costos estimados y consejos para CURP, Acta de Nacimiento, Inscripción, Becas, Pagos y Constancias.",
  },
  {
    title: "Fuentes oficiales verificables",
    desc: "Extrae y muestra debajo de cada respuesta los enlaces oficiales encontrados mediante búsqueda en Google para consulta directa.",
  },
  {
    title: "Vista Boceto móvil y ficha exportable",
    desc: "Alterna entre Vista completa y Boceto móvil (390 px) en vivo, e incluye esta documentación lista para copiar en README.md o imprimir en PDF.",
  },
];

export const ProjectDocumentation: React.FC = () => {
  const [imageFailed, setImageFailed] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState(false);
  const [healthError, setHealthError] = useState<string | null>(null);

  async function runHealthCheck() {
    setHealthLoading(true);
    setHealthError(null);
    try {
      const res = await fetch("/api/health");
      if (!res.ok) throw new Error("El servidor no respondió correctamente.");
      const data = (await res.json()) as HealthResponse;
      setHealth(data);
    } catch (err) {
      setHealthError(
        err instanceof Error ? err.message : "No se pudo consultar /api/health."
      );
    } finally {
      setHealthLoading(false);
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
                <span>Documentación del proyecto</span>
                <span aria-hidden="true">·</span>
                <span>Campus Hermosillo</span>
                <span aria-hidden="true">·</span>
                <span>Equipo: Tu Puente</span>
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-stone-900 text-balance leading-tight">
                Tu Puente — Guía técnica y manual de usuario
              </h1>

              <div className="space-y-1.5 pt-1">
                <h2 className="text-xs font-bold text-stone-800">
                  1. Resumen ejecutivo
                </h2>
                <p className="text-stone-600 text-[15px] leading-relaxed">
                  <strong className="text-stone-900">Tu Puente</strong> es una
                  aplicación web de orientación educativa diseñada para acompañar
                  a jóvenes de comunidades indígenas en México durante trámites
                  escolares y de identidad, como CURP, actas de nacimiento,
                  inscripciones, becas y pagos. Su propuesta innovadora combina
                  comunicación accesible por texto y notas de voz (<em>Push-to-Talk</em>)
                  con respuestas paso a paso en lenguaje claro, lectura en voz
                  alta y verificación en portales oficiales mediante Gemini y
                  búsqueda en Google.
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

      {/* 2. Boceto y concepto + Alineación ODS 10 y 11 */}
      <section className="space-y-5 print-break-inside-avoid">
        <h2 className="font-serif text-2xl font-semibold text-stone-900">
          2. Boceto, concepto y alineación con los ODS
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-2">
            <h3 className="font-bold text-stone-900 text-sm">
              Problema que atiende
            </h3>
            <p className="text-sm text-stone-600 leading-relaxed">
              Muchos jóvenes provenientes de comunidades indígenas en México
              enfrentan dificultades para iniciar o continuar su trayectoria
              educativa debido a información dispersa, lenguaje burocrático
              técnico en portales gubernamentales y dudas sobre requisitos,
              pagos o convocatorias vigentes.
            </p>
          </div>

          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-2">
            <h3 className="font-bold text-stone-900 text-sm">
              Propuesta de solución
            </h3>
            <p className="text-sm text-stone-600 leading-relaxed">
              Tu Puente ofrece un guía cercano por chat escrito o notas de voz
              desde el navegador. Traduce procesos administrativos complejos en
              pasos cortos, contextualiza según el estado y nivel escolar, y
              muestra enlaces a portales oficiales para verificar cada dato.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-2">
            <p className="text-xs font-semibold text-[#C8195B]">
              ODS 10 · Reducción de las desigualdades
            </p>
            <p className="text-sm text-stone-600 leading-relaxed">
              Disminuye la brecha informativa y digital que afecta a estudiantes
              de comunidades indígenas al facilitar el acceso a trámites de
              identidad, educación media superior, universidad y programas de
              becas sin intermediarios.
            </p>
          </div>

          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-2">
            <p className="text-xs font-semibold text-[#226628]">
              ODS 11 · Ciudades y comunidades sostenibles
            </p>
            <p className="text-sm text-stone-600 leading-relaxed">
              Fortalece la inclusión social y el vínculo entre comunidades
              rurales o indígenas y los servicios públicos y educativos,
              reduciendo traslados innecesarios por falta de documentación
              completa.
            </p>
          </div>
        </div>

        {/* Revisión y mejoras aplicadas al boceto original */}
        <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-stone-200 bg-[#FAF8F5]/70">
            <h3 className="text-sm font-bold text-stone-900">
              Evolución del boceto inicial al prototipo funcional
            </h3>
            <p className="text-xs text-stone-600 mt-0.5">
              Comparativa técnica entre los archivos originales (index.html,
              server.js, package.json) y la implementación actual.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#FAF8F5] border-b border-stone-200 text-stone-700">
                  <th className="py-3 px-4 font-bold w-48">Componente</th>
                  <th className="py-3 px-4 font-bold">Hallazgo en el boceto</th>
                  <th className="py-3 px-4 font-bold">Solución implementada</th>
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
          3. Documentación funcional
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

      {/* 4. Documentación técnica */}
      <section className="space-y-5 print-break-inside-avoid">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-stone-900">
              4. Documentación técnica y arquitectura con Gemini
            </h2>
            <p className="text-sm text-stone-600">
              Arquitectura cliente-servidor unificada en el puerto 3000 con
              separación estricta de credenciales en el servidor.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void runHealthCheck()}
            disabled={healthLoading}
            className="no-print inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#226628] hover:bg-[#184D1D] text-white rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {healthLoading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Activity className="w-3.5 h-3.5" />
            )}
            <span>Verificar servidor (/api/health)</span>
          </button>
        </div>

        {/* Diagrama de flujo */}
        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-stretch text-sm">
            <div className="bg-[#FAF8F5] border border-stone-200 rounded-xl p-4 space-y-1">
              <p className="text-xs font-bold text-[#C8195B]">1. Cliente Web</p>
              <p className="font-semibold text-stone-900">React 19 + Vite</p>
              <p className="text-xs text-stone-600">
                Captura texto, selector estatal/nivel o audio WebM del micrófono.
              </p>
            </div>

            <div className="bg-[#FAF8F5] border border-stone-200 rounded-xl p-4 space-y-1">
              <p className="text-xs font-bold text-[#9A7148]">2. API Express</p>
              <p className="font-semibold text-stone-900">server.ts (Multer)</p>
              <p className="text-xs text-stone-600">
                Valida entradas, inyecta prompt educativo y lee GEMINI_API_KEY.
              </p>
            </div>

            <div className="bg-[#FAF8F5] border border-stone-200 rounded-xl p-4 space-y-1">
              <p className="text-xs font-bold text-[#226628]">3. Modelos Gemini</p>
              <p className="font-semibold text-stone-900">
                Hydrogen · Transcribe · TTS
              </p>
              <p className="text-xs text-stone-600">
                Transcribe voz, consulta Google Search y genera audio WAV.
              </p>
            </div>

            <div className="bg-[#FAF8F5] border border-stone-200 rounded-xl p-4 space-y-1">
              <p className="text-xs font-bold text-stone-700">4. Salida Accesible</p>
              <p className="font-semibold text-stone-900">Pasos + Fuentes + Voz</p>
              <p className="text-xs text-stone-600">
                Muestra pasos numerados, enlaces oficiales y botón Escuchar.
              </p>
            </div>
          </div>

          {healthError && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-900">
              {healthError}
            </div>
          )}

          {health && (
            <div className="bg-[#FAF8F5] border border-stone-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-stone-500 block">Estado API</span>
                <span className="font-bold text-[#226628]">{health.status}</span>
              </div>
              <div>
                <span className="text-stone-500 block">Modelo de diálogo</span>
                <span className="font-mono font-semibold text-stone-900">
                  {health.models.chat}
                </span>
              </div>
              <div>
                <span className="text-stone-500 block">Transcripción</span>
                <span className="font-mono font-semibold text-stone-900">
                  {health.models.transcribe}
                </span>
              </div>
              <div>
                <span className="text-stone-500 block">Clave en servidor</span>
                <span className="font-semibold text-stone-900">
                  {health.apiKeyConfigured ? "Configurada" : "Pendiente en Secrets"}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Endpoints y stack */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <code className="font-mono text-xs font-semibold text-[#C8195B]">
                POST /api/chat/text
              </code>
              <span className="text-xs text-stone-500">gemini-4-hydrogen</span>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              Procesa preguntas escritas con historial, contexto de estado/nivel
              y grounding en Google Search.
            </p>
            <pre className="font-mono text-[11px] bg-[#FAF8F5] border border-stone-200 rounded-xl p-3 overflow-x-auto text-stone-800">
{`Req: { message, history, stateContext, levelContext }
Res: { reply, sources: [{ title, url }], updatedHistory }`}
            </pre>
          </div>

          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <code className="font-mono text-xs font-semibold text-[#226628]">
                POST /api/chat/audio
              </code>
              <span className="text-xs text-stone-500">
                3.5-transcribe + 4-hydrogen
              </span>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              Recibe audio en memoria (Multer), lo transcribe en español y
              genera una respuesta clara pensada para lectura oral.
            </p>
            <pre className="font-mono text-[11px] bg-[#FAF8F5] border border-stone-200 rounded-xl p-3 overflow-x-auto text-stone-800">
{`Req: FormData(audio: Blob, history, stateContext)
Res: { transcript, reply, sources, updatedHistory }`}
            </pre>
          </div>

          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <code className="font-mono text-xs font-semibold text-[#9A7148]">
                POST /api/tts
              </code>
              <span className="text-xs text-stone-500">
                gemini-3.8-flash-lite-tts
              </span>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              Genera audio WAV en español (voz Kore) para reproducir cualquier
              respuesta del asistente.
            </p>
            <pre className="font-mono text-[11px] bg-[#FAF8F5] border border-stone-200 rounded-xl p-3 overflow-x-auto text-stone-800">
{`Req: { text: string }
Res: { audioBase64: string, mimeType: "audio/wav" }`}
            </pre>
          </div>

          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-2.5">
            <h3 className="text-sm font-bold text-stone-900">
              Stack tecnológico y dependencias
            </h3>
            <ul className="space-y-1.5 text-xs text-stone-700 font-mono">
              <li>Frontend: react ^19.0.1 · vite ^8.3.0 · tailwindcss ^4.3.3</li>
              <li>Backend: express ^4.21.2 · multer ^2.5.0 · tsx ^4.21.0</li>
              <li>IA: @google/genai ^3.6.1 · lucide-react ^0.546.0</li>
            </ul>
          </div>
        </div>
      </section>

      {/* 5. Manual de usuario */}
      <section className="space-y-5 print-break-inside-avoid">
        <h2 className="font-serif text-2xl font-semibold text-stone-900">
          5. Manual de usuario
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Parte A: Instalación */}
          <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-stone-900">
              A. Cómo instalar y abrir en local
            </h3>
            <ol className="space-y-2.5 text-xs text-stone-700 leading-relaxed list-decimal pl-4">
              <li>
                Clonar el repositorio:{" "}
                <code className="font-mono bg-stone-100 px-1.5 py-0.5 rounded break-all">
                  git clone https://github.com/Eufi246/TuPuenteGut.git
                </code>
                {" "}y entrar a{" "}
                <code className="font-mono bg-stone-100 px-1.5 py-0.5 rounded">
                  TuPuenteGut
                </code>
              </li>
              <li>
                Instalar dependencias:{" "}
                <code className="font-mono bg-stone-100 px-1.5 py-0.5 rounded">
                  npm install
                </code>
              </li>
              <li>
                Configurar la variable{" "}
                <code className="font-mono bg-stone-100 px-1.5 py-0.5 rounded">
                  GEMINI_API_KEY
                </code>{" "}
                en un archivo <code className="font-mono">.env</code> local o en
                el panel de secretos.
              </li>
              <li>
                Iniciar el servidor con{" "}
                <code className="font-mono bg-stone-100 px-1.5 py-0.5 rounded">
                  npm run dev
                </code>{" "}
                y abrir{" "}
                <code className="font-mono bg-stone-100 px-1.5 py-0.5 rounded">
                  http://localhost:3000
                </code>
                .
              </li>
            </ol>
          </div>

          {/* Parte B: Uso paso a paso */}
          <div className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-stone-900">
              B. Cómo usar Tu Puente por primera vez
            </h3>
            <ol className="space-y-2.5 text-sm text-stone-700 leading-relaxed list-decimal pl-4">
              <li>
                <strong>Elige cómo comunicarte:</strong> En la pantalla{" "}
                <em>Prototipo en vivo</em>, toca <strong>Escribir duda</strong>{" "}
                si prefieres usar teclado o <strong>Hablar</strong> si prefieres
                enviar una nota de voz.
              </li>
              <li>
                <strong>Indica tu estado y nivel (opcional):</strong> Selecciona
                tu estado (por ejemplo, Sonora o Oaxaca) y nivel escolar para
                recibir información ajustada a tu región.
              </li>
              <li>
                <strong>Envía tu pregunta por texto:</strong> Escribe tu duda
                abajo y presiona <strong>Enviar</strong>, o haz clic directo en
                cualquier botón de <strong>Trámites comunes</strong>.
              </li>
              <li>
                <strong>Envía tu pregunta por voz:</strong> Permite el acceso al
                micrófono cuando el navegador lo pida, mantén presionado el
                botón verde mientras hablas y suéltalo para enviarlo.
              </li>
              <li>
                <strong>Escucha o consulta enlaces:</strong> En cualquier
                respuesta puedes presionar <strong>Escuchar</strong> para oírla
                en voz alta, <strong>Copiar</strong> para guardarla o abrir la
                pestaña <strong>Trámites y guías</strong> para revisar listas de
                documentos.
              </li>
            </ol>
          </div>
        </div>
      </section>

      {/* 6. Accesibilidad e impacto */}
      <section className="space-y-4 print-break-inside-avoid">
        <h2 className="font-serif text-2xl font-semibold text-stone-900">
          6. Accesibilidad e impacto esperado
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-2.5">
            <h3 className="text-sm font-bold text-stone-900">
              Diseño inclusivo y accesible
            </h3>
            <ul className="space-y-2 text-sm text-stone-600 leading-relaxed">
              <li className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full bg-[#C8195B] mt-2 shrink-0"
                />
                <span>
                  Interacción multimodal por voz y lectura en voz alta para
                  facilitar el uso desde teléfonos celulares.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full bg-[#C8195B] mt-2 shrink-0"
                />
                <span>
                  Explicaciones en pasos cortos sin tecnicismos burocráticos.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full bg-[#C8195B] mt-2 shrink-0"
                />
                <span>
                  Botones táctiles amplios con alto contraste para uso cómodo con
                  una mano.
                </span>
              </li>
            </ul>
          </div>

          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-2.5">
            <h3 className="text-sm font-bold text-stone-900">
              Impacto comunitario
            </h3>
            <ul className="space-y-2 text-sm text-stone-600 leading-relaxed">
              <li className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full bg-[#226628] mt-2 shrink-0"
                />
                <span>
                  Orientación gratuita y sin intermediarios mediante enlaces
                  oficiales (gob.mx y portales públicos).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full bg-[#226628] mt-2 shrink-0"
                />
                <span>
                  Prevención de errores en actas, CURP o líneas de pago antes de
                  acudir a ventanillas escolares o municipales.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 7. Repositorio y Bitácora de Uso Responsable de IA (PDF) */}
      <section className="space-y-4 print-break-inside-avoid">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-stone-900">
              7. Repositorio y bitácora de uso responsable de IA
            </h2>
            <p className="text-sm text-stone-600">
              Acceso directo al código fuente en GitHub y al documento PDF con
              la declaración completa de uso de inteligencia artificial.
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
    </article>
  );
};

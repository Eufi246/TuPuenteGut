import React from "react";
import { AlertTriangle, CheckCircle2, ExternalLink, FolderOpen, Languages } from "lucide-react";
import { ChatMessage } from "../types";

interface MarkdownMessageProps {
  message: ChatMessage;
  isUser?: boolean;
  onOpenDirectorio?: () => void;
}

function renderInlineFormatting(line: string, keyPrefix: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold">
          {token.slice(2, -2)}
        </strong>
      );
    } else {
      const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
      if (linkMatch) {
        parts.push(
          <a
            key={`${keyPrefix}-a-${idx}`}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-current/50 hover:decoration-current font-medium"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        parts.push(token);
      }
    }

    lastIndex = match.index + token.length;
    idx += 1;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }

  return parts;
}

export const MarkdownMessage: React.FC<MarkdownMessageProps> = ({
  message,
  isUser = false,
  onOpenDirectorio,
}) => {
  const {
    text,
    pasos,
    consejoPractico,
    derivacion,
    fuentes,
    puedeConfirmar,
    origen,
    idiomaEstado,
    resumenEs,
    notaIdioma,
    detectedLanguage,
    hasImage,
    isError,
  } = message;

  const isIndigenous =
    detectedLanguage === "maya" || detectedLanguage === "nahuatl";
  const showUnconfirmedNotice =
    !isUser &&
    !isError &&
    (puedeConfirmar === false || origen === "busqueda_web");

  return (
    <div className="space-y-3 text-[15px] leading-relaxed">
      {isUser && hasImage && (
        <p className="text-xs font-medium text-rose-100">
          [Imagen de documento o aviso adjunta]
        </p>
      )}

      {!isUser && !isError && isIndigenous && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-xs text-amber-950 flex items-start gap-2">
          <Languages className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-semibold">
              Estado del idioma: {idiomaEstado || "en validación"}
            </p>
            <p>
              {notaIdioma ||
                "Traducción en validación con hablantes de la comunidad."}
            </p>
          </div>
        </div>
      )}

      {showUnconfirmedNotice && (
        <div className="bg-[#FAF8F5] border border-[#9A7148]/40 rounded-xl px-3 py-2 text-xs text-stone-800 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-[#9A7148] shrink-0 mt-0.5" />
          <span>
            {origen === "busqueda_web"
              ? "Respuesta de búsqueda en línea (sin fuente local verificada). Verifica esta información en el portal oficial antes de hacer el trámite."
              : "No se pudo confirmar por completo con una fuente local registrada. Verifica directamente en el portal oficial."}
          </span>
        </div>
      )}

      {!isUser && !isError && origen === "fuente_verificada" && puedeConfirmar && (
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#226628]">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>Fuente oficial verificada en catálogo</span>
        </div>
      )}

      {/* Texto o resumen principal */}
      <div className="space-y-1.5">
        {text.split("\n").map((rawLine, index) => {
          const line = rawLine.trim();
          if (!line) return null;
          return (
            <p key={`p-${index}`}>
              {renderInlineFormatting(line, `p-${index}`)}
            </p>
          );
        })}
      </div>

      {/* Pasos numerados */}
      {!isUser && pasos && pasos.length > 0 && (
        <ol className="space-y-2 pt-1">
          {pasos.map((step, index) => (
            <li key={`step-${index}`} className="flex items-start gap-2.5">
              <span className="tabular-nums font-bold shrink-0 mt-0.5 text-xs w-5 h-5 rounded-full flex items-center justify-center bg-[#C8195B]/10 text-[#C8195B]">
                {index + 1}
              </span>
              <span className="flex-1 text-stone-800">
                {renderInlineFormatting(step, `step-${index}`)}
              </span>
            </li>
          ))}
        </ol>
      )}

      {/* Consejo práctico */}
      {!isUser && consejoPractico && (
        <div className="bg-[#FAF8F5] border border-stone-200 rounded-xl px-3.5 py-2.5 text-xs text-stone-700 leading-relaxed">
          <span className="font-bold text-stone-900">Consejo práctico: </span>
          {renderInlineFormatting(consejoPractico, "consejo")}
        </div>
      )}

      {/* Versión en español sencillo para Maya / Náhuatl */}
      {!isUser && isIndigenous && resumenEs && (
        <div className="bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2.5 text-xs text-stone-700 leading-relaxed space-y-1">
          <p className="font-bold text-stone-900">
            Versión en español sencillo (referencia):
          </p>
          <p>{resumenEs}</p>
        </div>
      )}

      {/* Derivación */}
      {!isUser && derivacion && (
        <p className="text-xs text-stone-600 italic leading-relaxed">
          {derivacion}
        </p>
      )}

      {/* Fuentes con enlace y fecha */}
      {!isUser && fuentes && fuentes.length > 0 && (
        <div className="pt-2.5 mt-2 border-t border-stone-200/80">
          <p className="text-xs font-semibold text-stone-500 mb-1.5">
            Fuentes consultadas:
          </p>
          <ul className="space-y-1.5">
            {fuentes.map((src, i) => (
              <li key={`${src.url}-${i}`} className="text-xs">
                <a
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#226628] hover:text-[#184D1D] underline decoration-[#226628]/40 break-all font-medium"
                >
                  <ExternalLink className="w-3 h-3 shrink-0" />
                  <span>{src.titulo}</span>
                </a>
                {src.fecha_consulta && (
                  <span className="block text-[11px] text-stone-500 pl-4.5">
                    Consultado: {src.fecha_consulta}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Alerta con enlace directo al Directorio Oficial Off-line si hay error o puede_confirmar === false */}
      {!isUser && onOpenDirectorio && (isError || puedeConfirmar === false) && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 space-y-2.5 text-xs text-stone-900">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-stone-900">
                Sin conexión / No se pudo confirmar
              </p>
              <p className="text-stone-700 leading-relaxed">
                No te preocupes. Puedes consultar los enlaces, direcciones y teléfonos del Directorio Oficial Off-line.
              </p>
            </div>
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
    </div>
  );
};

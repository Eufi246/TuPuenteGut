import React, { useState } from "react";
import { ArrowRight, ExternalLink, Search } from "lucide-react";
import { TRAMITES_DATA } from "../data/tramites";
import { TramiteItem } from "../types";

interface TramitesDirectoryProps {
  onConsultTramite: (tramite: TramiteItem) => void;
}

type CategoryFilter = "todos" | "identidad" | "escuela" | "apoyos";

export const TramitesDirectory: React.FC<TramitesDirectoryProps> = ({
  onConsultTramite,
}) => {
  const [filter, setFilter] = useState<CategoryFilter>("todos");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredTramites = TRAMITES_DATA.filter((item) => {
    const matchesCategory = filter === "todos" || item.category === filter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q) ||
      item.requirements.some((r) => r.toLowerCase().includes(q));
    return matchesCategory && matchesSearch;
  });

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-stone-200 pb-6">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold text-[#9A7148]">
            Directorio de orientación · México
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-stone-900 text-balance">
            Trámites frecuentes y requisitos esenciales
          </h2>
          <p className="text-stone-600 text-[15px] leading-relaxed">
            Consulta los documentos básicos antes de viajar a una cabecera municipal o plantel escolar. Si necesitas ayuda personalizada para tu estado, abre cualquier guía directo en el asistente.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar trámite o documento..."
              aria-label="Buscar trámite o documento"
              className="w-full sm:w-64 pl-10 pr-4 py-2.5 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C8195B]/30 focus:border-[#C8195B]"
            />
          </div>
        </div>
      </div>

      {/* Interactive segmented filter */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-stone-200/70 rounded-xl w-fit">
        {(
          [
            { id: "todos", label: "Todos" },
            { id: "identidad", label: "Identidad" },
            { id: "escuela", label: "Escuela y Pagos" },
            { id: "apoyos", label: "Becas y Apoyos" },
          ] as Array<{ id: CategoryFilter; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === tab.id
                ? "bg-white text-stone-900 shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filteredTramites.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center space-y-3">
          <p className="text-stone-800 font-semibold">
            No encontramos trámites que coincidan con "{searchQuery}".
          </p>
          <p className="text-sm text-stone-500">
            Prueba borrando el filtro o pregúntale directamente al asistente en el prototipo.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter("todos");
              setSearchQuery("");
            }}
            className="px-4 py-2 text-xs font-semibold bg-stone-900 text-white rounded-lg hover:bg-stone-800 transition-colors cursor-pointer"
          >
            Ver todos los trámites
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTramites.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-stone-200 rounded-2xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 text-xs text-stone-500">
                  <span className="font-semibold text-[#9A7148]">
                    {item.categoryLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{item.costEstimate}</span>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-stone-900 leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-sm text-stone-600 mt-1.5 leading-relaxed">
                    {item.summary}
                  </p>
                </div>

                <div className="pt-2 border-t border-stone-100">
                  <p className="text-xs font-semibold text-stone-800 mb-2">
                    Documentos habituales:
                  </p>
                  <ul className="space-y-1.5">
                    {item.requirements.map((req, idx) => (
                      <li
                        key={idx}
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
                </div>

                <div className="bg-[#FAF8F5] rounded-xl p-3.5 text-xs text-stone-700 leading-relaxed">
                  <span className="font-semibold text-stone-900">
                    Consejo práctico:{" "}
                  </span>
                  {item.practicalTip}
                </div>
              </div>

              <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-3">
                <a
                  href={item.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900 underline decoration-stone-300 truncate"
                >
                  <span>{item.officialPortal}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>

                <button
                  type="button"
                  onClick={() => onConsultTramite(item)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#C8195B] hover:bg-[#A6124A] text-white rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Consultar</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

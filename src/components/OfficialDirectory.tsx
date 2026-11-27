import React, { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Check,
  Copy,
  ExternalLink,
  GraduationCap,
  HandCoins,
  HardDrive,
  IdCard,
  MapPin,
  Phone,
  Search,
  WifiOff,
} from "lucide-react";
import rawDirectoryData from "../assets/directorio_oficial.json";
import {
  DirectorioCategoryId,
  DirectorioOficialData,
  DirectorioPortalEntry,
} from "../types";

const OFFLINE_STORAGE_KEY = "tupuente_directorio_oficial_v1";

function loadLocalDirectory(): DirectorioOficialData {
  const bundled = rawDirectoryData as DirectorioOficialData;
  try {
    localStorage.setItem(OFFLINE_STORAGE_KEY, JSON.stringify(bundled));
    const cached = localStorage.getItem(OFFLINE_STORAGE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached) as DirectorioOficialData;
      if (parsed && Array.isArray(parsed.fichas) && Array.isArray(parsed.categorias)) {
        return parsed;
      }
    }
  } catch {
    // Si localStorage está bloqueado, usar directamente el JSON incluido en el paquete
  }
  return bundled;
}

function getCategoryIcon(id: DirectorioCategoryId, isActive: boolean) {
  const iconClass = isActive ? "w-5 h-5 text-white" : "w-5 h-5";
  switch (id) {
    case "educacion":
      return (
        <GraduationCap
          className={`${iconClass} ${isActive ? "" : "text-[#226628]"}`}
        />
      );
    case "becas":
      return (
        <HandCoins
          className={`${iconClass} ${isActive ? "" : "text-[#C8195B]"}`}
        />
      );
    case "identidad":
      return (
        <IdCard
          className={`${iconClass} ${isActive ? "" : "text-[#9A7148]"}`}
        />
      );
    case "atencion":
      return (
        <Building2
          className={`${iconClass} ${isActive ? "" : "text-stone-800"}`}
        />
      );
  }
}

function getCategoryActiveStyles(id: DirectorioCategoryId): string {
  switch (id) {
    case "educacion":
      return "bg-[#226628] text-white border-[#226628]";
    case "becas":
      return "bg-[#C8195B] text-white border-[#C8195B]";
    case "identidad":
      return "bg-[#9A7148] text-white border-[#9A7148]";
    case "atencion":
      return "bg-stone-900 text-white border-stone-900";
  }
}

function formatTelHref(phone: string): string {
  return `tel:${phone.replace(/\s+/g, "")}`;
}

export const OfficialDirectory: React.FC = () => {
  const directoryData = useMemo(() => loadLocalDirectory(), []);
  const [selectedCategory, setSelectedCategory] = useState<
    DirectorioCategoryId | "todas"
  >("todas");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return directoryData.fichas.filter((entry) => {
      const matchesCat =
        selectedCategory === "todas" || entry.categoria === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        entry.titulo.toLowerCase().includes(q) ||
        entry.descripcion.toLowerCase().includes(q) ||
        entry.accionSinInternet.toLowerCase().includes(q) ||
        entry.moduloPresencial.toLowerCase().includes(q) ||
        (entry.telefono || "").toLowerCase().includes(q) ||
        entry.sitios.some((s) => s.etiqueta.toLowerCase().includes(q))
      );
    });
  }, [directoryData.fichas, selectedCategory, searchQuery]);

  const entriesWithPhones = useMemo(
    () => directoryData.fichas.filter((entry) => Boolean(entry.telefono)),
    [directoryData.fichas]
  );

  function handleCopyEntry(entry: DirectorioPortalEntry) {
    const urls = entry.sitios.map((s) => s.url).join(" / ");
    const lines = [
      entry.titulo,
      `Sitio oficial: ${urls}`,
      entry.telefono ? `Teléfono: ${entry.telefono}` : null,
      `Sin internet: ${entry.accionSinInternet}`,
    ]
      .filter(Boolean)
      .join("\n");

    navigator.clipboard.writeText(lines);
    setCopiedId(entry.id);
    window.setTimeout(() => setCopiedId(null), 1800);
  }

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Encabezado */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-stone-200 pb-6">
        <div className="max-w-2xl space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-600">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#226628]">
              <HardDrive className="w-3.5 h-3.5" />
              <span>Guardado en tu dispositivo</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>Funciona al 100% sin señal</span>
            {!isOnline && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#C8195B]">
                  <WifiOff className="w-3.5 h-3.5" />
                  <span>Modo sin internet activo</span>
                </span>
              </>
            )}
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-stone-900 text-balance">
            {directoryData.titulo}
          </h1>
          <p className="text-stone-600 text-[15px] leading-relaxed">
            {directoryData.subtitulo}
          </p>
        </div>

        <div className="w-full lg:w-72 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar portal, teléfono o módulo..."
              aria-label="Buscar en el Directorio Oficial Off-line"
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C8195B]/30 focus:border-[#C8195B]"
            />
          </div>
        </div>
      </div>

      {/* Categorías con botones grandes, íconos legibles y alto contraste */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-stone-900">
            Categorías del directorio
          </h2>
          {selectedCategory !== "todas" && (
            <button
              type="button"
              onClick={() => setSelectedCategory("todas")}
              className="text-xs font-semibold text-[#C8195B] hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Ver todas las categorías ({directoryData.fichas.length})
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {directoryData.categorias.map((cat) => {
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  setSelectedCategory((prev) =>
                    prev === cat.id ? "todas" : cat.id
                  )
                }
                aria-pressed={isActive}
                className={`min-h-[76px] p-4 rounded-2xl border-2 text-left transition-colors flex items-start gap-3.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900 ${
                  isActive
                    ? getCategoryActiveStyles(cat.id)
                    : "bg-white text-stone-900 border-stone-200 hover:border-stone-400"
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    isActive ? "bg-white/20" : "bg-[#FAF8F5] border border-stone-200"
                  }`}
                >
                  {getCategoryIcon(cat.id, isActive)}
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-sm leading-snug">
                    {cat.titulo}
                  </div>
                  <div
                    className={`text-xs mt-1 leading-snug ${
                      isActive ? "text-white/90" : "text-stone-600"
                    }`}
                  >
                    {cat.descripcion}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Panel de atención presencial y teléfonos cuando se filtra "atencion" */}
      {selectedCategory === "atencion" && (
        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-stone-900">
              Teléfonos gratuitos y módulos de atención presencial
            </h2>
            <p className="text-sm text-stone-600">
              Si no tienes señal de internet, puedes llamar directamente o acudir al módulo correspondiente a tu trámite.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#FAF8F5] border border-stone-200 rounded-xl p-4 space-y-3">
              <p className="text-xs font-bold text-stone-900">
                Teléfonos de atención oficial
              </p>
              <ul className="space-y-2.5">
                {entriesWithPhones.map((entry) => (
                  <li
                    key={`phone-${entry.id}`}
                    className="flex items-center justify-between gap-3 text-xs border-b border-stone-200/70 last:border-b-0 pb-2 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-stone-900 truncate">
                        {entry.titulo}
                      </p>
                      <p className="text-stone-600">{entry.telefonoNota}</p>
                    </div>
                    <a
                      href={formatTelHref(entry.telefono!)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#226628] hover:bg-[#184D1D] text-white font-semibold rounded-lg tabular-nums whitespace-nowrap shrink-0"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{entry.telefono}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#FAF8F5] border border-stone-200 rounded-xl p-4 space-y-3">
              <p className="text-xs font-bold text-stone-900">
                Módulos presenciales por trámite
              </p>
              <ul className="space-y-2.5">
                {directoryData.fichas.map((entry) => (
                  <li
                    key={`mod-${entry.id}`}
                    className="text-xs border-b border-stone-200/70 last:border-b-0 pb-2 last:pb-0 space-y-0.5"
                  >
                    <p className="font-semibold text-stone-900">
                      {entry.moduloPresencial}
                    </p>
                    <p className="text-stone-600">{entry.titulo}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Fichas de Sitios Oficiales en México */}
      {filteredEntries.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center space-y-3">
          <p className="font-semibold text-stone-900">
            No se encontraron resultados para "{searchQuery}".
          </p>
          <p className="text-sm text-stone-600">
            Limpia la búsqueda o selecciona otra categoría para ver los portales oficiales disponibles sin internet.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("todas");
              setSearchQuery("");
            }}
            className="px-4 py-2 text-xs font-semibold bg-stone-900 text-white rounded-xl hover:bg-stone-800 transition-colors cursor-pointer"
          >
            Mostrar todo el directorio
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredEntries.map((entry) => (
            <article
              key={entry.id}
              className="bg-white border border-stone-200 rounded-2xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 text-xs text-stone-600">
                  <span className="font-semibold text-[#9A7148]">
                    {entry.categoriaLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyEntry(entry)}
                    className="inline-flex items-center gap-1 font-medium text-stone-600 hover:text-stone-900 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {copiedId === entry.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#226628]" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar ficha</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-stone-900 leading-snug">
                    {entry.titulo}
                  </h3>
                  <p className="text-sm text-stone-700 leading-relaxed">
                    {entry.descripcion}
                  </p>
                </div>

                {/* Sitio oficial y teléfono */}
                <div className="pt-3 border-t border-stone-100 space-y-2.5 text-sm">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <span className="text-xs font-bold text-stone-800">
                      Sitio oficial:
                    </span>
                    {entry.sitios.map((site) => (
                      <a
                        key={site.url}
                        href={site.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C8195B] hover:text-[#A6124A] underline decoration-[#C8195B]/40"
                      >
                        <span>{site.etiqueta}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    ))}
                  </div>

                  {entry.telefono && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <span className="text-xs font-bold text-stone-800">
                        {entry.telefonoNota || "Teléfono de atención"}:
                      </span>
                      <a
                        href={formatTelHref(entry.telefono)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#226628] hover:text-[#184D1D] underline decoration-[#226628]/40 tabular-nums"
                      >
                        <Phone className="w-3.5 h-3.5 shrink-0" />
                        <span>{entry.telefono}</span>
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Acción presencial sin internet */}
              <div className="bg-[#FAF8F5] border border-stone-200 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-stone-900">
                  <MapPin className="w-4 h-4 text-[#226628] shrink-0" />
                  <span>¿Qué hacer sin internet?</span>
                </div>
                <p className="text-xs text-stone-700 leading-relaxed">
                  {entry.accionSinInternet}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

import { useState } from "react";
import { AssistantWorkspace } from "./components/AssistantWorkspace";
import { OfficialDirectory } from "./components/OfficialDirectory";
import { ProjectDocumentation } from "./components/ProjectDocumentation";
import { TramitesDirectory } from "./components/TramitesDirectory";
import { AppView, TramiteItem } from "./types";

export default function App() {
  const [activeView, setActiveView] = useState<AppView>("prototipo");
  const [pendingTramite, setPendingTramite] = useState<TramiteItem | null>(null);
  const [resetSignal, setResetSignal] = useState(0);

  function handleConsultTramite(tramite: TramiteItem) {
    setPendingTramite(tramite);
    setActiveView("prototipo");
  }

  function handlePrimaryAction() {
    if (activeView === "documentacion") {
      window.print();
    } else {
      setActiveView("prototipo");
      setResetSignal((n) => n + 1);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-stone-900">
      <div className="woven-border no-print" aria-hidden="true" />

      {/* Top Bar Contract: 3 zonas separadas por gap-8 */}
      <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zona 1: Wordmark de una sola línea */}
          <button
            type="button"
            onClick={() => setActiveView("prototipo")}
            className="text-lg font-extrabold tracking-tight text-stone-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="text-[#C8195B]">Tu</span>{" "}
            <span className="text-[#226628]">Puente</span>
          </button>

          {/* Zona 2: Enlaces de navegación en una sola línea */}
          <nav
            aria-label="Navegación principal"
            className="flex items-center gap-5 sm:gap-7 text-sm font-medium overflow-x-auto"
          >
            <button
              type="button"
              onClick={() => setActiveView("prototipo")}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                activeView === "prototipo"
                  ? "text-stone-900 border-[#C8195B] font-semibold"
                  : "text-stone-600 border-transparent hover:text-stone-900"
              }`}
            >
              Prototipo en vivo
            </button>
            <button
              type="button"
              onClick={() => setActiveView("tramites")}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                activeView === "tramites"
                  ? "text-stone-900 border-[#C8195B] font-semibold"
                  : "text-stone-600 border-transparent hover:text-stone-900"
              }`}
            >
              Trámites y guías
            </button>
            <button
              type="button"
              onClick={() => setActiveView("directorio")}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                activeView === "directorio"
                  ? "text-stone-900 border-[#C8195B] font-semibold"
                  : "text-stone-600 border-transparent hover:text-stone-900"
              }`}
            >
              Directorio Oficial
            </button>
            <button
              type="button"
              onClick={() => setActiveView("documentacion")}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                activeView === "documentacion"
                  ? "text-stone-900 border-[#C8195B] font-semibold"
                  : "text-stone-600 border-transparent hover:text-stone-900"
              }`}
            >
              Documentación
            </button>
          </nav>

          {/* Zona 3: Una acción primaria */}
          <div className="hidden sm:flex items-center shrink-0">
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="px-4 py-2 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {activeView === "documentacion"
                ? "Imprimir ficha"
                : "Nueva consulta"}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {activeView === "prototipo" && (
          <AssistantWorkspace
            pendingTramite={pendingTramite}
            onClearPendingTramite={() => setPendingTramite(null)}
            resetSignal={resetSignal}
            onOpenDirectorio={() => setActiveView("directorio")}
          />
        )}

        {activeView === "tramites" && (
          <TramitesDirectory onConsultTramite={handleConsultTramite} />
        )}

        {activeView === "directorio" && <OfficialDirectory />}

        {activeView === "documentacion" && <ProjectDocumentation />}
      </main>

      <footer className="no-print border-t border-stone-200 bg-white py-5 mt-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500">
          <span>
            Tu Puente · Orientación educativa para jóvenes de comunidades indígenas
          </span>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => setActiveView("tramites")}
              className="hover:text-stone-800 cursor-pointer"
            >
              Guía de trámites
            </button>
            <button
              type="button"
              onClick={() => setActiveView("directorio")}
              className="hover:text-stone-800 cursor-pointer"
            >
              Directorio Oficial
            </button>
            <button
              type="button"
              onClick={() => setActiveView("documentacion")}
              className="hover:text-stone-800 cursor-pointer"
            >
              Documentación técnica
            </button>
            <a
              href="https://github.com/Eufi246/TuPuenteGut"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-stone-700 hover:text-[#C8195B] underline decoration-stone-300"
            >
              GitHub (TuPuenteGut)
            </a>
            <a
              href={`${import.meta.env.BASE_URL}assets/aistudio/Bitacora_de_Uso_Responsable_de_IA_-_Tu_Puente__1__d5832421.pdf`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-stone-700 hover:text-[#226628] underline decoration-stone-300"
            >
              Bitácora de IA (PDF)
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

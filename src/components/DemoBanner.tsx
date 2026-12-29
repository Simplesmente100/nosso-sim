import { RotateCcw, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { isDemoMode } from "../services";
import { DEMO_WEDDING_SLUG } from "../services/demoConstants";

export function DemoBanner() {
  if (!isDemoMode) return null;

  async function handleReset() {
    if (window.confirm("Restaurar todos os dados de demonstração para o estado inicial?")) {
      const { resetDemoData } = await import("../services/localDataService");
      resetDemoData();
      window.location.reload();
    }
  }

  return (
    <div
      role="status"
      className="bg-amber-50 border-b border-amber-200/80 text-amber-950 text-xs sm:text-sm px-4 py-2"
    >
      <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
          <span>
            <strong>Modo demonstração:</strong> dados salvos localmente neste navegador (Supabase ainda não conectado).
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to={`/casal/${DEMO_WEDDING_SLUG}`}
            className="underline underline-offset-2 font-medium text-amber-900 hover:text-amber-700"
          >
            Ver site exemplo (Ana &amp; Bruno)
          </Link>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 text-amber-800 hover:text-amber-950 font-medium cursor-pointer"
            title="Restaurar dados de demonstração"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Restaurar
          </button>
        </div>
      </div>
    </div>
  );
}

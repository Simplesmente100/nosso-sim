import { useEffect, useState } from "react";
import { isDemoMode } from "../services";
import { dataService } from "../services";

/** Mostra um aviso claro quando o banco (Supabase) está indisponível ou pausado. */
export function BackendStatusNotice() {
  const [down, setDown] = useState(false);

  useEffect(() => {
    if (isDemoMode) return;
    let cancelled = false;
    const check = () => {
      dataService
        .checkBackendHealth()
        .then((ok) => {
          if (!cancelled) setDown(!ok);
        })
        .catch(() => {
          if (!cancelled) setDown(true);
        });
    };
    check();
    const timer = window.setInterval(check, 5 * 60 * 1000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  if (!down) return null;
  return (
    <div role="alert" className="bg-red-700 text-white text-xs sm:text-sm text-center px-4 py-2">
      Não conseguimos falar com o servidor do Nosso Sim agora. O serviço pode estar temporariamente indisponível;
      tente novamente em alguns minutos.
    </div>
  );
}

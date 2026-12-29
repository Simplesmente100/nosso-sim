import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const KEY = "nosso_sim_aviso_armazenamento_v1";

/** Aviso sobre armazenamento local essencial (sessão e preferências). Não usamos cookies de publicidade. */
export function StorageNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      setVisible(window.localStorage.getItem(KEY) !== "1");
    } catch {
      setVisible(false);
    }
  }, []);

  if (!visible) return null;

  function accept() {
    try {
      window.localStorage.setItem(KEY, "1");
    } catch {
      // ignore
    }
    setVisible(false);
  }

  return (
    <div
      role="region"
      aria-label="Aviso sobre armazenamento no navegador"
      className="fixed bottom-3 left-3 right-3 sm:left-auto sm:right-4 sm:max-w-md z-[60] rounded-2xl border border-stone-200 bg-white/95 shadow-lg p-4 text-xs text-stone-700 space-y-3"
    >
      <p>
        Usamos o armazenamento local do navegador apenas para manter seu login, lembrar preferências e fazer o site
        funcionar. Não usamos cookies de publicidade. Veja a{" "}
        <Link to="/privacidade" className="underline font-medium text-[#9A7843]">
          Política de Privacidade
        </Link>
        .
      </p>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={accept}
          className="px-4 py-1.5 rounded-full bg-[#B08D57] text-white font-medium cursor-pointer hover:bg-[#997845]"
        >
          Entendi
        </button>
      </div>
    </div>
  );
}

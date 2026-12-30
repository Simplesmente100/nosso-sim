import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const KEY = "nosso_sim_aviso_armazenamento_v1";

/**
 * Aviso sobre armazenamento local essencial (sessão e preferências). Não usamos cookies de publicidade.
 * M07: faixa compacta no fluxo da página (não fica fixa), então nunca cobre formulários nem botões.
 */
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
      data-testid="storage-notice"
      className="border-b border-stone-200 bg-stone-100 text-stone-700 text-xs"
    >
      <div className="max-w-6xl mx-auto px-4 py-2 flex items-center gap-3">
        <p className="flex-1 leading-snug">
          Usamos o armazenamento local do navegador só para manter seu login e lembrar preferências. Sem cookies de
          publicidade.{" "}
          <Link to="/privacidade" className="underline font-medium text-[#9A7843]">
            Privacidade
          </Link>
        </p>
        <button
          type="button"
          onClick={accept}
          className="shrink-0 px-3 py-1 rounded-full bg-[#B08D57] text-white font-medium cursor-pointer hover:bg-[#997845]"
        >
          Entendi
        </button>
      </div>
    </div>
  );
}

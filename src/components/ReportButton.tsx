import { Flag, X } from "lucide-react";
import { useState } from "react";
import { dataService } from "../services";
import {
  REPORT_CONTACT_MAX,
  REPORT_DETAILS_MAX,
  REPORT_REASONS,
  isHoneypotFilled,
  validateReport,
  type ReportReason,
  type ReportType
} from "../utils/fase5";
import { HoneypotField } from "./HoneypotField";

interface ReportButtonProps {
  tipo: ReportType;
  alvoId: string;
  casamentoId?: string | null;
  label?: string;
  className?: string;
}

export function ReportButton({ tipo, alvoId, casamentoId, label = "Denunciar", className }: ReportButtonProps) {
  const [open, setOpen] = useState(false);
  const [motivo, setMotivo] = useState<ReportReason>("spam");
  const [detalhes, setDetalhes] = useState("");
  const [contato, setContato] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (isHoneypotFilled(website)) {
      setStatus("sent");
      return;
    }
    const input = { tipo, alvo_id: alvoId, motivo, detalhes, contato, casamento_id: casamentoId ?? null };
    const problem = validateReport(input);
    if (problem) {
      setError(problem);
      return;
    }
    setStatus("sending");
    try {
      await dataService.submitReport(input);
      setStatus("sent");
    } catch (err) {
      setStatus("idle");
      setError(err instanceof Error ? err.message : "Não foi possível enviar a denúncia.");
    }
  }

  function close() {
    setOpen(false);
    setStatus("idle");
    setError("");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={className ?? "inline-flex items-center gap-1 text-xs text-stone-500 hover:text-stone-800 underline cursor-pointer"}
      >
        <Flag className="w-3 h-3" />
        {label}
      </button>
      {open && (
        <div className="fixed inset-0 z-[70] bg-black/50 flex items-center justify-center p-4" onClick={close}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Denunciar conteúdo"
            className="w-full max-w-md bg-white text-stone-900 rounded-3xl p-6 space-y-4 shadow-xl text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif-display text-xl font-semibold">Denunciar conteúdo</h2>
              <button type="button" onClick={close} aria-label="Fechar" className="p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            {status === "sent" ? (
              <div className="space-y-4">
                <p className="text-sm text-stone-700">
                  Obrigado. Sua denúncia foi registrada e será analisada pela moderação da plataforma.
                </p>
                <button type="button" onClick={close} className="px-5 py-2 rounded-full bg-[#B08D57] text-white text-sm cursor-pointer">
                  Fechar
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-3">
                <HoneypotField value={website} onChange={setWebsite} />
                <div>
                  <label htmlFor="denuncia-motivo" className="block text-xs font-medium text-stone-700 mb-1">Motivo</label>
                  <select
                    id="denuncia-motivo"
                    value={motivo}
                    onChange={(e) => setMotivo(e.target.value as ReportReason)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  >
                    {REPORT_REASONS.map((r) => (
                      <option key={r.id} value={r.id}>{r.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="denuncia-detalhes" className="block text-xs font-medium text-stone-700 mb-1">Detalhes (opcional)</label>
                  <textarea
                    id="denuncia-detalhes"
                    rows={3}
                    maxLength={REPORT_DETAILS_MAX}
                    value={detalhes}
                    onChange={(e) => setDetalhes(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="denuncia-contato" className="block text-xs font-medium text-stone-700 mb-1">Seu e-mail (opcional, para retorno)</label>
                  <input
                    id="denuncia-contato"
                    type="email"
                    maxLength={REPORT_CONTACT_MAX}
                    value={contato}
                    onChange={(e) => setContato(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <p className="text-[11px] text-stone-500">
                  A denúncia é enviada à moderação do Nosso Sim. Evite incluir dados pessoais desnecessários.
                </p>
                {error && <p className="text-xs text-red-600">{error}</p>}
                <button
                  type="submit"
                  disabled={status === "sending"}
                  className="w-full py-2.5 rounded-full bg-stone-900 text-white text-sm font-medium cursor-pointer disabled:opacity-60"
                >
                  {status === "sending" ? "Enviando..." : "Enviar denúncia"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}

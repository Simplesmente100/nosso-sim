import { MessageCircleHeart, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { dataService } from "../services";
import type { BetaFeedbackTipo } from "../types/wedding";
import { sanitizeRoute } from "../utils/errorSanitizer";

const TIPOS: { id: BetaFeedbackTipo; label: string }[] = [
  { id: "problema", label: "Encontrei um problema" },
  { id: "sugestao", label: "Tenho uma sugestão" },
  { id: "elogio", label: "Quero elogiar" },
  { id: "outro", label: "Outro" }
];

/** Botão flutuante de feedback do beta (Fase 6.7). */
export function BetaFeedbackWidget() {
  const [open, setOpen] = useState(false);
  const [tipo, setTipo] = useState<BetaFeedbackTipo>("problema");
  const [nota, setNota] = useState<number | null>(null);
  const [mensagem, setMensagem] = useState("");
  const [contato, setContato] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const ids = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    dialogRef.current?.querySelector<HTMLElement>("select, textarea, input")?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (website) return; // honeypot
    if (mensagem.trim().length < 3) {
      setError("Conte um pouco mais (mínimo de 3 caracteres).");
      return;
    }
    setStatus("sending");
    try {
      await dataService.submitBetaFeedback({
        tipo,
        nota,
        mensagem: mensagem.trim(),
        contato: contato.trim(),
        pagina: sanitizeRoute(window.location.hash, window.location.pathname)
      });
      setStatus("sent");
      setMensagem("");
      setContato("");
      setNota(null);
    } catch (err) {
      setStatus("idle");
      setError(err instanceof Error ? err.message : "Não foi possível enviar. Tente novamente.");
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setStatus("idle");
        }}
        aria-expanded={open}
        aria-controls={`${ids}-dialog`}
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-1.5 rounded-full bg-stone-900 text-white px-3.5 py-2 text-xs font-medium shadow-lg hover:bg-stone-800"
        data-testid="beta-feedback-button"
      >
        <MessageCircleHeart className="w-4 h-4" aria-hidden="true" />
        Feedback <span className="rounded bg-amber-300 text-stone-900 px-1 text-[10px] font-bold uppercase">Beta</span>
      </button>

      {open && (
        <div
          ref={dialogRef}
          id={`${ids}-dialog`}
          role="dialog"
          aria-modal="false"
          aria-labelledby={`${ids}-title`}
          className="fixed bottom-16 right-4 z-40 w-[calc(100vw-2rem)] max-w-sm rounded-2xl bg-white border border-stone-200 shadow-2xl p-5 space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <h2 id={`${ids}-title`} className="font-semibold text-stone-900 text-base">Feedback do beta</h2>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
              aria-label="Fechar feedback"
              className="p-1 rounded-lg text-stone-600 hover:bg-stone-100"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {status === "sent" ? (
            <div role="status" className="space-y-3">
              <p className="text-sm text-emerald-800">Obrigado! Seu feedback foi enviado para a equipe do Nosso Sim.</p>
              <button type="button" onClick={() => setStatus("idle")} className="text-sm underline text-stone-700">
                Enviar outro feedback
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-3">
              <div>
                <label htmlFor={`${ids}-tipo`} className="block text-xs font-medium text-stone-700 mb-1">Tipo</label>
                <select id={`${ids}-tipo`} value={tipo} onChange={(e) => setTipo(e.target.value as BetaFeedbackTipo)} className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm">
                  {TIPOS.map((t) => (
                    <option key={t.id} value={t.id}>{t.label}</option>
                  ))}
                </select>
              </div>
              <fieldset>
                <legend className="text-xs font-medium text-stone-700 mb-1">Nota para o site (opcional)</legend>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <label key={n} className={`cursor-pointer px-2.5 py-1 rounded-lg border text-sm ${nota === n ? "bg-stone-900 text-white border-stone-900" : "border-stone-300 text-stone-700"}`}>
                      <input type="radio" name={`${ids}-nota`} value={n} checked={nota === n} onChange={() => setNota(n)} className="sr-only" />
                      {n}<span className="sr-only"> de 5</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div>
                <label htmlFor={`${ids}-msg`} className="block text-xs font-medium text-stone-700 mb-1">Sua mensagem *</label>
                <textarea id={`${ids}-msg`} rows={3} required maxLength={2000} value={mensagem} onChange={(e) => setMensagem(e.target.value)} className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" placeholder="O que aconteceu ou o que podemos melhorar?" />
              </div>
              <div>
                <label htmlFor={`${ids}-contato`} className="block text-xs font-medium text-stone-700 mb-1">E-mail ou WhatsApp (opcional, para retorno)</label>
                <input id={`${ids}-contato`} type="text" maxLength={200} value={contato} onChange={(e) => setContato(e.target.value)} className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              </div>
              <div aria-hidden="true" className="absolute -left-[9999px] h-0 overflow-hidden">
                <label htmlFor={`${ids}-website`}>Não preencha</label>
                <input id={`${ids}-website`} tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
              </div>
              {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
              <button type="submit" disabled={status === "sending"} className="w-full py-2.5 rounded-full bg-[#B08D57] text-white text-sm font-medium disabled:opacity-60">
                {status === "sending" ? "Enviando..." : "Enviar feedback"}
              </button>
              <p className="text-[11px] text-stone-500">Não inclua senhas. O contato é usado só para responder sobre este feedback.</p>
            </form>
          )}
        </div>
      )}
    </>
  );
}

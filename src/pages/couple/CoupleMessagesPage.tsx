import { ReportButton } from "../../components/ReportButton";
import { CheckCircle2, Heart, MessageSquareHeart } from "lucide-react";
import { GuestDataNotice } from "../../components/GuestDataNotice";
import { useState } from "react";
import { dataService } from "../../services";
import { useCouple } from "./CoupleLayout";
import { SampleSiteNotice } from "../../components/SampleSiteNotice";
import { isReadOnlySample } from "../../utils/sampleSite";

export function CoupleMessagesPage() {
  const { wedding, bundle, sitePassword } = useCouple();
  const messages = bundle.recados;
  const [nome, setNome] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sentNotice, setSentNotice] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (honeypot) return;
    if (!nome.trim() || !mensagem.trim()) {
      setError("Preencha seu nome e sua mensagem.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await dataService.submitMessage(wedding.id, { nome, mensagem }, sitePassword);
      setNome("");
      setMensagem("");
      setSentNotice(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível enviar seu recado.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 space-y-12">
      <div className="text-center space-y-2">
        <p
          className="text-xs uppercase tracking-[0.24em] font-semibold"
          style={{ color: wedding.cores.primaria }}
        >
          Mural de Carinho
        </p>
        <h1 className="wedding-heading text-4xl sm:text-5xl font-semibold">Recados para o Casal</h1>
        <p className="text-sm opacity-75">
          Deixe uma mensagem especial para {wedding.nome_1} &amp; {wedding.nome_2}.
        </p>
      </div>

      {isReadOnlySample(wedding) ? (
        <SampleSiteNotice action="O mural de recados aparece aqui no site de um casal." />
      ) : (
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl bg-white text-stone-900 border border-stone-200 p-6 sm:p-8 shadow-xs space-y-4"
      >
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          className="hidden"
          aria-hidden="true"
        />

        <div>
          <label htmlFor="msg-nome" className="block text-xs font-medium text-stone-700 mb-1">
            Seu nome *
          </label>
          <input
            id="msg-nome"
            type="text"
            required
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Ex.: Tia Helena"
            className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label htmlFor="msg-texto" className="block text-xs font-medium text-stone-700 mb-1">
            Sua mensagem *
          </label>
          <textarea
            id="msg-texto"
            rows={3}
            required
            value={mensagem}
            onChange={(e) => setMensagem(e.target.value)}
            placeholder="Escreva seus votos para o casal..."
            className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
          />
        </div>

        {error && <p className="text-xs text-red-600">{error}</p>}

        {sentNotice && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Recado enviado! Ele aparecerá no mural assim que os noivos aprovarem.
          </div>
        )}

        <GuestDataNotice finalidade="Seu nome e recado serão enviados aos noivos e, se aprovados, aparecerão no mural" />

        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-2.5 rounded-full text-white text-sm font-semibold hover:opacity-95 transition disabled:opacity-60"
          style={{ backgroundColor: wedding.cores.primaria }}
        >
          {submitting ? "Enviando..." : "Enviar recado"}
        </button>
      </form>
      )}

      {messages.length === 0 ? (
        <div className="rounded-3xl bg-white/95 text-stone-700 border border-stone-200 p-10 text-center space-y-2">
          <MessageSquareHeart className="w-8 h-8 mx-auto opacity-40" />
          <p className="text-sm opacity-70">Seja o primeiro a deixar um recado para o casal!</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-5">
          {messages.map((m) => (
            <article
              key={m.id}
              className="rounded-3xl bg-white/95 text-stone-900 border border-stone-200/80 p-6 space-y-3 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-sm">{m.nome}</p>
                <Heart className="w-4 h-4" style={{ color: wedding.cores.primaria }} />
              </div>
              <p className="text-sm text-stone-600 leading-relaxed whitespace-pre-line">{m.mensagem}</p>
              <div className="text-right">
                <ReportButton tipo="recado" alvoId={m.id} casamentoId={m.casamento_id} label="Denunciar recado" />
              </div>
              {m.resposta && (
                <div className="rounded-2xl bg-stone-50 border border-stone-100 p-3 text-xs text-stone-700">
                  <span className="font-semibold" style={{ color: wedding.cores.primaria }}>
                    Resposta dos noivos:
                  </span>{" "}
                  {m.resposta}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

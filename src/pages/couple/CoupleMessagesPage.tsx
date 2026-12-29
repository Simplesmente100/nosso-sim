import { CheckCircle2, Heart, MessageSquareHeart } from "lucide-react";
import { useEffect, useState } from "react";
import { dataService } from "../../services";
import type { GuestMessage } from "../../types/wedding";
import { useCouple } from "./CoupleLayout";

export function CoupleMessagesPage() {
  const { wedding } = useCouple();
  const [messages, setMessages] = useState<GuestMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [nome, setNome] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sentNotice, setSentNotice] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    dataService
      .getApprovedMessages(wedding.id)
      .then(setMessages)
      .finally(() => setLoading(false));
  }, [wedding.id]);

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
      await dataService.submitMessage(wedding.id, { nome, mensagem });
      setNome("");
      setMensagem("");
      setSentNotice(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao enviar recado.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 space-y-10">
      <div className="text-center space-y-2">
        <p
          className="text-xs uppercase tracking-[0.24em] font-semibold"
          style={{ color: wedding.cores.primaria }}
        >
          Carinho dos convidados
        </p>
        <h1 className="wedding-heading text-4xl sm:text-5xl font-semibold">Mural de Recados</h1>
        <p className="text-sm sm:text-base opacity-80">
          Deixe uma mensagem especial para {wedding.nome_1} &amp; {wedding.nome_2}.
        </p>
      </div>

      {/* Form */}
      <div className="rounded-3xl bg-white/95 border border-stone-200/80 p-6 sm:p-8 shadow-xs">
        {sentNotice ? (
          <div className="text-center py-4 space-y-3">
            <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-600" />
            <p className="font-semibold text-stone-900">Recado enviado com sucesso!</p>
            <p className="text-sm opacity-75">
              Sua mensagem foi enviada para os noivos e aparecerá no mural assim que for aprovada.
            </p>
            <button
              type="button"
              onClick={() => setSentNotice(false)}
              className="text-xs font-medium underline cursor-pointer"
              style={{ color: wedding.cores.primaria }}
            >
              Escrever outro recado
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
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
              <label className="block text-sm font-medium mb-1">Seu nome *</label>
              <input
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Amigos da faculdade"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm bg-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Sua mensagem *</label>
              <textarea
                rows={3}
                required
                value={mensagem}
                onChange={(e) => setMensagem(e.target.value)}
                placeholder="Escreva votos de felicidade para o casal..."
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm bg-white"
              />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs opacity-65">
                Os recados passam pela moderação dos noivos antes de aparecer no mural.
              </span>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-full text-white text-sm font-medium shadow-xs cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: wedding.cores.primaria }}
              >
                {submitting ? "Enviando..." : "Enviar recado"}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Approved Messages */}
      {loading ? (
        <p className="text-center text-sm opacity-60">Carregando recados...</p>
      ) : messages.length === 0 ? (
        <div className="rounded-3xl bg-white/90 border border-stone-200 p-10 text-center space-y-2">
          <MessageSquareHeart className="w-8 h-8 mx-auto opacity-40" />
          <p className="text-sm opacity-75">Ainda não há recados publicados. Seja o primeiro!</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className="rounded-3xl bg-white/95 border border-stone-200/80 p-6 shadow-xs flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <p className="text-sm sm:text-base leading-relaxed opacity-90 whitespace-pre-line">
                  “{msg.mensagem}”
                </p>
                {msg.resposta && (
                  <div className="rounded-2xl bg-stone-50 border border-stone-200/80 p-3.5 text-xs space-y-1">
                    <p
                      className="font-semibold flex items-center gap-1"
                      style={{ color: wedding.cores.primaria }}
                    >
                      <Heart className="w-3 h-3 fill-current" />
                      Resposta de {wedding.nome_1} &amp; {wedding.nome_2}:
                    </p>
                    <p className="opacity-85">{msg.resposta}</p>
                  </div>
                )}
              </div>
              <p className="text-xs font-semibold opacity-70">— {msg.nome}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { WhatsAppShareButton } from "../../components/WhatsAppShareButton";
import { dataService } from "../../services";
import { getPublicCoupleUrl } from "../../utils/format";
import { useCouple } from "./CoupleLayout";

export function CoupleRsvpPage() {
  const { wedding } = useCouple();
  const [nome, setNome] = useState("");
  const [vaiComparecer, setVaiComparecer] = useState(true);
  const [adultos, setAdultos] = useState(1);
  const [criancas, setCriancas] = useState(0);
  const [contato, setContato] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (honeypot) return; // Proteção simples contra spam
    if (!nome.trim()) {
      setError("Informe seu nome completo.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await dataService.submitRsvp(wedding.id, {
        nome,
        vai_comparecer: vaiComparecer,
        adultos: vaiComparecer ? adultos : 0,
        criancas: vaiComparecer ? criancas : 0,
        contato,
        observacoes
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao enviar confirmação.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-14 space-y-8">
      <div className="text-center space-y-2">
        <p
          className="text-xs uppercase tracking-[0.24em] font-semibold"
          style={{ color: wedding.cores.primaria }}
        >
          RSVP Online
        </p>
        <h1 className="wedding-heading text-4xl sm:text-5xl font-semibold">Confirmar Presença</h1>
        <p className="text-sm sm:text-base opacity-80">
          Sua confirmação é muito importante para organizarmos cada detalhe com carinho.
        </p>
      </div>

      <div className="rounded-3xl bg-white/95 border border-stone-200/80 p-7 sm:p-9 shadow-xs">
        {submitted ? (
          <div className="text-center py-6 space-y-4">
            <CheckCircle2 className="w-14 h-14 mx-auto text-emerald-600" />
            <h2 className="wedding-heading text-2xl font-semibold">
              {vaiComparecer ? "Presença confirmada!" : "Resposta registrada"}
            </h2>
            <p className="text-sm opacity-80 leading-relaxed">
              Obrigado, <strong>{nome}</strong>!{" "}
              {vaiComparecer
                ? `Estamos muito felizes em saber que você vai celebrar com ${wedding.nome_1} & ${wedding.nome_2}.`
                : "Sentiremos sua falta, mas agradecemos muito por nos avisar."}
            </p>
            <div className="pt-2 flex flex-col sm:flex-row justify-center gap-3">
              <WhatsAppShareButton
                text={`Acabei de confirmar presença no casamento de ${wedding.nome_1} & ${wedding.nome_2}! Confira o site: ${getPublicCoupleUrl(wedding.slug)}`}
                label="Compartilhar no WhatsApp"
              />
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setNome("");
                  setContato("");
                  setObservacoes("");
                }}
                className="px-4 py-2 rounded-full border border-stone-300 text-sm text-stone-700 cursor-pointer"
              >
                Enviar outra confirmação
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Honeypot anti-spam */}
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
              <label className="block text-sm font-medium mb-1">Nome completo ou família *</label>
              <input
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Mariana Souza e Família"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm bg-white"
              />
            </div>

            <div>
              <span className="block text-sm font-medium mb-2">Você vai comparecer? *</span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setVaiComparecer(true)}
                  className={`py-2.5 rounded-xl border text-sm font-medium transition cursor-pointer ${
                    vaiComparecer
                      ? "text-white border-transparent"
                      : "bg-white border-stone-300 text-stone-700"
                  }`}
                  style={vaiComparecer ? { backgroundColor: wedding.cores.primaria } : undefined}
                >
                  Sim, estarei lá!
                </button>
                <button
                  type="button"
                  onClick={() => setVaiComparecer(false)}
                  className={`py-2.5 rounded-xl border text-sm font-medium transition cursor-pointer ${
                    !vaiComparecer
                      ? "bg-stone-800 text-white border-stone-800"
                      : "bg-white border-stone-300 text-stone-700"
                  }`}
                >
                  Não poderei ir
                </button>
              </div>
            </div>

            {vaiComparecer && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Adultos</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={adultos}
                    onChange={(e) => setAdultos(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Crianças</label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={criancas}
                    onChange={(e) => setCriancas(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm bg-white"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-1">WhatsApp ou e-mail</label>
              <input
                type="text"
                value={contato}
                onChange={(e) => setContato(e.target.value)}
                placeholder="(85) 99999-0000"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm bg-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Observações</label>
              <textarea
                rows={3}
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                placeholder="Restrições alimentares, cadeirinha para criança, recado..."
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm bg-white"
              />
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-full text-white font-medium text-sm shadow-sm cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: wedding.cores.primaria }}
            >
              {submitting ? "Enviando..." : "Enviar confirmação"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

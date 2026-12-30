import { CheckCircle2, Lock, Search, Users } from "lucide-react";
import { GuestDataNotice } from "../../components/GuestDataNotice";
import { useState } from "react";
import { WhatsAppShareButton } from "../../components/WhatsAppShareButton";
import { dataService } from "../../services";
import type { GuestLookupMatch } from "../../types/wedding";
import { getPublicCoupleUrl } from "../../utils/format";
import { useCouple } from "./CoupleLayout";
import { SampleSiteNotice } from "../../components/SampleSiteNotice";
import { isReadOnlySample } from "../../utils/sampleSite";

export function CoupleRsvpPage() {
  const { wedding, sitePassword } = useCouple();
  const customFields = wedding.rsvp_campos_personalizados ?? [];

  // Closed RSVP guest lookup
  const [searchTerm, setSearchTerm] = useState("");
  const [searching, setSearching] = useState(false);
  const [matches, setMatches] = useState<GuestLookupMatch[]>([]);
  const [searchedOnce, setSearchedOnce] = useState(false);
  const [selectedGuest, setSelectedGuest] = useState<GuestLookupMatch | null>(null);

  const [nome, setNome] = useState("");
  const [vaiComparecer, setVaiComparecer] = useState(true);
  const [adultos, setAdultos] = useState(1);
  const [criancas, setCriancas] = useState(0);
  const [contato, setContato] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [extraAnswers, setExtraAnswers] = useState<Record<string, string>>({});
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  async function handleGuestSearch(e: React.FormEvent) {
    e.preventDefault();
    if (searchTerm.trim().length < 3) {
      setError("Digite pelo menos 3 letras do seu nome ou código do convite.");
      return;
    }
    setError("");
    setSearching(true);
    try {
      const res = await dataService.lookupGuestForRsvp(wedding.id, searchTerm.trim(), sitePassword);
      setMatches(res);
      setSearchedOnce(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao buscar na lista de convidados.");
    } finally {
      setSearching(false);
    }
  }

  function handleSelectGuest(g: GuestLookupMatch) {
    setSelectedGuest(g);
    setNome(g.nome);
    setAdultos(Math.min(1, g.max_pessoas));
    setCriancas(0);
    setError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (honeypot) return;
    if (wedding.rsvp_fechado && !selectedGuest) {
      setError("Busque e selecione seu nome na lista de convidados.");
      return;
    }
    if (!nome.trim()) {
      setError("Informe seu nome completo.");
      return;
    }
    if (selectedGuest && vaiComparecer && adultos + criancas > selectedGuest.max_pessoas) {
      setError(`Este convite permite até ${selectedGuest.max_pessoas} pessoa(s).`);
      return;
    }
    for (const field of customFields) {
      if (field.obrigatorio && !(extraAnswers[field.id] ?? "").trim()) {
        setError(`Preencha o campo obrigatório: ${field.label}`);
        return;
      }
    }

    setError("");
    setSubmitting(true);
    try {
      await dataService.submitRsvp(
        wedding.id,
        {
          nome,
          vai_comparecer: vaiComparecer,
          adultos: vaiComparecer ? adultos : 0,
          criancas: vaiComparecer ? criancas : 0,
          contato,
          observacoes,
          convidado_id: selectedGuest?.id ?? null,
          respostas_extras: extraAnswers
        },
        sitePassword
      );
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível enviar sua confirmação.");
    } finally {
      setSubmitting(false);
    }
  }

  const shareText = `Acabei de confirmar presença no casamento de ${wedding.nome_1} & ${wedding.nome_2}! ${getPublicCoupleUrl(wedding.slug)}`;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14 space-y-8">
      <div className="text-center space-y-2">
        <p
          className="text-xs uppercase tracking-[0.24em] font-semibold"
          style={{ color: wedding.cores.primaria }}
        >
          RSVP
        </p>
        <h1 className="wedding-heading text-4xl sm:text-5xl font-semibold">Confirmar Presença</h1>
        <p className="text-sm opacity-80">
          {wedding.rsvp_fechado
            ? "Confirmação exclusiva para convidados da lista. Busque seu nome ou código do convite abaixo."
            : "Sua confirmação nos ajuda a preparar tudo com muito carinho."}
        </p>
      </div>

      {isReadOnlySample(wedding) ? (
        <SampleSiteNotice action="A confirmação de presença aparece aqui no site de um casal." />
      ) : submitted ? (
        <div className="rounded-3xl bg-white text-stone-900 border border-stone-200 p-8 text-center space-y-4 shadow-xs">
          <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
          <h2 className="wedding-heading text-3xl font-semibold">
            {vaiComparecer ? "Presença confirmada!" : "Resposta registrada"}
          </h2>
          <p className="text-sm text-stone-600 max-w-md mx-auto">
            {vaiComparecer
              ? `Obrigado, ${nome}! Estamos muito felizes em saber que você vai celebrar este dia conosco.`
              : `Obrigado por nos avisar, ${nome}. Sentiremos sua falta, mas agradecemos o carinho!`}
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <WhatsAppShareButton text={shareText} label="Compartilhar no WhatsApp" />
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setSelectedGuest(null);
                setNome("");
                setObservacoes("");
                setExtraAnswers({});
              }}
              className="px-5 py-2.5 rounded-full border border-stone-300 text-stone-700 text-sm font-medium hover:bg-stone-50"
            >
              Enviar outra confirmação
            </button>
          </div>
        </div>
      ) : wedding.rsvp_fechado && !selectedGuest ? (
        <div className="rounded-3xl bg-white text-stone-900 border border-stone-200 p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex items-center gap-2 text-xs font-medium text-stone-600 bg-stone-50 px-3.5 py-2.5 rounded-2xl">
            <Lock className="w-4 h-4 shrink-0" style={{ color: wedding.cores.primaria }} />
            <span>Lista fechada: digite seu nome, sobrenome ou código do convite.</span>
          </div>

          <form onSubmit={handleGuestSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Ex.: Mariana, Família Oliveira ou código..."
                className="w-full rounded-xl border border-stone-300 pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#B08D57]/40"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="px-5 py-2.5 rounded-xl text-white text-sm font-semibold hover:opacity-95 transition disabled:opacity-60"
              style={{ backgroundColor: wedding.cores.primaria }}
            >
              {searching ? "Buscando..." : "Buscar"}
            </button>
          </form>

          {error && <p className="text-xs text-red-600">{error}</p>}

          {searchedOnce && matches.length === 0 && (
            <p className="text-sm text-stone-600 text-center py-4">
              Não encontramos nenhum convite com &ldquo;{searchTerm}&rdquo;. Confira a grafia ou fale
              com os noivos.
            </p>
          )}

          {matches.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-stone-500">Selecione seu convite:</p>
              {matches.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => handleSelectGuest(g)}
                  className="w-full text-left rounded-2xl border border-stone-200 hover:border-[#B08D57] p-4 flex items-center justify-between gap-3 transition"
                >
                  <div>
                    <p className="font-semibold text-stone-900 text-sm">{g.nome}</p>
                    <p className="text-xs text-stone-500">
                      {g.familia_grupo ? `${g.familia_grupo} • ` : ""}
                      Até {g.max_pessoas} pessoa(s)
                    </p>
                  </div>
                  <span
                    className="px-3 py-1 rounded-full text-xs font-semibold text-white shrink-0"
                    style={{ backgroundColor: wedding.cores.primaria }}
                  >
                    Selecionar
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl bg-white text-stone-900 border border-stone-200 p-6 sm:p-8 shadow-xs space-y-5"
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

          {selectedGuest && (
            <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3.5 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-stone-700">
                <Users className="w-4 h-4" style={{ color: wedding.cores.primaria }} />
                <span>
                  Convite: <strong>{selectedGuest.nome}</strong> (máx. {selectedGuest.max_pessoas} pessoa(s))
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedGuest(null)}
                className="text-stone-500 underline"
              >
                Trocar
              </button>
            </div>
          )}

          <div>
            <label htmlFor="rsvp-nome" className="block text-xs font-medium text-stone-700 mb-1">
              Nome completo (ou da família) *
            </label>
            <input
              id="rsvp-nome"
              type="text"
              required
              readOnly={Boolean(selectedGuest)}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Mariana Souza e Lucas"
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm read-only:bg-stone-50"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-stone-700 mb-2">Você vai comparecer? *</span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setVaiComparecer(true)}
                className={`py-2.5 rounded-xl border text-sm font-medium transition ${
                  vaiComparecer ? "text-white border-transparent" : "bg-white text-stone-700 border-stone-300"
                }`}
                style={vaiComparecer ? { backgroundColor: wedding.cores.primaria } : undefined}
              >
                Sim, com certeza!
              </button>
              <button
                type="button"
                onClick={() => setVaiComparecer(false)}
                className={`py-2.5 rounded-xl border text-sm font-medium transition ${
                  !vaiComparecer ? "bg-stone-800 text-white border-transparent" : "bg-white text-stone-700 border-stone-300"
                }`}
              >
                Não poderei ir
              </button>
            </div>
          </div>

          {vaiComparecer && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="rsvp-adultos" className="block text-xs font-medium text-stone-700 mb-1">
                  Adultos
                </label>
                <input
                  id="rsvp-adultos"
                  type="number"
                  min={1}
                  max={selectedGuest ? selectedGuest.max_pessoas : 20}
                  value={adultos}
                  onChange={(e) => setAdultos(Math.max(1, Number(e.target.value)))}
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="rsvp-criancas" className="block text-xs font-medium text-stone-700 mb-1">
                  Crianças
                </label>
                <input
                  id="rsvp-criancas"
                  type="number"
                  min={0}
                  max={selectedGuest ? Math.max(0, selectedGuest.max_pessoas - adultos) : 20}
                  value={criancas}
                  onChange={(e) => setCriancas(Math.max(0, Number(e.target.value)))}
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="rsvp-contato" className="block text-xs font-medium text-stone-700 mb-1">
              WhatsApp ou e-mail
            </label>
            <input
              id="rsvp-contato"
              type="text"
              value={contato}
              onChange={(e) => setContato(e.target.value)}
              placeholder="(85) 99999-0000"
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          {/* Campos personalizados */}
          {customFields.map((field) => (
            <div key={field.id}>
              <label htmlFor={`extra-${field.id}`} className="block text-xs font-medium text-stone-700 mb-1">
                {field.label} {field.obrigatorio ? "*" : ""}
              </label>
              {field.tipo === "sim_nao" ? (
                <select
                  id={`extra-${field.id}`}
                  required={field.obrigatorio}
                  value={extraAnswers[field.id] ?? ""}
                  onChange={(e) => setExtraAnswers((prev) => ({ ...prev, [field.id]: e.target.value }))}
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm bg-white"
                >
                  <option value="">Selecione...</option>
                  <option value="Sim">Sim</option>
                  <option value="Não">Não</option>
                </select>
              ) : field.tipo === "selecao" && field.opcoes && field.opcoes.length > 0 ? (
                <select
                  id={`extra-${field.id}`}
                  required={field.obrigatorio}
                  value={extraAnswers[field.id] ?? ""}
                  onChange={(e) => setExtraAnswers((prev) => ({ ...prev, [field.id]: e.target.value }))}
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm bg-white"
                >
                  <option value="">Selecione...</option>
                  {field.opcoes.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={`extra-${field.id}`}
                  type="text"
                  required={field.obrigatorio}
                  value={extraAnswers[field.id] ?? ""}
                  onChange={(e) => setExtraAnswers((prev) => ({ ...prev, [field.id]: e.target.value }))}
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              )}
            </div>
          ))}

          <div>
            <label htmlFor="rsvp-obs" className="block text-xs font-medium text-stone-700 mb-1">
              Observações (restrição alimentar, recado, etc.)
            </label>
            <textarea
              id="rsvp-obs"
              rows={3}
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Opcional"
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <GuestDataNotice finalidade="Seu nome, contato e resposta serão enviados aos noivos" />

          {error && <p className="text-xs text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-full text-white text-sm font-semibold hover:opacity-95 transition disabled:opacity-60"
            style={{ backgroundColor: wedding.cores.primaria }}
          >
            {submitting ? "Enviando..." : "Confirmar Presença"}
          </button>
        </form>
      )}
    </div>
  );
}

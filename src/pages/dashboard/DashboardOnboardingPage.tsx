import { ArrowLeft, ArrowRight, Check, CheckCircle2, ExternalLink, PartyPopper, SkipForward } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PRESET_GIFT_LISTS } from "../../data/presetGifts";
import { THEME_PRESETS, getThemePreset } from "../../data/themes";
import { dataService } from "../../services";
import type { GiftItem, OnboardingState, ThemeId, WeddingEvent } from "../../types/wedding";
import { getPublicCoupleUrl } from "../../utils/format";
import {
  ONBOARDING_STEPS,
  ONBOARDING_TOTAL,
  advanceOnboarding,
  normalizeOnboarding,
  onboardingProgress,
  skipAllOnboarding
} from "../../utils/onboarding";
import { useDashboard } from "./DashboardLayout";

export function DashboardOnboardingPage() {
  const { wedding, updateWeddingState, refreshWedding } = useDashboard();
  const navigate = useNavigate();
  const state = normalizeOnboarding(wedding.onboarding ?? { status: "concluido", passo: 6, pulados: [] });
  const [step, setStep] = useState(state.status === "concluido" ? 0 : state.passo);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [finished, setFinished] = useState(false);

  // nomes
  const [nome1, setNome1] = useState(wedding.nome_1);
  const [nome2, setNome2] = useState(wedding.nome_2);
  // data
  const [data, setData] = useState(wedding.data ?? "");
  const [hora, setHora] = useState(wedding.hora ?? "17:00");
  // local
  const [event, setEvent] = useState<WeddingEvent | null>(null);
  const [cidade, setCidade] = useState(wedding.clima_cidade ?? "");
  const [local, setLocal] = useState("");
  const [endereco, setEndereco] = useState("");
  // tema
  const [tema, setTema] = useState<ThemeId>(wedding.tema);
  // pix
  const [pix, setPix] = useState(wedding.chave_pix ?? "");
  const [recebedor, setRecebedor] = useState(wedding.nome_recebedor_pix ?? "");
  const [cidadePix, setCidadePix] = useState(wedding.cidade_pix === "Brasil" ? "" : wedding.cidade_pix ?? "");
  // presentes
  const [gifts, setGifts] = useState<GiftItem[]>([]);
  const [preset, setPreset] = useState("lua-de-mel");
  // publicar
  const [publicado, setPublicado] = useState(wedding.publicado);

  useEffect(() => {
    dataService.getEvents(wedding.id).then((events) => {
      const cer = events.find((e) => e.tipo === "cerimonia") ?? events[0] ?? null;
      setEvent(cer);
      if (cer) {
        setLocal(cer.local === "Local a definir" ? "" : cer.local);
        setEndereco(cer.endereco ?? "");
      }
    }).catch(() => undefined);
    dataService.getGifts(wedding.id).then(setGifts).catch(() => undefined);
  }, [wedding.id]);

  const progress = useMemo(() => {
    const base = onboardingProgress({ ...state, passo: Math.max(state.passo, step) });
    return base;
  }, [state, step]);

  const current = ONBOARDING_STEPS[step];

  async function persist(next: OnboardingState) {
    const updated = await dataService.updateWedding(wedding.id, { onboarding: next });
    updateWeddingState(updated);
  }

  async function saveStepData(): Promise<void> {
    switch (current.id) {
      case "nomes": {
        if (!nome1.trim() || !nome2.trim()) throw new Error("Informe o nome dos dois noivos.");
        updateWeddingState(await dataService.updateWedding(wedding.id, { nome_1: nome1.trim(), nome_2: nome2.trim() }));
        break;
      }
      case "data": {
        if (!data) throw new Error("Escolha a data do casamento ou pule este passo.");
        updateWeddingState(await dataService.updateWedding(wedding.id, { data, hora: hora || "17:00" }));
        if (event) {
          await dataService.saveEvent(wedding.id, { ...event, data, hora: hora || event.hora });
        }
        break;
      }
      case "local": {
        if (!cidade.trim() && !local.trim()) throw new Error("Informe a cidade ou o local, ou pule este passo.");
        if (cidade.trim()) {
          updateWeddingState(await dataService.updateWedding(wedding.id, { clima_cidade: cidade.trim() }));
        }
        if (event && (local.trim() || endereco.trim())) {
          await dataService.saveEvent(wedding.id, {
            ...event,
            local: local.trim() || event.local,
            endereco: endereco.trim()
          });
        }
        break;
      }
      case "tema": {
        const t = getThemePreset(tema);
        updateWeddingState(await dataService.updateWedding(wedding.id, { tema: t.id, cores: { ...t.cores }, fontes: { ...t.fontes } }));
        break;
      }
      case "pix": {
        if (!pix.trim()) throw new Error("Informe a chave PIX ou pule este passo.");
        updateWeddingState(
          await dataService.updateWedding(wedding.id, {
            chave_pix: pix.trim(),
            nome_recebedor_pix: recebedor.trim() || `${wedding.nome_1} e ${wedding.nome_2}`,
            cidade_pix: cidadePix.trim() || cidade.trim() || "Brasil"
          })
        );
        break;
      }
      case "presentes": {
        if (gifts.length === 0) {
          const added = await dataService.addPresetGifts(wedding.id, preset);
          setGifts(added);
        }
        break;
      }
      case "publicar": {
        updateWeddingState(await dataService.updateWedding(wedding.id, { publicado }));
        break;
      }
    }
  }

  async function go(skipped: boolean) {
    setError("");
    setBusy(true);
    try {
      if (!skipped) await saveStepData();
      const next = advanceOnboarding(normalizeOnboarding(wedding.onboarding ?? state), current.id, skipped);
      await persist(next);
      if (current.id === "publicar") {
        setFinished(true);
        await refreshWedding();
      } else {
        setStep((s) => Math.min(s + 1, ONBOARDING_TOTAL - 1));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível salvar. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  async function skipAll() {
    setBusy(true);
    try {
      await persist(skipAllOnboarding(normalizeOnboarding(wedding.onboarding ?? state)));
      navigate("/painel");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível pular o assistente.");
    } finally {
      setBusy(false);
    }
  }

  const inputCls = "w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm bg-white";

  if (finished || state.status === "concluido") {
    const url = getPublicCoupleUrl(wedding.slug);
    return (
      <div className="max-w-2xl mx-auto rounded-3xl bg-white border border-stone-200 p-8 text-center space-y-5" data-testid="onboarding-done">
        <PartyPopper className="w-12 h-12 mx-auto text-[#7D6136]" aria-hidden="true" />
        <h1 className="font-serif-display text-3xl font-semibold text-stone-900">Tudo pronto, {wedding.nome_1} &amp; {wedding.nome_2}!</h1>
        <p className="text-sm text-stone-600">
          {wedding.publicado
            ? "Seu site está publicado. Compartilhe o link com os convidados pelo WhatsApp."
            : "Seu site está salvo como rascunho. Publique quando quiser em Site, Temas."}
        </p>
        {state.pulados.length > 0 && (
          <p className="text-xs text-stone-500">
            Passos pulados: {state.pulados.map((id) => ONBOARDING_STEPS.find((s) => s.id === id)?.titulo ?? id).join(", ")}. Você pode completar depois pelo painel.
          </p>
        )}
        <p className="text-xs text-stone-500 break-all">{url}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link to={`/casal/${wedding.slug}`} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-stone-300 text-sm font-medium text-stone-700">
            <ExternalLink className="w-4 h-4" aria-hidden="true" /> Ver meu site
          </Link>
          <Link to="/painel" className="px-5 py-2.5 rounded-full bg-[#7D6136] text-white text-sm font-medium">Ir para o painel</Link>
          <button type="button" onClick={() => { setFinished(false); setStep(0); }} className="px-4 py-2.5 text-sm text-stone-600 underline">
            Refazer primeiros passos
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6" data-testid="onboarding">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#7D6136] font-semibold">Primeiros passos</p>
          <h1 className="font-serif-display text-3xl font-semibold text-stone-900 mt-1">Vamos montar o site de vocês</h1>
          <p className="text-sm text-stone-600 mt-1">Leva poucos minutos. Você pode pular qualquer passo e continuar depois.</p>
        </div>
        <button type="button" onClick={() => void skipAll()} disabled={busy} className="text-sm text-stone-600 underline hover:text-stone-900">
          Pular assistente e ir ao painel
        </button>
      </div>

      <div>
        <div className="flex justify-between text-xs text-stone-600 mb-1.5">
          <span>Passo {step + 1} de {ONBOARDING_TOTAL}</span>
          <span>{progress.pct}% concluído</span>
        </div>
        <div
          className="h-2.5 rounded-full bg-stone-200 overflow-hidden"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress.pct}
          aria-label="Progresso dos primeiros passos"
        >
          <div className="h-full bg-[#7D6136] transition-all" style={{ width: `${progress.pct}%` }} />
        </div>
        <ol className="mt-3 flex flex-wrap gap-1.5" aria-label="Etapas">
          {ONBOARDING_STEPS.map((s, i) => {
            const done = i < state.passo && !state.pulados.includes(s.id);
            const skipped = state.pulados.includes(s.id);
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setStep(i)}
                  aria-current={i === step ? "step" : undefined}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border ${
                    i === step
                      ? "bg-[#7D6136] text-white border-[#7D6136]"
                      : done
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-white text-stone-600 border-stone-300"
                  }`}
                >
                  {done && <Check className="w-3 h-3" aria-hidden="true" />}
                  {i + 1}. {s.titulo}{skipped ? " (pulado)" : ""}
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <section className="rounded-3xl bg-white border border-stone-200 p-6 sm:p-8 space-y-5" aria-labelledby="onb-step-title">
        <div>
          <h2 id="onb-step-title" className="font-serif-display text-2xl font-semibold text-stone-900">{current.titulo}</h2>
          <p className="text-sm text-stone-600 mt-1">{current.descricao}</p>
        </div>

        {current.id === "nomes" && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="onb-nome1" className="block text-sm font-medium text-stone-700 mb-1">Nome 1</label>
              <input id="onb-nome1" className={inputCls} value={nome1} onChange={(e) => setNome1(e.target.value)} />
            </div>
            <div>
              <label htmlFor="onb-nome2" className="block text-sm font-medium text-stone-700 mb-1">Nome 2</label>
              <input id="onb-nome2" className={inputCls} value={nome2} onChange={(e) => setNome2(e.target.value)} />
            </div>
          </div>
        )}

        {current.id === "data" && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="onb-data" className="block text-sm font-medium text-stone-700 mb-1">Data do casamento</label>
              <input id="onb-data" type="date" className={inputCls} value={data} onChange={(e) => setData(e.target.value)} />
            </div>
            <div>
              <label htmlFor="onb-hora" className="block text-sm font-medium text-stone-700 mb-1">Horário</label>
              <input id="onb-hora" type="time" className={inputCls} value={hora} onChange={(e) => setHora(e.target.value)} />
            </div>
          </div>
        )}

        {current.id === "local" && (
          <div className="space-y-4">
            <div>
              <label htmlFor="onb-cidade" className="block text-sm font-medium text-stone-700 mb-1">Cidade</label>
              <input id="onb-cidade" className={inputCls} value={cidade} onChange={(e) => setCidade(e.target.value)} placeholder="Ex.: Fortaleza, CE" />
            </div>
            <div>
              <label htmlFor="onb-local" className="block text-sm font-medium text-stone-700 mb-1">Local da cerimônia</label>
              <input id="onb-local" className={inputCls} value={local} onChange={(e) => setLocal(e.target.value)} placeholder="Ex.: Igreja Matriz" />
            </div>
            <div>
              <label htmlFor="onb-endereco" className="block text-sm font-medium text-stone-700 mb-1">Endereço</label>
              <input id="onb-endereco" className={inputCls} value={endereco} onChange={(e) => setEndereco(e.target.value)} placeholder="Rua, número, bairro" />
            </div>
          </div>
        )}

        {current.id === "tema" && (
          <fieldset>
            <legend className="sr-only">Tema do site</legend>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {THEME_PRESETS.map((t) => (
                <label
                  key={t.id}
                  className={`cursor-pointer rounded-xl border p-3 ${
                    tema === t.id ? "border-stone-900 ring-2 ring-stone-900/20" : "border-stone-200"
                  }`}
                  style={{ backgroundColor: t.cores.fundo, color: t.cores.texto }}
                >
                  <input type="radio" name="onb-tema" value={t.id} checked={tema === t.id} onChange={() => setTema(t.id)} className="sr-only" />
                  <span className="block w-full h-2 rounded-full mb-2" style={{ backgroundColor: t.cores.primaria }} aria-hidden="true" />
                  <span className="block text-xs font-medium leading-tight">{t.nome}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {current.id === "pix" && (
          <div className="space-y-4">
            <div>
              <label htmlFor="onb-pix" className="block text-sm font-medium text-stone-700 mb-1">Chave PIX</label>
              <input id="onb-pix" className={inputCls} value={pix} onChange={(e) => setPix(e.target.value)} placeholder="CPF, e-mail, telefone ou chave aleatória" />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="onb-recebedor" className="block text-sm font-medium text-stone-700 mb-1">Nome do recebedor</label>
                <input id="onb-recebedor" className={inputCls} value={recebedor} onChange={(e) => setRecebedor(e.target.value)} placeholder={`${wedding.nome_1} e ${wedding.nome_2}`} />
              </div>
              <div>
                <label htmlFor="onb-cidadepix" className="block text-sm font-medium text-stone-700 mb-1">Cidade do recebedor</label>
                <input id="onb-cidadepix" className={inputCls} value={cidadePix} onChange={(e) => setCidadePix(e.target.value)} placeholder="Ex.: Fortaleza" />
              </div>
            </div>
            <p className="text-xs text-stone-500">O PIX vai direto para a conta do casal. O Nosso Sim não cobra taxa e não movimenta dinheiro.</p>
          </div>
        )}

        {current.id === "presentes" && (
          <div className="space-y-3">
            {gifts.length > 0 ? (
              <p className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3 inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" /> Vocês já têm {gifts.length} presente(s) na lista.
              </p>
            ) : (
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium text-stone-700 mb-1">Escolha uma lista pronta para começar</legend>
                {PRESET_GIFT_LISTS.map((p) => (
                  <label key={p.key} className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer ${preset === p.key ? "border-[#7D6136] bg-[#B08D57]/5" : "border-stone-200"}`}>
                    <input type="radio" name="onb-preset" checked={preset === p.key} onChange={() => setPreset(p.key)} className="mt-1" />
                    <span>
                      <span className="block text-sm font-medium text-stone-900">{p.titulo}</span>
                      <span className="block text-xs text-stone-600">{p.descricao} ({p.itens.length} itens)</span>
                    </span>
                  </label>
                ))}
              </fieldset>
            )}
          </div>
        )}

        {current.id === "publicar" && (
          <div className="space-y-3">
            <label className="flex items-start gap-3 rounded-xl border border-stone-200 p-4 cursor-pointer">
              <input type="checkbox" checked={publicado} onChange={(e) => setPublicado(e.target.checked)} className="mt-1" />
              <span>
                <span className="block text-sm font-medium text-stone-900">Publicar o site agora</span>
                <span className="block text-xs text-stone-600">Quando publicado, qualquer pessoa com o link consegue ver o site. Desmarque para manter como rascunho.</span>
              </span>
            </label>
            <dl className="text-sm text-stone-700 grid sm:grid-cols-2 gap-2">
              <div><dt className="text-xs text-stone-500">Casal</dt><dd>{wedding.nome_1} &amp; {wedding.nome_2}</dd></div>
              <div><dt className="text-xs text-stone-500">Endereço</dt><dd className="break-all">/casal/{wedding.slug}</dd></div>
              <div><dt className="text-xs text-stone-500">Chave PIX</dt><dd>{wedding.chave_pix || "Não informada"}</dd></div>
              <div><dt className="text-xs text-stone-500">Presentes</dt><dd>{gifts.length}</dd></div>
            </dl>
          </div>
        )}

        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0 || busy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-stone-300 text-sm text-stone-700 disabled:opacity-40"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Voltar
          </button>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void go(true)}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm text-stone-700 hover:bg-stone-100"
            >
              <SkipForward className="w-4 h-4" aria-hidden="true" /> Pular este passo
            </button>
            <button
              type="button"
              onClick={() => void go(false)}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#7D6136] text-white text-sm font-medium disabled:opacity-60"
            >
              {busy ? "Salvando..." : current.id === "publicar" ? "Concluir" : current.id === "presentes" && gifts.length === 0 ? "Adicionar lista e continuar" : "Salvar e continuar"}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

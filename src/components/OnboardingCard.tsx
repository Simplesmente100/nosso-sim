import { ArrowRight, CheckCircle2, Circle, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { dataService } from "../services";
import type { Wedding } from "../types/wedding";
import { normalizeOnboarding, onboardingProgress } from "../utils/onboarding";

interface Item {
  label: string;
  done: boolean;
  to: string;
  cta: string;
}

/** Cartão de primeiros passos na visão geral do painel (Fase 6.1). */
export function OnboardingCard({ wedding }: { wedding: Wedding }) {
  const [counts, setCounts] = useState<{ gifts: number; guests: number; photos: number; local: boolean } | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      dataService.getGifts(wedding.id),
      dataService.getGuests(wedding.id),
      dataService.getPhotos(wedding.id),
      dataService.getEvents(wedding.id)
    ])
      .then(([g, gu, p, ev]) => {
        if (!active) return;
        const local = ev.some((e) => e.local && e.local !== "Local a definir") || Boolean(wedding.clima_cidade);
        setCounts({ gifts: g.length, guests: gu.length, photos: p.length, local });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [wedding.id, wedding.clima_cidade]);

  const state = normalizeOnboarding(wedding.onboarding ?? { status: "concluido" });
  const defaultStory = "Conte aqui como vocês se conheceram e os momentos mais especiais dessa jornada.";
  const items: Item[] = [
    { label: "Data do casamento", done: Boolean(wedding.data), to: "/painel/primeiros-passos", cta: "Definir data" },
    { label: "Cidade e local", done: Boolean(counts?.local), to: "/painel/site", cta: "Informar local" },
    {
      label: "História do casal",
      done: Boolean(wedding.historia_texto && wedding.historia_texto !== defaultStory),
      to: "/painel/site",
      cta: "Contar a história"
    },
    { label: "Chave PIX para presentes", done: Boolean(wedding.chave_pix), to: "/painel/presentes", cta: "Cadastrar PIX" },
    { label: "Lista de presentes", done: (counts?.gifts ?? 0) > 0, to: "/painel/presentes", cta: "Montar lista" },
    { label: "Lista de convidados", done: (counts?.guests ?? 0) > 0, to: "/painel/confirmacoes", cta: "Adicionar convidados" },
    { label: "Fotos do casal", done: (counts?.photos ?? 0) > 0, to: "/painel/fotos", cta: "Enviar fotos" },
    { label: "Site publicado", done: wedding.publicado, to: "/painel/site", cta: "Publicar" }
  ];
  const done = items.filter((i) => i.done).length;
  const pct = Math.round((done / items.length) * 100);
  const wizard = onboardingProgress(state);
  const wizardOpen = state.status !== "concluido";

  if (counts && done === items.length && !wizardOpen) return null;

  return (
    <section className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4" aria-labelledby="primeiros-passos-titulo" data-testid="onboarding-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="primeiros-passos-titulo" className="font-semibold text-stone-900 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#7D6136]" aria-hidden="true" />
          Primeiros passos
        </h2>
        <span className="text-xs font-semibold text-stone-700">{done} de {items.length} concluídos</span>
      </div>
      <div className="h-2.5 rounded-full bg-stone-100 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Progresso da configuração do site">
        <div className="h-full bg-[#7D6136]" style={{ width: `${pct}%` }} />
      </div>
      {wizardOpen && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#B08D57]/10 border border-[#B08D57]/30 p-4">
          <p className="text-sm text-stone-800">
            {state.status === "pulado"
              ? "Você pulou o assistente de configuração."
              : `Continue o assistente guiado: passo ${Math.min(state.passo + 1, wizard.total)} de ${wizard.total}.`}
          </p>
          <Link to="/painel/primeiros-passos" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#B08D57] text-white text-xs font-medium">
            {state.status === "pulado" ? "Retomar assistente" : "Continuar assistente"}
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}
      <ul className="grid sm:grid-cols-2 gap-2">
        {items.map((item) => (
          <li key={item.label} className="flex items-center justify-between gap-2 rounded-xl border border-stone-100 px-3 py-2">
            <span className={`inline-flex items-center gap-2 text-sm ${item.done ? "text-stone-500 line-through" : "text-stone-800"}`}>
              {item.done ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              ) : (
                <Circle className="w-4 h-4 text-stone-400" aria-hidden="true" />
              )}
              {item.label}
              <span className="sr-only">{item.done ? " (concluído)" : " (pendente)"}</span>
            </span>
            {!item.done && (
              <Link to={item.to} className="text-xs font-medium text-[#6F5429] underline shrink-0">
                {item.cta}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

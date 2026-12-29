import type { OnboardingState, OnboardingStatus } from "../types/wedding";

export interface OnboardingStepDef {
  id: string;
  titulo: string;
  descricao: string;
}

/** Passos do assistente de primeiros passos (Fase 6, item 6.1). */
export const ONBOARDING_STEPS: OnboardingStepDef[] = [
  { id: "nomes", titulo: "Nomes do casal", descricao: "Como os nomes aparecem no site e nos convites." },
  { id: "data", titulo: "Data e horário", descricao: "Usada na contagem regressiva, no checklist e nos convites." },
  { id: "local", titulo: "Cidade e local", descricao: "Onde será a cerimônia e em qual cidade." },
  { id: "tema", titulo: "Tema do site", descricao: "Escolha o visual que combina com o casamento." },
  { id: "pix", titulo: "Chave PIX", descricao: "Para receber presentes em dinheiro direto na conta do casal, sem taxas." },
  { id: "presentes", titulo: "Primeira lista de presentes", descricao: "Comece com uma lista pronta ou pule e monte depois." },
  { id: "publicar", titulo: "Publicar o site", descricao: "Revise tudo e deixe o site visível para os convidados." }
];

export const ONBOARDING_TOTAL = ONBOARDING_STEPS.length;

const STATUSES: OnboardingStatus[] = ["pendente", "em_andamento", "pulado", "concluido"];

export function normalizeOnboarding(raw: unknown): OnboardingState {
  const obj = raw && typeof raw === "object" ? (raw as Partial<OnboardingState>) : {};
  const status = STATUSES.includes(obj.status as OnboardingStatus) ? (obj.status as OnboardingStatus) : "concluido";
  const passoNum = Number(obj.passo);
  const passo = Number.isFinite(passoNum) ? Math.min(Math.max(Math.trunc(passoNum), 0), ONBOARDING_TOTAL - 1) : 0;
  const pulados = Array.isArray(obj.pulados)
    ? obj.pulados.filter((p): p is string => typeof p === "string" && ONBOARDING_STEPS.some((s) => s.id === p))
    : [];
  return { status, passo, pulados: [...new Set(pulados)] };
}

export function newOnboardingState(): OnboardingState {
  return { status: "pendente", passo: 0, pulados: [] };
}

/** O assistente abre sozinho no primeiro acesso enquanto não foi concluído nem pulado. */
export function shouldAutoOpenOnboarding(state: OnboardingState | undefined | null): boolean {
  if (!state) return false;
  return state.status === "pendente" || state.status === "em_andamento";
}

export function onboardingProgress(state: OnboardingState): { concluidos: number; total: number; pct: number } {
  const total = ONBOARDING_TOTAL;
  if (state.status === "concluido") return { concluidos: total, total, pct: 100 };
  const concluidos = Math.min(state.passo, total);
  return { concluidos, total, pct: Math.round((concluidos / total) * 100) };
}

export function advanceOnboarding(state: OnboardingState, stepId: string, skipped: boolean): OnboardingState {
  const idx = ONBOARDING_STEPS.findIndex((s) => s.id === stepId);
  const pulados = skipped
    ? [...new Set([...state.pulados, stepId])]
    : state.pulados.filter((p) => p !== stepId);
  const nextStep = Math.max(state.passo, idx + 1);
  if (idx >= ONBOARDING_TOTAL - 1) {
    return { status: "concluido", passo: ONBOARDING_TOTAL - 1, pulados };
  }
  return { status: "em_andamento", passo: Math.min(nextStep, ONBOARDING_TOTAL - 1), pulados };
}

export function skipAllOnboarding(state: OnboardingState): OnboardingState {
  return { ...state, status: "pulado" };
}

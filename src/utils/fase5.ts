// Lógica da Fase 5: validação de denúncias, limites de texto, CAPTCHA opcional e uso do plano.

export const TERMS_VERSION = "2026-12-rascunho";
export const PRIVACY_CONTACT_PLACEHOLDER = "[contato a definir]";

export const REPORT_TYPES = ["casamento", "recado", "foto_convidado", "fornecedor", "avaliacao"] as const;
export type ReportType = (typeof REPORT_TYPES)[number];

export const REPORT_REASONS = [
  { id: "spam", label: "Spam ou propaganda" },
  { id: "conteudo_ofensivo", label: "Conteúdo ofensivo ou impróprio" },
  { id: "dados_pessoais", label: "Expõe dados pessoais" },
  { id: "fraude", label: "Fraude ou golpe" },
  { id: "direitos_autorais", label: "Uso indevido de imagem ou direitos autorais" },
  { id: "outro", label: "Outro motivo" }
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number]["id"];

export interface ReportInput {
  tipo: ReportType;
  alvo_id: string;
  motivo: ReportReason;
  detalhes?: string;
  contato?: string;
  casamento_id?: string | null;
  /** Campo honeypot: humanos deixam vazio. */
  website?: string;
}

export const REPORT_DETAILS_MAX = 1000;
export const REPORT_CONTACT_MAX = 200;

export function validateReport(input: ReportInput): string | null {
  if (!REPORT_TYPES.includes(input.tipo)) return "Tipo de denúncia inválido.";
  if (!input.alvo_id) return "Conteúdo denunciado inválido.";
  if (!REPORT_REASONS.some((r) => r.id === input.motivo)) return "Escolha um motivo.";
  if ((input.detalhes ?? "").length > REPORT_DETAILS_MAX) return `Os detalhes devem ter até ${REPORT_DETAILS_MAX} caracteres.`;
  if ((input.contato ?? "").length > REPORT_CONTACT_MAX) return `O contato deve ter até ${REPORT_CONTACT_MAX} caracteres.`;
  return null;
}

export function isHoneypotFilled(value: string | undefined | null): boolean {
  return Boolean(value && value.trim().length > 0);
}

export const DELETE_CONFIRMATION_WORD = "EXCLUIR";

export function isDeleteConfirmationValid(value: string): boolean {
  return value.trim().toUpperCase() === DELETE_CONFIRMATION_WORD;
}

export function validateNewPassword(password: string, confirmation: string): string | null {
  if (password.length < 8) return "A nova senha deve ter pelo menos 8 caracteres.";
  if (password.length > 72) return "A senha deve ter no máximo 72 caracteres.";
  if (password !== confirmation) return "As senhas não conferem.";
  return null;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && email.trim().length <= 254;
}

// CAPTCHA opcional (Cloudflare Turnstile, gratuito). Desligado por padrão.
export function captchaConfig(env: { VITE_CAPTCHA_ENABLED?: string; VITE_TURNSTILE_SITE_KEY?: string }) {
  const enabled = String(env.VITE_CAPTCHA_ENABLED ?? "").toLowerCase() === "true";
  const siteKey = String(env.VITE_TURNSTILE_SITE_KEY ?? "").trim();
  return { enabled: enabled && siteKey.length > 0, siteKey };
}

// Limites do plano gratuito do Supabase (conferir em supabase.com/pricing).
export const FREE_TIER_LIMITS = {
  banco_bytes: 500 * 1024 * 1024,
  storage_bytes: 1024 * 1024 * 1024,
  trafego_bytes_mes: 5 * 1024 * 1024 * 1024
};

export type UsageLevel = "ok" | "atencao" | "critico";

export function usagePercent(used: number, limit: number): number {
  if (!limit || limit <= 0) return 0;
  return Math.min(100, Math.round((Math.max(0, used) / limit) * 1000) / 10);
}

export function usageLevel(used: number, limit: number): UsageLevel {
  const pct = usagePercent(used, limit);
  if (pct >= 90) return "critico";
  if (pct >= 70) return "atencao";
  return "ok";
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let v = bytes;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toLocaleString("pt-BR", { maximumFractionDigits: v >= 100 ? 0 : 1 })} ${units[i]}`;
}

export function translateAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("rate limit") || m.includes("too many")) return "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.";
  if (m.includes("expired") || m.includes("invalid") && m.includes("token")) return "O link expirou ou já foi usado. Peça um novo link de recuperação.";
  if (m.includes("should be different")) return "A nova senha precisa ser diferente da senha atual.";
  if (m.includes("at least")) return "A senha não atende ao tamanho mínimo exigido.";
  if (m.includes("session") && m.includes("missing")) return "Sessão de recuperação não encontrada. Peça um novo link.";
  return message;
}

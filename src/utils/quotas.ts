// Cotas por casamento (reaproveitamento do OrçaObras Pro): 30 MB de arquivos e 5 MB de dados.
export const WEDDING_FILE_QUOTA_BYTES = 30 * 1024 * 1024;
export const WEDDING_DATA_QUOTA_BYTES = 5 * 1024 * 1024;

export interface WeddingUsage {
  casamento_id: string;
  isento: boolean;
  arquivos_bytes: number;
  arquivos_limite_bytes: number;
  arquivos_quantidade: number;
  dados_bytes: number;
  dados_limite_bytes: number;
  medido_em: string;
}

export interface WeddingUsageAdminRow extends Omit<WeddingUsage, "arquivos_quantidade" | "medido_em"> {
  slug: string;
  nome: string;
}

export type QuotaLevel = "ok" | "aviso" | "critico" | "cheio";

export function quotaPercent(used: number, limit: number): number {
  if (!limit || limit <= 0) return 0;
  return Math.min(100, Math.round((Math.max(0, used) / limit) * 100));
}

/** ok < 70% <= aviso < 90% <= critico < 100% <= cheio */
export function quotaLevel(used: number, limit: number): QuotaLevel {
  const pct = limit > 0 ? (used / limit) * 100 : 0;
  if (pct >= 100) return "cheio";
  if (pct >= 90) return "critico";
  if (pct >= 70) return "aviso";
  return "ok";
}

export function quotaMessage(kind: "arquivos" | "dados", used: number, limit: number): string {
  const level = quotaLevel(used, limit);
  const label = kind === "arquivos" ? "fotos" : "dados";
  if (level === "cheio") {
    return kind === "arquivos"
      ? "O limite de fotos deste casamento foi atingido. Apague fotos que não usa mais ou guarde vídeos e álbuns grandes em links externos (Google Fotos, YouTube)."
      : "O limite de dados deste casamento foi atingido. Exporte e apague conteúdos que não precisa mais.";
  }
  if (level === "critico") return `Atenção: o espaço de ${label} deste casamento está quase no limite.`;
  if (level === "aviso") return `O espaço de ${label} deste casamento já passou de 70%.`;
  return "";
}

/** Traduz erros de cota/base64 vindos do Supabase para mensagens claras. */
export function translateStorageError(message: string): string {
  const m = message || "";
  if (/Limite de 30 MB|limite de 5 MB|armazenamento da plataforma|armazenamento de arquivos/i.test(m)) return m;
  if (/exceeded the maximum allowed size|maximum allowed size|Payload too large|413/i.test(m)) {
    return "A foto é grande demais para envio. Tente uma imagem menor.";
  }
  if (/mime type .* is not supported|invalid_mime_type/i.test(m)) {
    return "Formato de imagem não aceito. Use JPG, PNG ou WebP.";
  }
  if (/row-level security|Unauthorized|403/i.test(m)) {
    return "Você não tem permissão para enviar fotos neste casamento.";
  }
  if (/Limite de arquivos do álbum/i.test(m)) return m;
  return `Não foi possível enviar a foto (${m || "erro desconhecido"}). Verifique sua conexão e tente novamente. A imagem não foi salva.`;
}

export function isDataUrl(value: string | null | undefined): boolean {
  return typeof value === "string" && /^\s*data:/i.test(value);
}

/** Tamanho aproximado em bytes de uma data URL base64. */
export function dataUrlBytes(value: string): number {
  const comma = value.indexOf(",");
  if (comma < 0) return value.length;
  const payload = value.length - comma - 1;
  return value.slice(0, comma).includes(";base64") ? Math.floor((payload * 3) / 4) : payload;
}

/** Extrai bucket e caminho de uma URL pública do Supabase Storage. */
export function parseStoragePublicUrl(url: string | null | undefined): { bucket: string; path: string } | null {
  if (!url) return null;
  const m = url.match(/\/storage\/v1\/object\/(?:public|sign|authenticated)\/(fotos-casamento|album-convidados)\/([^?#]+)/);
  if (!m) return null;
  try {
    return { bucket: m[1], path: decodeURIComponent(m[2]) };
  } catch {
    return { bucket: m[1], path: m[2] };
  }
}

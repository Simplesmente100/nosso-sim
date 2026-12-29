/**
 * Limpeza de erros antes de registrar (Fase 6, item 6.6): remove dados pessoais
 * (e-mails, telefones, tokens, UUIDs, parâmetros de URL) e trunca mensagens e pilhas.
 */

export const MAX_ERROR_MESSAGE = 300;
export const MAX_ERROR_STACK = 2000;

export function scrubPii(input: string): string {
  return input
    .replace(/eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}/g, "[token]")
    .replace(/\bsb_(publishable|secret)_[A-Za-z0-9_-]+/g, "[chave]")
    .replace(/([?#&][A-Za-z0-9_.-]+)=([^&#\s"']+)/g, "$1=[oculto]")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[email]")
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, "[id]")
    .replace(/(\+?\d{1,3}[\s.-]?)?\(?\d{2}\)?[\s.-]?\d{4,5}[\s.-]?\d{4}\b/g, "[telefone]")
    .replace(/\b\d{8,}\b/g, "[numero]");
}

export function truncate(text: string, max: number): string {
  return text.length > max ? text.slice(0, max) : text;
}

export interface SanitizedError {
  mensagem: string;
  pilha: string;
}

export function sanitizeError(error: unknown): SanitizedError {
  let mensagem = "";
  let pilha = "";
  if (error instanceof Error) {
    mensagem = error.name + ": " + error.message;
    pilha = error.stack ?? "";
  } else if (typeof error === "string") {
    mensagem = error;
  } else if (error && typeof error === "object") {
    const anyErr = error as { message?: unknown; stack?: unknown; name?: unknown };
    mensagem =
      typeof anyErr.message === "string"
        ? (typeof anyErr.name === "string" ? anyErr.name + ": " : "") + anyErr.message
        : safeStringify(error);
    pilha = typeof anyErr.stack === "string" ? anyErr.stack : "";
  } else {
    mensagem = String(error);
  }
  return {
    mensagem: truncate(scrubPii(mensagem || "Erro desconhecido"), MAX_ERROR_MESSAGE),
    pilha: truncate(scrubPii(pilha), MAX_ERROR_STACK)
  };
}

function safeStringify(value: unknown): string {
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

/** Remove a parte de consulta/fragmento de uma URL de origem de script. */
export function sanitizeSource(url: string | undefined | null): string {
  if (!url) return "";
  return truncate(scrubPii(url.split("#")[0].split("?")[0]), 300);
}

/** Caminho da rota (hash) sem parâmetros, para saber em que tela o erro ocorreu. */
export function sanitizeRoute(hash: string, pathname: string): string {
  const route = hash.startsWith("#") ? hash.slice(1) : pathname;
  return truncate(scrubPii(route.split("?")[0]), 200) || "/";
}

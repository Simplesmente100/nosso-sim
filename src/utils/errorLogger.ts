import { dataService, isDemoMode } from "../services";
import type { ClientErrorType } from "../types/wedding";
import { sanitizeError, sanitizeRoute, sanitizeSource } from "./errorSanitizer";

export const APP_VERSION = "fase6";

const MAX_REPORTS_PER_SESSION = 10;
const recent = new Set<string>();
let sent = 0;
let installed = false;

/** Ruídos conhecidos que não indicam defeito do site. */
function isNoise(message: string): boolean {
  return (
    /ResizeObserver loop/i.test(message) ||
    /Script error\.?$/i.test(message) ||
    /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(message) ||
    /AbortError/i.test(message)
  );
}

export async function reportError(error: unknown, tipo: ClientErrorType = "manual", origem?: string): Promise<void> {
  try {
    if (typeof window === "undefined") return;
    const { mensagem, pilha } = sanitizeError(error);
    if (isNoise(mensagem)) return;
    const rota = sanitizeRoute(window.location.hash, window.location.pathname);
    const key = mensagem + "|" + rota;
    if (recent.has(key) || sent >= MAX_REPORTS_PER_SESSION) return;
    recent.add(key);
    sent += 1;
    if (import.meta.env.DEV) console.warn("[Nosso Sim] erro registrado:", mensagem);
    await dataService.logClientError({
      tipo,
      mensagem,
      pilha,
      rota,
      origem: sanitizeSource(origem),
      versao: APP_VERSION + (isDemoMode ? "-demo" : "")
    });
  } catch {
    // O registro de erros nunca deve causar outro erro.
  }
}

export function installGlobalErrorHandlers(): void {
  if (installed || typeof window === "undefined") return;
  installed = true;
  window.addEventListener("error", (event) => {
    void reportError(event.error ?? event.message, "erro", event.filename);
  });
  window.addEventListener("unhandledrejection", (event) => {
    void reportError(event.reason, "promise");
  });
  void installOptionalSentry();
}

/**
 * Gancho opcional para o Sentry (plano gratuito), desligado por padrão.
 * Só é ativado se VITE_SENTRY_ENABLED=true e VITE_SENTRY_DSN estiver definido,
 * e exige instalar @sentry/react e liberar o domínio do Sentry na CSP.
 */
async function installOptionalSentry(): Promise<void> {
  const enabled = String(import.meta.env.VITE_SENTRY_ENABLED ?? "").toLowerCase() === "true";
  const dsn = String(import.meta.env.VITE_SENTRY_DSN ?? "").trim();
  if (!enabled || !dsn) return;
  try {
    const moduleName = "@sentry/react";
    const sentry = (await import(/* @vite-ignore */ moduleName)) as {
      init: (opts: Record<string, unknown>) => void;
    };
    sentry.init({ dsn, sendDefaultPii: false, tracesSampleRate: 0 });
  } catch {
    console.info("[Nosso Sim] Sentry habilitado, mas @sentry/react não está instalado. Usando apenas o registro próprio.");
  }
}

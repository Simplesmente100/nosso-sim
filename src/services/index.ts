import { captureAuthRedirect } from "../utils/authRedirect";

// Precisa rodar antes de criar o cliente Supabase, que consome e apaga o fragmento da URL.
captureAuthRedirect();

import type { DataService } from "./dataService";

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? "").trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? "").trim();

export const isDemoMode = !supabaseUrl || !supabaseAnonKey;

let implPromise: Promise<DataService> | null = null;

/**
 * Fase 6 (desempenho): a implementação de dados é carregada sob demanda, em paralelo
 * com a página. Assim o modo Supabase não baixa o modo demonstração (e vice-versa).
 */
export function loadDataService(): Promise<DataService> {
  if (!implPromise) {
    implPromise = isDemoMode
      ? import("./localDataService").then((m) => new m.LocalDataService())
      : import("./supabaseDataService").then((m) => new m.SupabaseDataService(supabaseUrl, supabaseAnonKey));
  }
  return implPromise;
}

// Começa a baixar já, sem bloquear a renderização inicial.
void loadDataService();

const methodCache = new Map<PropertyKey, (...args: unknown[]) => unknown>();

export const dataService: DataService = new Proxy({} as DataService, {
  get(_target, prop) {
    if (prop === "then" || typeof prop === "symbol") return undefined;
    if (prop === "onPasswordRecovery") {
      // Assinatura síncrona: devolve a função de cancelamento imediatamente.
      return (callback: () => void) => {
        let unsubscribe: (() => void) | null = null;
        let cancelled = false;
        void loadDataService().then((svc) => {
          if (!cancelled) unsubscribe = svc.onPasswordRecovery(callback);
        });
        return () => {
          cancelled = true;
          unsubscribe?.();
        };
      };
    }
    let fn = methodCache.get(prop);
    if (!fn) {
      fn = (...args: unknown[]) =>
        loadDataService().then((svc) => {
          const method = (svc as unknown as Record<PropertyKey, unknown>)[prop];
          if (typeof method !== "function") throw new Error(`Método desconhecido: ${String(prop)}`);
          return (method as (...a: unknown[]) => unknown).apply(svc, args);
        });
      methodCache.set(prop, fn);
    }
    return fn;
  }
});

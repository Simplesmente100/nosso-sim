/**
 * Agendador de consultas periódicas que:
 * - pausa quando a aba está escondida (Page Visibility API) e atualiza ao voltar;
 * - aumenta a espera após falhas seguidas (30 s, 1, 2, 5 e 10 min) e para após 5 falhas;
 * - para em erros permanentes (ex.: acesso negado).
 */
export const BACKOFF_STEPS_MS = [30_000, 60_000, 120_000, 300_000, 600_000];
export const MAX_CONSECUTIVE_FAILURES = 5;

export function backoffDelay(failures: number, baseMs: number): number {
  if (failures <= 0) return baseMs;
  const step = BACKOFF_STEPS_MS[Math.min(failures, BACKOFF_STEPS_MS.length) - 1];
  return Math.max(baseMs, step);
}

export function isPermanentError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return /acesso restrito|permiss|permission|denied|jwt|senha|não encontrado|not found|401|403|404/i.test(msg);
}

export interface VisiblePollingOptions {
  intervalMs: number;
  /** Executa a tarefa; deve lançar erro em caso de falha. */
  task: () => Promise<unknown>;
  /** Executa imediatamente ao iniciar (padrão: false). */
  immediate?: boolean;
  onStopped?: (reason: "falhas" | "permanente") => void;
}

export function startVisiblePolling(options: VisiblePollingOptions): () => void {
  const { intervalMs, task } = options;
  let timer: number | null = null;
  let stopped = false;
  let running = false;
  let failures = 0;
  let lastRun = 0;

  const hidden = () => typeof document !== "undefined" && document.visibilityState === "hidden";

  const clear = () => {
    if (timer !== null) {
      window.clearTimeout(timer);
      timer = null;
    }
  };

  const schedule = (delay: number) => {
    clear();
    if (stopped || hidden()) return;
    timer = window.setTimeout(() => void run(), delay);
  };

  const run = async () => {
    if (stopped || running || hidden()) return;
    running = true;
    lastRun = Date.now();
    try {
      await task();
      failures = 0;
      schedule(intervalMs);
    } catch (error) {
      failures += 1;
      if (isPermanentError(error)) {
        stopped = true;
        options.onStopped?.("permanente");
      } else if (failures >= MAX_CONSECUTIVE_FAILURES) {
        stopped = true;
        options.onStopped?.("falhas");
      } else {
        schedule(backoffDelay(failures, intervalMs));
      }
    } finally {
      running = false;
    }
  };

  const onVisibility = () => {
    if (stopped) return;
    if (hidden()) {
      clear();
      return;
    }
    // Voltou a ficar visível: atualiza se já passou o intervalo normal.
    const elapsed = Date.now() - lastRun;
    if (elapsed >= intervalMs) void run();
    else schedule(intervalMs - elapsed);
  };

  document.addEventListener("visibilitychange", onVisibility);
  if (options.immediate && !hidden()) void run();
  else schedule(intervalMs);

  return () => {
    stopped = true;
    clear();
    document.removeEventListener("visibilitychange", onVisibility);
  };
}

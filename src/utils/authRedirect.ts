// Captura o retorno dos links de autenticação do Supabase antes que o cliente
// consuma (e apague) o fragmento da URL. Necessário porque o app usa rotas com "#".

export const RECOVERY_FLAG = "nosso_sim_recovery";
export const RECOVERY_ERROR_FLAG = "nosso_sim_recovery_error";
export const AUTH_CALLBACK_FLAG = "nosso_sim_auth_callback";

export interface AuthRedirectInfo {
  recovery: boolean;
  error: boolean;
  callback: boolean;
}

export function parseAuthRedirect(href: string): AuthRedirectInfo {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return { recovery: false, error: false, callback: false };
  }
  const hashParams = new URLSearchParams(url.hash.startsWith("#") ? url.hash.slice(1) : url.hash);
  const get = (k: string) => hashParams.get(k) ?? url.searchParams.get(k);
  const type = get("type");
  const hasToken = Boolean(get("access_token"));
  const hasError = Boolean(get("error") || get("error_code") || get("error_description"));
  const flagged = url.searchParams.get("recuperar") === "1";
  const recovery = type === "recovery" || (flagged && (hasToken || hasError || Boolean(get("code"))));
  const callback = hasToken || Boolean(get("code")) || type === "signup" || type === "email" || type === "magiclink";
  return { recovery, error: hasError && (recovery || flagged), callback };
}

export function captureAuthRedirect(): void {
  if (typeof window === "undefined") return;
  const info = parseAuthRedirect(window.location.href);
  try {
    if (info.recovery) window.sessionStorage.setItem(RECOVERY_FLAG, "1");
    if (info.error) window.sessionStorage.setItem(RECOVERY_ERROR_FLAG, "1");
    if (info.callback && !info.recovery) window.sessionStorage.setItem(AUTH_CALLBACK_FLAG, "1");
  } catch {
    // sessionStorage indisponível (modo privado restrito)
  }
}

export function readFlag(flag: string): boolean {
  try {
    return typeof window !== "undefined" && window.sessionStorage.getItem(flag) === "1";
  } catch {
    return false;
  }
}

export function setFlag(flag: string): void {
  try {
    window.sessionStorage.setItem(flag, "1");
  } catch {
    // ignore
  }
}

export function clearFlag(flag: string): void {
  try {
    window.sessionStorage.removeItem(flag);
  } catch {
    // ignore
  }
}

/** URL para onde o link de recuperação deve voltar (precisa estar nas Redirect URLs do Supabase). */
export function buildRecoveryRedirectUrl(origin: string, baseUrl: string): string {
  const base = baseUrl.endsWith("/") ? baseUrl : baseUrl + "/";
  return origin.replace(/\/$/, "") + base + "?recuperar=1";
}

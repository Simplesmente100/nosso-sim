import { describe, expect, it } from "vitest";
import {
  buildRecoveryRedirectUrl,
  parseAuthRedirect
} from "./authRedirect";
import {
  captchaConfig,
  formatBytes,
  isDeleteConfirmationValid,
  isHoneypotFilled,
  isValidEmail,
  translateAuthError,
  usageLevel,
  usagePercent,
  validateNewPassword,
  validateReport
} from "./fase5";

describe("retorno dos links de autenticação (rotas com #)", () => {
  it("detecta recuperação no fluxo implícito", () => {
    const info = parseAuthRedirect("https://nosso-sim-casamento.netlify.app/?recuperar=1#access_token=abc&refresh_token=def&type=recovery");
    expect(info.recovery).toBe(true);
    expect(info.error).toBe(false);
  });

  it("detecta type=recovery mesmo sem o parâmetro recuperar", () => {
    expect(parseAuthRedirect("https://x.test/#access_token=abc&type=recovery").recovery).toBe(true);
  });

  it("detecta link expirado", () => {
    const info = parseAuthRedirect("https://x.test/?recuperar=1#error=access_denied&error_code=otp_expired");
    expect(info.recovery).toBe(true);
    expect(info.error).toBe(true);
  });

  it("não confunde rotas normais com recuperação", () => {
    expect(parseAuthRedirect("https://x.test/#/painel").recovery).toBe(false);
    expect(parseAuthRedirect("https://x.test/#/casal/ana-e-bruno").callback).toBe(false);
  });

  it("marca confirmação de cadastro como callback", () => {
    const info = parseAuthRedirect("https://x.test/#access_token=abc&type=signup");
    expect(info.callback).toBe(true);
    expect(info.recovery).toBe(false);
  });

  it("monta a URL de retorno respeitando a base", () => {
    expect(buildRecoveryRedirectUrl("https://nosso-sim-casamento.netlify.app", "/")).toBe("https://nosso-sim-casamento.netlify.app/?recuperar=1");
    expect(buildRecoveryRedirectUrl("https://simplesmente100.github.io", "/nosso-sim/")).toBe("https://simplesmente100.github.io/nosso-sim/?recuperar=1");
  });
});

describe("validações da Fase 5", () => {
  it("valida denúncias", () => {
    expect(validateReport({ tipo: "recado", alvo_id: "a", motivo: "spam" })).toBeNull();
    expect(validateReport({ tipo: "recado", alvo_id: "", motivo: "spam" })).toMatch(/inválido/);
    expect(validateReport({ tipo: "recado", alvo_id: "a", motivo: "spam", detalhes: "x".repeat(1001) })).toMatch(/1000/);
    expect(validateReport({ tipo: "outro" as never, alvo_id: "a", motivo: "spam" })).toMatch(/Tipo/);
  });

  it("honeypot", () => {
    expect(isHoneypotFilled("")).toBe(false);
    expect(isHoneypotFilled("  ")).toBe(false);
    expect(isHoneypotFilled("bot")).toBe(true);
  });

  it("confirmação de exclusão exige a palavra EXCLUIR", () => {
    expect(isDeleteConfirmationValid("excluir")).toBe(true);
    expect(isDeleteConfirmationValid(" EXCLUIR ")).toBe(true);
    expect(isDeleteConfirmationValid("exclui")).toBe(false);
  });

  it("valida nova senha", () => {
    expect(validateNewPassword("1234567", "1234567")).toMatch(/8/);
    expect(validateNewPassword("12345678", "12345679")).toMatch(/conferem/);
    expect(validateNewPassword("12345678", "12345678")).toBeNull();
  });

  it("valida e-mail", () => {
    expect(isValidEmail("casal@email.com")).toBe(true);
    expect(isValidEmail("casal@")).toBe(false);
  });

  it("CAPTCHA fica desligado por padrão", () => {
    expect(captchaConfig({}).enabled).toBe(false);
    expect(captchaConfig({ VITE_CAPTCHA_ENABLED: "true" }).enabled).toBe(false);
    expect(captchaConfig({ VITE_TURNSTILE_SITE_KEY: "abc" }).enabled).toBe(false);
    expect(captchaConfig({ VITE_CAPTCHA_ENABLED: "true", VITE_TURNSTILE_SITE_KEY: "abc" }).enabled).toBe(true);
  });

  it("calcula uso do plano gratuito", () => {
    expect(usagePercent(250, 500)).toBe(50);
    expect(usageLevel(10, 100)).toBe("ok");
    expect(usageLevel(75, 100)).toBe("atencao");
    expect(usageLevel(95, 100)).toBe("critico");
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5 MB");
  });

  it("traduz erros de autenticação", () => {
    expect(translateAuthError("Email rate limit exceeded")).toMatch(/Aguarde/);
    expect(translateAuthError("Outro erro")).toBe("Outro erro");
  });
});

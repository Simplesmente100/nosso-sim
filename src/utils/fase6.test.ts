import { describe, expect, it } from "vitest";
import { advanceOnboarding, newOnboardingState, normalizeOnboarding, onboardingProgress, shouldAutoOpenOnboarding, skipAllOnboarding } from "./onboarding";
import { sanitizeError, sanitizeRoute, sanitizeSource, scrubPii } from "./errorSanitizer";

describe("onboarding", () => {
  it("novo casamento começa pendente e abre o assistente", () => {
    const s = newOnboardingState();
    expect(s.status).toBe("pendente");
    expect(shouldAutoOpenOnboarding(s)).toBe(true);
    expect(onboardingProgress(s).pct).toBe(0);
  });

  it("casamentos antigos sem estado são tratados como concluídos", () => {
    expect(normalizeOnboarding(undefined).status).toBe("concluido");
    expect(shouldAutoOpenOnboarding(normalizeOnboarding(null))).toBe(false);
  });

  it("avança, registra passos pulados e conclui no último passo", () => {
    let s = newOnboardingState();
    s = advanceOnboarding(s, "nomes", false);
    expect(s).toMatchObject({ status: "em_andamento", passo: 1 });
    s = advanceOnboarding(s, "data", true);
    expect(s.pulados).toEqual(["data"]);
    expect(s.passo).toBe(2);
    // voltar e refazer um passo pulado remove a marca
    s = advanceOnboarding(s, "data", false);
    expect(s.pulados).toEqual([]);
    expect(s.passo).toBe(2);
    s = advanceOnboarding(s, "publicar", false);
    expect(s.status).toBe("concluido");
    expect(onboardingProgress(s).pct).toBe(100);
  });

  it("pular tudo mantém o passo para retomar depois", () => {
    const s = skipAllOnboarding({ status: "em_andamento", passo: 3, pulados: [] });
    expect(s.status).toBe("pulado");
    expect(s.passo).toBe(3);
    expect(shouldAutoOpenOnboarding(s)).toBe(false);
  });

  it("normaliza valores inválidos", () => {
    const s = normalizeOnboarding({ status: "xyz", passo: 99, pulados: ["data", "nada", 3] });
    expect(s.status).toBe("concluido");
    expect(s.passo).toBe(6);
    expect(s.pulados).toEqual(["data"]);
  });
});

describe("limpeza de erros", () => {
  it("remove e-mails, tokens, UUIDs e parâmetros de URL", () => {
    const txt = scrubPii("falha para ana@example.com token eyJhbGciOi.eyJzdWIiOi.abcDEF123 id 123e4567-e89b-12d3-a456-426614174000 em /x?access_token=segredo");
    expect(txt).not.toContain("ana@example.com");
    expect(txt).not.toContain("eyJhbGciOi");
    expect(txt).not.toContain("123e4567");
    expect(txt).not.toContain("segredo");
  });

  it("trunca mensagem e pilha", () => {
    const e = new Error("x".repeat(1000));
    e.stack = "y".repeat(5000);
    const s = sanitizeError(e);
    expect(s.mensagem.length).toBeLessThanOrEqual(300);
    expect(s.pilha.length).toBeLessThanOrEqual(2000);
  });

  it("limpa rotas e origens", () => {
    expect(sanitizeRoute("#/casal/ana-e-bruno?senha=abc", "/")).toBe("/casal/ana-e-bruno");
    expect(sanitizeSource("https://site/app.js?token=abc#x")).toBe("https://site/app.js");
  });
});

import { beforeEach, describe, expect, it } from "vitest";
import { LocalDataService } from "./localDataService";
import { DEMO_USER_EMAIL, DEMO_USER_PASSWORD, DEMO_WEDDING_SLUG } from "./demoSeed";

class MemoryStorage {
  private store = new Map<string, string>();
  getItem(k: string) { return this.store.has(k) ? this.store.get(k)! : null; }
  setItem(k: string, v: string) { this.store.set(k, String(v)); }
  removeItem(k: string) { this.store.delete(k); }
  clear() { this.store.clear(); }
}

beforeEach(() => {
  (globalThis as unknown as { window: unknown }).window = { localStorage: new MemoryStorage(), sessionStorage: new MemoryStorage() };
});

describe("Fase 5 no modo demonstração", () => {
  it("registra denúncia, ignora honeypot e permite moderação", async () => {
    const svc = new LocalDataService();
    const wedding = await svc.getWeddingBySlug(DEMO_WEDDING_SLUG);
    expect(wedding).not.toBeNull();
    const messages = await svc.getApprovedMessages(wedding!.id);
    expect(messages.length).toBeGreaterThan(0);
    const target = messages[0];

    await svc.submitReport({ tipo: "recado", alvo_id: target.id, motivo: "spam", website: "bot" });
    await svc.signIn(DEMO_USER_EMAIL, DEMO_USER_PASSWORD);
    expect(await svc.isPlatformAdmin()).toBe(true);
    let panel = await svc.getModerationPanel();
    expect(panel.denuncias.length).toBe(0);

    await svc.submitReport({ tipo: "recado", alvo_id: target.id, motivo: "conteudo_ofensivo", detalhes: "teste" });
    panel = await svc.getModerationPanel();
    expect(panel.denuncias.length).toBe(1);
    expect(panel.recados.some((r) => r.id === target.id)).toBe(true);

    await svc.moderatePlatformContent("recado", target.id, true, panel.denuncias[0].id);
    const after = await svc.getApprovedMessages(wedding!.id);
    expect(after.some((m) => m.id === target.id)).toBe(false);
    panel = await svc.getModerationPanel();
    expect(panel.denuncias[0].status).toBe("resolvida");
    expect(panel.log[0].acao).toBe("ocultar");

    await svc.moderatePlatformContent("recado", target.id, false);
    panel = await svc.getModerationPanel();
    expect(panel.recados.find((r) => r.id === target.id)?.oculto_plataforma).toBe(false);
  });

  it("oculta site denunciado", async () => {
    const svc = new LocalDataService();
    const wedding = await svc.getWeddingBySlug(DEMO_WEDDING_SLUG);
    await svc.signIn(DEMO_USER_EMAIL, DEMO_USER_PASSWORD);
    await svc.submitReport({ tipo: "casamento", alvo_id: wedding!.id, motivo: "fraude" });
    await svc.moderatePlatformContent("casamento", wedding!.id, true);
    expect(await svc.getWeddingBySlug(DEMO_WEDDING_SLUG)).toBeNull();
  });

  it("exclui a conta e os dados do casamento somente com confirmação", async () => {
    const svc = new LocalDataService();
    const user = await svc.signIn(DEMO_USER_EMAIL, DEMO_USER_PASSWORD);
    await expect(svc.deleteMyAccount("nao")).rejects.toThrow(/EXCLUIR/);
    await svc.deleteMyAccount("EXCLUIR");
    expect(await svc.getCurrentUser()).toBeNull();
    expect(await svc.getMyWeddings(user.id)).toHaveLength(0);
    expect(await svc.getWeddingBySlug(DEMO_WEDDING_SLUG)).toBeNull();
  });

  it("informa uso do plano", async () => {
    const svc = new LocalDataService();
    const usage = await svc.getPlatformUsage();
    expect(usage.banco_limite_bytes).toBe(500 * 1024 * 1024);
    expect(usage.casamentos).toBeGreaterThan(0);
    expect(await svc.checkBackendHealth()).toBe(true);
  });
});

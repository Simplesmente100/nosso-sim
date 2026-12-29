import { beforeEach, describe, expect, it } from "vitest";
import { DEMO_USER_EMAIL, DEMO_USER_PASSWORD, DEMO_WEDDING_ID, DEMO_WEDDING_SLUG } from "./demoSeed";
import { LocalDataService, resetDemoData } from "./localDataService";

describe("Fase 4 — LocalDataService", () => {
  let service: LocalDataService;

  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, "window", {
      value: {
        localStorage: {
          getItem: (k: string) => store.get(k) ?? null,
          setItem: (k: string, v: string) => store.set(k, v),
          removeItem: (k: string) => store.delete(k),
        },
      },
      configurable: true,
    });
    resetDemoData();
    service = new LocalDataService();
  });

  it("gerencia linha do tempo, gravata digital e álbum colaborativo com moderação e respeito à senha", async () => {
    await service.signIn(DEMO_USER_EMAIL, DEMO_USER_PASSWORD);

    // Linha do tempo
    const tlItem = await service.saveTimelineItem(DEMO_WEDDING_ID, {
      hora: "22:30",
      titulo: "Lanche da Madrugada",
      descricao: "Mini hambúrgueres na pista",
      local: "Salão Principal",
      icone: "utensils",
      ordem: 99,
    });
    expect(tlItem.titulo).toBe("Lanche da Madrugada");

    // Proteger site com senha e deslogar para simular convidado anônimo
    await service.setWeddingPassword(DEMO_WEDDING_ID, "festa2027");
    await service.signOut();

    // Convidado sem senha deve falhar no envio de foto e gravata
    await expect(
      service.submitGuestPhoto(DEMO_WEDDING_ID, {
        nome_convidado: "João",
        dataUrl: "data:image/jpeg;base64,/9j/4AAQ",
        sizeBytes: 5000,
      })
    ).rejects.toThrow("Senha do site inválida");

    await expect(
      service.submitGravataContribution(DEMO_WEDDING_ID, {
        nome_convidado: "João",
        valor: 50,
      })
    ).rejects.toThrow("Senha do site inválida");

    // Com senha correta deve criar foto como pendente (não aparece no bundle público até aprovar)
    const sentPhoto = await service.submitGuestPhoto(
      DEMO_WEDDING_ID,
      {
        nome_convidado: "João",
        legenda: "Foto da pista!",
        dataUrl: "data:image/jpeg;base64,/9j/4AAQ",
        sizeBytes: 5000,
      },
      "festa2027"
    );
    expect(sentPhoto.status).toBe("pendente");

    const bundleBefore = await service.unlockWedding(DEMO_WEDDING_SLUG, "festa2027");
    expect(bundleBefore?.fotos_convidados.some((f) => f.id === sentPhoto.id)).toBe(false);

    // Logar como casal para aprovar foto -> passa a aparecer no bundle público
    await service.signIn(DEMO_USER_EMAIL, DEMO_USER_PASSWORD);
    await service.updateGuestPhotoStatus(sentPhoto.id, "aprovado");
    const bundleAfter = await service.unlockWedding(DEMO_WEDDING_SLUG, "festa2027");
    expect(bundleAfter?.fotos_convidados.some((f) => f.id === sentPhoto.id)).toBe(true);

    // Gravata com senha correta
    await service.signOut();
    const grav = await service.submitGravataContribution(
      DEMO_WEDDING_ID,
      { nome_convidado: "Maria", valor: 100, mensagem: "Felicidades!" },
      "festa2027"
    );
    expect(grav.status).toBe("informado");

    await service.signIn(DEMO_USER_EMAIL, DEMO_USER_PASSWORD);
    await service.updateGravataStatus(grav.id, "confirmado");

    // Exportação completa
    const fullExport = await service.buildFullWeddingExport(DEMO_WEDDING_ID);
    expect(fullExport.linha_tempo.some((t) => t.id === tlItem.id)).toBe(true);
    expect(fullExport.gravata_contribuicoes.some((g) => g.id === grav.id && g.status === "confirmado")).toBe(true);
  });

  it("lista fornecedores de exemplo e permite cadastrar e avaliar quando autenticado", async () => {
    const initial = await service.getVendors();
    expect(initial.length).toBeGreaterThanOrEqual(8);
    expect(initial.every((v) => v.eh_exemplo)).toBe(true);

    await service.signIn(DEMO_USER_EMAIL, DEMO_USER_PASSWORD);
    const created = await service.addVendor({
      nome: "Espaço Teste",
      categoria: "espaco",
      cidade: "Fortaleza",
      estado: "CE",
      faixa_preco: "$$",
      descricao: "Teste",
      site_url: "",
      whatsapp: "",
      instagram: "",
      foto_url: "",
    });
    expect(created.eh_exemplo).toBe(false);

    const rev = await service.addVendorReview(created.id, {
      autor_nome: "Ana",
      nota: 5,
      comentario: "Excelente!",
    });
    expect(rev.nota).toBe(5);
  });
});

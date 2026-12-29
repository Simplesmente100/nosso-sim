import { beforeEach, describe, expect, it } from "vitest";
import { DEMO_USER_EMAIL, DEMO_USER_PASSWORD, DEMO_WEDDING_ID, DEMO_WEDDING_SLUG } from "./demoSeed";
import { LocalDataService, resetDemoData } from "./localDataService";

// Mock minimal localStorage for Vitest Node environment
const mem = new Map<string, string>();
Object.defineProperty(globalThis, "window", {
  value: {
    localStorage: {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => mem.set(k, v),
      removeItem: (k: string) => mem.delete(k)
    }
  },
  configurable: true
});

describe("LocalDataService — Fase 2", () => {
  let svc: LocalDataService;

  beforeEach(() => {
    mem.clear();
    resetDemoData();
    svc = new LocalDataService();
  });

  it("protege site com senha e só desbloqueia com a senha correta", async () => {
    await svc.signIn(DEMO_USER_EMAIL, DEMO_USER_PASSWORD);
    await svc.setWeddingPassword(DEMO_WEDDING_ID, "amor2027");
    await svc.signOut();

    // Visitante anônimo não consegue ler diretamente
    expect(await svc.getWeddingBySlug(DEMO_WEDDING_SLUG)).toBeNull();

    // Status mínimo mostra apenas que existe e exige senha
    const status = await svc.getWeddingAccessStatus(DEMO_WEDDING_SLUG);
    expect(status.existe).toBe(true);
    expect(status.protegido_senha).toBe(true);

    // Senha errada falha
    expect(await svc.unlockWedding(DEMO_WEDDING_SLUG, "errada")).toBeNull();

    // Senha certa retorna pacote completo
    const bundle = await svc.unlockWedding(DEMO_WEDDING_SLUG, "amor2027");
    expect(bundle).not.toBeNull();
    expect(bundle?.casamento.slug).toBe(DEMO_WEDDING_SLUG);
    expect(bundle?.padrinhos.length).toBeGreaterThan(0);

    // Busca pública não vaza capa de site protegido
    const results = await svc.searchPublishedWeddings("Ana");
    expect(results[0].protegido_senha).toBe(true);
    expect(results[0].capa_url).toBe("");
  });

  it("impõe RSVP fechado, limite de acompanhantes e campos personalizados", async () => {
    await svc.signIn(DEMO_USER_EMAIL, DEMO_USER_PASSWORD);
    await svc.updateWedding(DEMO_WEDDING_ID, { rsvp_fechado: true });
    const guest = await svc.saveGuest(DEMO_WEDDING_ID, {
      nome: "Tio Roberto",
      familia_grupo: "Família",
      telefone: "85999998888",
      email: "",
      max_pessoas: 2,
      codigo: "ROB2"
    });
    await svc.signOut();

    // Sem convidado_id deve falhar
    await expect(
      svc.submitRsvp(DEMO_WEDDING_ID, {
        nome: "Intruso",
        vai_comparecer: true,
        adultos: 1,
        criancas: 0,
        contato: "",
        observacoes: ""
      })
    ).rejects.toThrow(/fechada/i);

    // Acima do limite max_pessoas deve falhar
    await expect(
      svc.submitRsvp(DEMO_WEDDING_ID, {
        nome: "Tio Roberto",
        vai_comparecer: true,
        adultos: 3,
        criancas: 0,
        contato: "",
        observacoes: "",
        convidado_id: guest.id
      })
    ).rejects.toThrow(/limite/i);

    // Dentro do limite funciona e atualiza status do convidado
    const rsvp = await svc.submitRsvp(DEMO_WEDDING_ID, {
      nome: "Tio Roberto",
      vai_comparecer: true,
      adultos: 2,
      criancas: 0,
      contato: "85999998888",
      observacoes: "",
      convidado_id: guest.id,
      respostas_extras: { transporte: "Sim" }
    });
    expect(rsvp.respostas_extras.transporte).toBe("Sim");

    const updatedGuests = await svc.getGuests(DEMO_WEDDING_ID);
    expect(updatedGuests.find((g) => g.id === guest.id)?.status).toBe("confirmado");
  });

  it("suporta registro manual de contribuição, agradecimento e lojas externas", async () => {
    const manual = await svc.addManualContribution({
      casamento_id: DEMO_WEDDING_ID,
      presente_id: null,
      nome_presente: "Envelope na festa",
      nome_convidado: "Prima Júlia",
      valor: 400,
      cotas: 1,
      mensagem: "Felicidades!",
      contato_convidado: "(85) 98888-0000",
      status: "confirmado"
    });
    expect(manual.status).toBe("confirmado");

    const thanked = await svc.markContributionThanked(manual.id, true);
    expect(thanked.agradecido_em).toBeTruthy();

    const store = await svc.saveExternalStore(DEMO_WEDDING_ID, {
      nome_loja: "Fast Shop",
      url: "https://www.fastshop.com.br",
      descricao: "Eletros",
      ordem: 3
    });
    const stores = await svc.getExternalStores(DEMO_WEDDING_ID);
    expect(stores.some((s) => s.id === store.id)).toBe(true);
  });
});

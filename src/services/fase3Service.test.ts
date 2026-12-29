import { beforeEach, describe, expect, it } from "vitest";
import { DEMO_WEDDING_ID, DEMO_WEDDING_SLUG } from "./demoSeed";
import { LocalDataService } from "./localDataService";

describe("LocalDataService — Fase 3 (Planejamento & Equipe)", () => {
  let service: LocalDataService;

  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, "window", {
      value: {
        localStorage: {
          getItem: (k: string) => store.get(k) ?? null,
          setItem: (k: string, v: string) => store.set(k, v),
          removeItem: (k: string) => store.delete(k)
        }
      },
      configurable: true
    });
    service = new LocalDataService();
  });

  it("gera checklist, cria item de orçamento, registra visitas e vota em enquete", async () => {
    const seeded = await service.seedDefaultChecklist(DEMO_WEDDING_ID, "2027-06-19");
    expect(seeded.length).toBeGreaterThan(10);

    const budgetItem = await service.saveBudgetItem(DEMO_WEDDING_ID, {
      categoria: "Música & DJ",
      descricao: "Banda da recepção",
      fornecedor: "Banda Ao Vivo",
      valor_previsto: 5000,
      valor_contratado: 4800,
      valor_pago: 1000,
      vencimento: "2027-04-01",
      status: "parcial",
      notas: ""
    });
    expect(budgetItem.id).toBeTruthy();

    const totalVisits = await service.recordVisit(DEMO_WEDDING_ID, "presentes");
    expect(totalVisits).toBeGreaterThan(0);

    const poll = await service.savePoll(DEMO_WEDDING_ID, {
      pergunta: "Qual drink não pode faltar?",
      opcoes: [
        { id: "o1", texto: "Gin tônica" },
        { id: "o2", texto: "Caipirinha" }
      ],
      ativa: true,
      ordem: 5
    });
    const vote = await service.votePoll(DEMO_WEDDING_ID, poll.id, "o1", "Mariana");
    expect(vote.opcao_id).toBe("o1");

    const bundle = await service.unlockWedding(DEMO_WEDDING_SLUG, "");
    expect(bundle?.enquetes.some((p) => p.id === poll.id)).toBe(true);
    expect(bundle?.enquete_votos.some((v) => v.id === vote.id)).toBe(true);
  });

  it("importa lista de Chá de Panela e registra contribuição com valor extra", async () => {
    const added = await service.addPresetGifts(DEMO_WEDDING_ID, "cha-de-panela");
    expect(added.length).toBe(4);
    expect(added[0].lista).toBe("Chá de Panela");

    const contrib = await service.submitContribution({
      casamento_id: DEMO_WEDDING_ID,
      presente_id: added[0].id,
      nome_presente: added[0].nome,
      nome_convidado: "Tia Rosa",
      valor: added[0].valor,
      valor_extra: 25,
      cotas: 1,
      mensagem: "Felicidades!"
    });
    expect(contrib.valor_extra).toBe(25);
  });

  it("convida assessoria por e-mail e libera acesso ao casamento ao aceitar", async () => {
    const invite = await service.inviteMember(DEMO_WEDDING_ID, {
      email: "assessoria@teste.com",
      nome: "Carla Cerimonial",
      papel: "assessoria"
    });
    expect(invite.status).toBe("pendente");

    const newUser = await service.signUp("assessoria@teste.com", "senha123", "Carla Cerimonial");
    const pending = await service.getMyPendingInvites();
    expect(pending).toHaveLength(1);

    const acceptedWeddingId = await service.acceptMemberInvite(pending[0].id);
    expect(acceptedWeddingId).toBe(DEMO_WEDDING_ID);

    const weddings = await service.getMyWeddings(newUser.id);
    expect(weddings.some((w) => w.id === DEMO_WEDDING_ID)).toBe(true);
  });
});

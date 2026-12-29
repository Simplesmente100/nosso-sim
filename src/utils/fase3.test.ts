import { describe, expect, it } from "vitest";
import type { BudgetItem, Poll, PollVote } from "../types/wedding";
import {
  buildDashboardNotifications,
  buildDefaultChecklistTasks,
  calculateBudgetSummary,
  calculateBuffetQuantities,
  calculatePollResults,
  calculateWeddingCostEstimate,
  canManageTeam,
  computeDueDate,
  exportBudgetToCsv
} from "./planning";
import { describeWmoCode } from "./weather";

describe("Fase 3 — Checklist & datas automáticas", () => {
  it("calcula prazos corretamente a partir da data do casamento", () => {
    expect(computeDueDate("2027-06-19", 12)).toBe("2026-06-19");
    expect(computeDueDate("2027-06-19", 6)).toBe("2026-12-19");
    expect(computeDueDate("2027-03-31", 1)).toBe("2027-02-28"); // clamp mês curto
    expect(computeDueDate("2027-06-19", 0)).toBe("2027-06-12"); // reta final = 7 dias antes
    expect(computeDueDate("invalido", 6)).toBeNull();
  });

  it("gera cronograma padrão com 24 tarefas ordenadas e prazos preenchidos", () => {
    const tasks = buildDefaultChecklistTasks("2027-10-16");
    expect(tasks.length).toBe(24);
    expect(tasks[0].meses_antes).toBe(12);
    expect(tasks[0].prazo).toBe("2026-10-16");
    expect(tasks[tasks.length - 1].meses_antes).toBe(0);
    expect(tasks[tasks.length - 1].prazo).toBe("2027-10-09");
  });
});

describe("Fase 3 — Orçamento & Exportação CSV", () => {
  const sampleItems: BudgetItem[] = [
    {
      id: "1",
      casamento_id: "w1",
      categoria: "Buffet & Bebidas",
      descricao: "Jantar",
      fornecedor: "Buffet A",
      valor_previsto: 20000,
      valor_contratado: 22000,
      valor_pago: 10000,
      vencimento: "2027-05-01",
      status: "parcial",
      notas: "",
      criado_em: "2026-12-01T00:00:00Z"
    },
    {
      id: "2",
      casamento_id: "w1",
      categoria: "Fotografia & Vídeo",
      descricao: "Foto",
      fornecedor: "Studio B",
      valor_previsto: 8000,
      valor_contratado: 8000,
      valor_pago: 8000,
      vencimento: null,
      status: "pago",
      notas: "",
      criado_em: "2026-12-02T00:00:00Z"
    }
  ];

  it("calcula previsto, contratado, pago, saldo, reserva e valor mensal", () => {
    const now = new Date(2026, 11, 29); // 2026-12-29
    const summary = calculateBudgetSummary(sampleItems, 40000, 10, "2027-06-29", now);
    expect(summary.previsto).toBe(28000);
    expect(summary.contratado).toBe(30000);
    expect(summary.pago).toBe(18000);
    expect(summary.saldoAPagar).toBe(12000);
    expect(summary.reservaSugerida).toBe(3000);
    expect(summary.totalComReserva).toBe(33000);
    expect(summary.diferencaMeta).toBe(7000);
    expect(summary.mesesRestantes).toBe(6);
    expect(summary.guardarPorMes).toBe(Math.ceil((33000 - 18000) / 6));
    expect(summary.porCategoria).toHaveLength(2);
    expect(summary.porCategoria[0].categoria).toBe("Buffet & Bebidas");
  });

  it("exporta orçamento para CSV com BOM UTF-8 e separador ponto-e-vírgula", () => {
    const csv = exportBudgetToCsv(sampleItems);
    expect(csv.startsWith("\uFEFFCategoria;Descrição;Fornecedor")).toBe(true);
    expect(csv).toContain("Buffet & Bebidas;Jantar;Buffet A;20000.00;22000.00;10000.00;12000.00");
  });
});

describe("Fase 3 — Calculadoras de Custos e Comidas/Bebidas", () => {
  it("estima custos proporcionalmente a convidados, região e estilo", () => {
    const intimista = calculateWeddingCostEstimate({
      convidados: 60,
      regiao: "interior",
      estilo: "intimista"
    });
    const luxo = calculateWeddingCostEstimate({
      convidados: 200,
      regiao: "sudeste_capital",
      estilo: "luxo"
    });
    expect(intimista.total).toBeGreaterThan(0);
    expect(luxo.total).toBeGreaterThan(intimista.total * 4);
    expect(intimista.linhas.length).toBe(9);
    expect(intimista.reservaSugerida).toBe(Math.round(intimista.total * 0.1));
  });

  it("calcula quantidades de buffet e omite álcool quando perfil é sem_alcool", () => {
    const comAlcool = calculateBuffetQuantities({
      convidados: 100,
      duracaoHoras: 6,
      estilo: "jantar",
      perfilBebida: "moderado"
    });
    const semAlcool = calculateBuffetQuantities({
      convidados: 100,
      duracaoHoras: 6,
      estilo: "jantar",
      perfilBebida: "sem_alcool"
    });
    expect(comAlcool.some((i) => i.nome.includes("Cerveja"))).toBe(true);
    expect(semAlcool.some((i) => i.nome.includes("Cerveja"))).toBe(false);
    const docinhos = comAlcool.find((i) => i.nome === "Docinhos finos");
    expect(docinhos?.quantidade).toBe(600);
  });
});

describe("Fase 3 — Enquetes, Papéis, Notificações e Clima", () => {
  it("calcula votos e percentuais de enquete corretamente", () => {
    const poll: Poll = {
      id: "p1",
      casamento_id: "w1",
      pergunta: "Lua de mel?",
      opcoes: [
        { id: "a", texto: "Praia" },
        { id: "b", texto: "Serra" }
      ],
      ativa: true,
      ordem: 1,
      criado_em: "2026-12-29T00:00:00Z"
    };
    const votes: PollVote[] = [
      { id: "v1", enquete_id: "p1", casamento_id: "w1", opcao_id: "a", nome_convidado: "Ana", criado_em: "2026-12-29T01:00:00Z" },
      { id: "v2", enquete_id: "p1", casamento_id: "w1", opcao_id: "a", nome_convidado: "Bia", criado_em: "2026-12-29T02:00:00Z" },
      { id: "v3", enquete_id: "p1", casamento_id: "w1", opcao_id: "b", nome_convidado: "Leo", criado_em: "2026-12-29T03:00:00Z" }
    ];
    const res = calculatePollResults(poll, votes);
    expect(res.totalVotos).toBe(3);
    expect(res.opcoes[0].votos).toBe(2);
    expect(res.opcoes[0].percentual).toBe(67);
    expect(res.opcoes[1].percentual).toBe(33);
  });

  it("valida permissões de gestão de equipe por papel", () => {
    expect(canManageTeam("editor", true)).toBe(true);
    expect(canManageTeam("casal", false)).toBe(true);
    expect(canManageTeam("parceiro", false)).toBe(true);
    expect(canManageTeam("assessoria", false)).toBe(false);
    expect(canManageTeam("editor", false)).toBe(false);
  });

  it("ordena notificações e conta não lidas corretamente", () => {
    const { items, unreadCount } = buildDashboardNotifications({
      rsvps: [
        {
          id: "r1",
          casamento_id: "w1",
          nome: "Carla",
          vai_comparecer: true,
          adultos: 2,
          criancas: 0,
          contato: "",
          observacoes: "",
          respostas_extras: {},
          criado_em: "2026-12-29T10:00:00Z"
        }
      ],
      messages: [
        {
          id: "m1",
          casamento_id: "w1",
          nome: "João",
          mensagem: "Parabéns!",
          status: "pendente",
          criado_em: "2026-12-28T10:00:00Z"
        }
      ],
      contributions: [],
      votes: [],
      polls: [],
      readAt: "2026-12-29T00:00:00Z"
    });
    expect(items).toHaveLength(2);
    expect(items[0].tipo).toBe("rsvp");
    expect(unreadCount).toBe(1);
  });

  it("descreve códigos WMO do Open-Meteo em português", () => {
    expect(describeWmoCode(0).icone).toBe("sol");
    expect(describeWmoCode(61).icone).toBe("chuva");
    expect(describeWmoCode(95).icone).toBe("tempestade");
  });
});

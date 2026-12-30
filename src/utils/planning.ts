import { neutralizeCsvFormula } from "./csvSafe";
import type {
  BudgetItem,
  ChecklistTask,
  DashboardNotification,
  GiftContribution,
  GuestMessage,
  MemberRole,
  Poll,
  PollVote,
  RsvpResponse
} from "../types/wedding";

export interface ChecklistTemplateItem {
  titulo: string;
  categoria: string;
  meses_antes: number;
  responsavel: string;
  notas: string;
}

export const CHECKLIST_CATEGORIES = [
  "Planejamento",
  "Local & Buffet",
  "Cerimônia & Documentação",
  "Fotografia & Vídeo",
  "Decoração & Flores",
  "Música & Festa",
  "Trajes & Beleza",
  "Convites & Lista",
  "Lua de Mel"
] as const;

export const DEFAULT_CHECKLIST_TEMPLATES: ChecklistTemplateItem[] = [
  { titulo: "Definir orçamento geral e reserva de emergência", categoria: "Planejamento", meses_antes: 12, responsavel: "Casal", notas: "Usar o planejador de orçamento para definir a meta mensal." },
  { titulo: "Montar primeira versão da lista de convidados", categoria: "Convites & Lista", meses_antes: 12, responsavel: "Casal", notas: "Separar por família/grupo para estimar o tamanho da festa." },
  { titulo: "Escolher data e estilo do casamento", categoria: "Planejamento", meses_antes: 12, responsavel: "Casal", notas: "Definir período (dia/noite), cidade e estilo." },
  { titulo: "Pesquisar e contratar assessoria/cerimonial", categoria: "Planejamento", meses_antes: 11, responsavel: "Casal", notas: "Você pode convidar a assessoria como administradora no painel." },
  { titulo: "Visitar e reservar o espaço da cerimônia e da festa", categoria: "Local & Buffet", meses_antes: 10, responsavel: "Casal", notas: "Conferir capacidade, plano B para chuva e horários." },
  { titulo: "Contratar buffet e serviço de bebidas", categoria: "Local & Buffet", meses_antes: 9, responsavel: "Casal", notas: "Use a calculadora de comidas e bebidas para conferir quantidades." },
  { titulo: "Contratar fotografia e filmagem", categoria: "Fotografia & Vídeo", meses_antes: 9, responsavel: "Casal", notas: "Incluir ensaio pré-wedding no contrato se desejado." },
  { titulo: "Escolher e convidar padrinhos, madrinhas e pajens", categoria: "Convites & Lista", meses_antes: 8, responsavel: "Casal", notas: "Cadastrar na página de padrinhos do site." },
  { titulo: "Contratar decoração, flores e iluminação", categoria: "Decoração & Flores", meses_antes: 8, responsavel: "Assessoria", notas: "Alinhar paleta de cores com o tema do site." },
  { titulo: "Contratar música da cerimônia, banda ou DJ", categoria: "Música & Festa", meses_antes: 7, responsavel: "Casal", notas: "Criar enquete no site para os convidados sugerirem músicas." },
  { titulo: "Enviar Save the Date digital", categoria: "Convites & Lista", meses_antes: 6, responsavel: "Casal", notas: "Gerar imagem pronta no Editor de Convites do painel." },
  { titulo: "Escolher vestido, terno e acessórios", categoria: "Trajes & Beleza", meses_antes: 6, responsavel: "Casal", notas: "Agendar provas com antecedência." },
  { titulo: "Reservar cabelo, maquiagem e dia dos noivos", categoria: "Trajes & Beleza", meses_antes: 6, responsavel: "Casal", notas: "Incluir teste de beleza 1 a 2 meses antes." },
  { titulo: "Contratar bolo, doces finos e bem-casados", categoria: "Local & Buffet", meses_antes: 5, responsavel: "Assessoria", notas: "Agendar degustação e conferir quantidades." },
  { titulo: "Publicar site do casal e lista de presentes", categoria: "Convites & Lista", meses_antes: 5, responsavel: "Casal", notas: "Configurar chave PIX, fotos, história e listas extras." },
  { titulo: "Planejar e reservar a Lua de Mel", categoria: "Lua de Mel", meses_antes: 5, responsavel: "Casal", notas: "Verificar passaportes, vistos e vacinas." },
  { titulo: "Organizar Chá de Panela ou Chá Bar", categoria: "Planejamento", meses_antes: 3, responsavel: "Padrinhos", notas: "Cadastrar evento pré-casamento e lista específica no painel." },
  { titulo: "Dar entrada na documentação do casamento civil", categoria: "Cerimônia & Documentação", meses_antes: 3, responsavel: "Casal", notas: "A habilitação no cartório costuma valer por 90 dias." },
  { titulo: "Entregar convites oficiais e ativar RSVP", categoria: "Convites & Lista", meses_antes: 2, responsavel: "Casal", notas: "Enviar convite digital com QR Code do site." },
  { titulo: "Fazer degustação final e definir cardápio", categoria: "Local & Buffet", meses_antes: 2, responsavel: "Casal", notas: "Considerar restrições alimentares informadas no RSVP." },
  { titulo: "Realizar prova final dos trajes e teste de beleza", categoria: "Trajes & Beleza", meses_antes: 1, responsavel: "Casal", notas: "Levar sapatos e acessórios para a prova final." },
  { titulo: "Fechar contagem final de convidados e mapa de mesas", categoria: "Convites & Lista", meses_antes: 1, responsavel: "Assessoria", notas: "Exportar confirmados em CSV no painel de RSVP." },
  { titulo: "Alinhar cronograma do dia com todos os fornecedores", categoria: "Planejamento", meses_antes: 0, responsavel: "Assessoria", notas: "Confirmar horários de montagem, som e entrega." },
  { titulo: "Conferir previsão do tempo e preparar kit emergência", categoria: "Planejamento", meses_antes: 0, responsavel: "Assessoria", notas: "Acompanhar previsão no site nos últimos 15 dias." }
];

export function computeDueDate(weddingDate: string, monthsBefore: number): string | null {
  if (!weddingDate || !/^\d{4}-\d{2}-\d{2}$/.test(weddingDate)) return null;
  const [y, m, d] = weddingDate.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(date.getTime())) return null;
  const targetMonth = date.getUTCMonth() - monthsBefore;
  const target = new Date(Date.UTC(date.getUTCFullYear(), targetMonth, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  if (monthsBefore === 0) {
    target.setUTCDate(Math.max(1, target.getUTCDate() - 7));
  }
  return target.toISOString().slice(0, 10);
}

export function buildDefaultChecklistTasks(
  weddingDate: string
): Array<Omit<ChecklistTask, "id" | "casamento_id" | "criado_em">> {
  return DEFAULT_CHECKLIST_TEMPLATES.map((tpl, idx) => ({
    titulo: tpl.titulo,
    categoria: tpl.categoria,
    meses_antes: tpl.meses_antes,
    prazo: computeDueDate(weddingDate, tpl.meses_antes),
    responsavel: tpl.responsavel,
    status: "pendente",
    notas: tpl.notas,
    ordem: idx + 1
  }));
}

export function formatMonthsBeforeLabel(months: number): string {
  if (months <= 0) return "Reta final (últimas semanas)";
  if (months === 1) return "1 mês antes";
  return `${months} meses antes`;
}

// ============================================================================
// Orçamento & Planejador Financeiro
// ============================================================================

export const BUDGET_CATEGORIES = [
  "Espaço & Cerimônia",
  "Buffet & Bebidas",
  "Decoração & Flores",
  "Fotografia & Vídeo",
  "Música & DJ",
  "Doces & Bolo",
  "Trajes & Beleza",
  "Assessoria",
  "Convites & Papelaria",
  "Lua de Mel",
  "Outros"
] as const;

export interface BudgetCategoryBreakdown {
  categoria: string;
  previsto: number;
  contratado: number;
  pago: number;
  saldo: number;
  percentualDoTotal: number;
}

export interface BudgetSummary {
  previsto: number;
  contratado: number;
  pago: number;
  saldoAPagar: number;
  reservaSugerida: number;
  totalComReserva: number;
  diferencaMeta: number;
  mesesRestantes: number;
  guardarPorMes: number;
  porCategoria: BudgetCategoryBreakdown[];
}

export function calculateMonthsUntilWedding(weddingDate: string, now: Date = new Date()): number {
  if (!weddingDate || !/^\d{4}-\d{2}-\d{2}$/.test(weddingDate)) return 1;
  const [y, m, d] = weddingDate.split("-").map(Number);
  const target = new Date(y, m - 1, d);
  const diffDays = (target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  if (diffDays <= 0) return 1;
  return Math.max(1, Math.ceil(diffDays / 30.4375));
}

export function calculateBudgetSummary(
  items: BudgetItem[],
  meta: number,
  reservaPct: number,
  weddingDate: string,
  now: Date = new Date()
): BudgetSummary {
  const safeReservaPct = Math.max(0, Math.min(50, Number.isFinite(reservaPct) ? reservaPct : 10));
  const byCat = new Map<string, { previsto: number; contratado: number; pago: number }>();

  let previsto = 0;
  let contratado = 0;
  let pago = 0;

  for (const item of items) {
    const p = Math.max(0, Number(item.valor_previsto) || 0);
    const c = Math.max(0, Number(item.valor_contratado) || 0);
    const pg = Math.max(0, Number(item.valor_pago) || 0);
    previsto += p;
    contratado += c;
    pago += pg;

    const cat = item.categoria || "Outros";
    const acc = byCat.get(cat) ?? { previsto: 0, contratado: 0, pago: 0 };
    acc.previsto += p;
    acc.contratado += c;
    acc.pago += pg;
    byCat.set(cat, acc);
  }

  const baseTotal = contratado > 0 ? Math.max(contratado, previsto) : previsto;
  const reservaSugerida = Math.round((baseTotal * safeReservaPct) / 100);
  const totalComReserva = baseTotal + reservaSugerida;
  const saldoAPagar = Math.max(0, (contratado > 0 ? contratado : previsto) - pago);
  const diferencaMeta = meta > 0 ? meta - totalComReserva : 0;
  const mesesRestantes = calculateMonthsUntilWedding(weddingDate, now);
  const restanteComReserva = Math.max(0, totalComReserva - pago);
  const guardarPorMes = Math.ceil(restanteComReserva / mesesRestantes);

  const denom = baseTotal > 0 ? baseTotal : 1;
  const porCategoria: BudgetCategoryBreakdown[] = Array.from(byCat.entries())
    .map(([categoria, v]) => {
      const ref = v.contratado > 0 ? v.contratado : v.previsto;
      return {
        categoria,
        previsto: v.previsto,
        contratado: v.contratado,
        pago: v.pago,
        saldo: Math.max(0, ref - v.pago),
        percentualDoTotal: Math.round((ref / denom) * 100)
      };
    })
    .sort((a, b) => Math.max(b.contratado, b.previsto) - Math.max(a.contratado, a.previsto));

  return {
    previsto,
    contratado,
    pago,
    saldoAPagar,
    reservaSugerida,
    totalComReserva,
    diferencaMeta,
    mesesRestantes,
    guardarPorMes,
    porCategoria
  };
}

export function exportBudgetToCsv(items: BudgetItem[]): string {
  const header = ["Categoria", "Descrição", "Fornecedor", "Previsto", "Contratado", "Pago", "Saldo", "Vencimento", "Status", "Notas"];
  const esc = (v: string | number | null | undefined) => {
    const s = neutralizeCsvFormula(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = items.map((i) => {
    const ref = i.valor_contratado > 0 ? i.valor_contratado : i.valor_previsto;
    const saldo = Math.max(0, ref - i.valor_pago);
    return [
      i.categoria,
      i.descricao,
      i.fornecedor,
      i.valor_previsto.toFixed(2),
      i.valor_contratado.toFixed(2),
      i.valor_pago.toFixed(2),
      saldo.toFixed(2),
      i.vencimento ?? "",
      i.status,
      i.notas
    ].map(esc).join(";");
  });
  return "\uFEFF" + [header.join(";"), ...rows].join("\n");
}

// ============================================================================
// Calculadora de Custos do Casamento
// ============================================================================

export type WeddingRegion = "sudeste_capital" | "sul_centro" | "nordeste_norte" | "interior";
export type WeddingStyle = "intimista" | "classico" | "sofisticado" | "luxo";

export interface CostCalculatorInput {
  convidados: number;
  regiao: WeddingRegion;
  estilo: WeddingStyle;
}

export interface CostEstimateLine {
  categoria: string;
  descricao: string;
  valor: number;
  percentual: number;
}

export interface CostEstimateResult {
  total: number;
  porConvidado: number;
  reservaSugerida: number;
  linhas: CostEstimateLine[];
}

const REGION_MULTIPLIER: Record<WeddingRegion, number> = {
  sudeste_capital: 1.2,
  sul_centro: 1.0,
  nordeste_norte: 0.9,
  interior: 0.82
};

const STYLE_PER_GUEST: Record<WeddingStyle, number> = {
  intimista: 320,
  classico: 520,
  sofisticado: 820,
  luxo: 1350
};

const COST_WEIGHTS: Array<{ categoria: string; descricao: string; peso: number }> = [
  { categoria: "Buffet & Bebidas", descricao: "Cardápio completo, bebidas e equipe de salão", peso: 0.34 },
  { categoria: "Espaço & Cerimônia", descricao: "Locação do local, mobiliário e estrutura", peso: 0.16 },
  { categoria: "Decoração & Flores", descricao: "Paisagismo, arranjos, buquê e iluminação cênica", peso: 0.13 },
  { categoria: "Fotografia & Vídeo", descricao: "Cobertura fotográfica, filme e álbum", peso: 0.09 },
  { categoria: "Música & DJ", descricao: "Som, iluminação da pista, DJ ou banda e cerimônia", peso: 0.07 },
  { categoria: "Trajes & Beleza", descricao: "Vestido, terno, cabelo e maquiagem", peso: 0.07 },
  { categoria: "Doces & Bolo", descricao: "Bolo, mesa de doces finos e bem-casados", peso: 0.05 },
  { categoria: "Assessoria", descricao: "Planejamento e cerimonial do dia", peso: 0.06 },
  { categoria: "Convites & Papelaria", descricao: "Convites, menus, tags e lembrancinhas", peso: 0.03 }
];

export function calculateWeddingCostEstimate(input: CostCalculatorInput): CostEstimateResult {
  const convidados = Math.max(10, Math.min(1000, Math.round(input.convidados || 100)));
  const mult = REGION_MULTIPLIER[input.regiao] ?? 1.0;
  const basePerGuest = STYLE_PER_GUEST[input.estilo] ?? 520;
  // Base fixed cost + per-guest variable cost
  const fixedBase = 6000 * mult;
  const rawTotal = Math.round((fixedBase + convidados * basePerGuest * mult) / 100) * 100;

  const linhas: CostEstimateLine[] = COST_WEIGHTS.map((w) => ({
    categoria: w.categoria,
    descricao: w.descricao,
    valor: Math.round((rawTotal * w.peso) / 50) * 50,
    percentual: Math.round(w.peso * 100)
  }));

  const total = linhas.reduce((acc, l) => acc + l.valor, 0);
  const reservaSugerida = Math.round(total * 0.1);

  return {
    total,
    porConvidado: Math.round(total / convidados),
    reservaSugerida,
    linhas
  };
}

// ============================================================================
// Calculadora de Comidas, Bebidas e Doces
// ============================================================================

export type BuffetStyle = "coquetel" | "jantar" | "churrasco" | "brunch";
export type DrinkProfile = "moderado" | "animado" | "sem_alcool";

export interface BuffetCalculatorInput {
  convidados: number;
  duracaoHoras: number;
  estilo: BuffetStyle;
  perfilBebida: DrinkProfile;
}

export interface BuffetQuantityItem {
  grupo: "Comidas" | "Doces & Bolo" | "Bebidas";
  nome: string;
  quantidade: number;
  unidade: string;
  observacao: string;
}

export function calculateBuffetQuantities(input: BuffetCalculatorInput): BuffetQuantityItem[] {
  const convidados = Math.max(10, Math.min(1500, Math.round(input.convidados || 100)));
  const horas = Math.max(2, Math.min(12, Math.round(input.duracaoHoras || 6)));
  const timeFactor = horas / 6;

  const salgadosPorPessoa =
    input.estilo === "coquetel" ? 18 : input.estilo === "brunch" ? 12 : input.estilo === "churrasco" ? 8 : 12;
  const pratoKgPorPessoa =
    input.estilo === "coquetel" ? 0.18 : input.estilo === "churrasco" ? 0.45 : input.estilo === "brunch" ? 0.25 : 0.35;

  const items: BuffetQuantityItem[] = [
    {
      grupo: "Comidas",
      nome: input.estilo === "brunch" ? "Salgados, pães e finger foods" : "Salgados e entradas",
      quantidade: Math.ceil(convidados * salgadosPorPessoa * Math.max(0.85, timeFactor)),
      unidade: "unidades",
      observacao: `~${salgadosPorPessoa} por convidado`
    },
    {
      grupo: "Comidas",
      nome: input.estilo === "churrasco" ? "Carnes e acompanhamentos" : "Prato principal / refeição",
      quantidade: Math.ceil(convidados * pratoKgPorPessoa),
      unidade: "kg",
      observacao: `~${Math.round(pratoKgPorPessoa * 1000)}g por pessoa`
    },
    {
      grupo: "Doces & Bolo",
      nome: "Bolo de casamento",
      quantidade: Math.max(2, Math.ceil(convidados * 0.1)),
      unidade: "kg",
      observacao: "100g por convidado (cerca de 1 fatia generosa)"
    },
    {
      grupo: "Doces & Bolo",
      nome: "Docinhos finos",
      quantidade: Math.ceil(convidados * 6),
      unidade: "unidades",
      observacao: "Média de 6 docinhos por convidado"
    },
    {
      grupo: "Doces & Bolo",
      nome: "Bem-casados",
      quantidade: Math.ceil(convidados * 2),
      unidade: "unidades",
      observacao: "2 por convidado (para comer e levar)"
    },
    {
      grupo: "Bebidas",
      nome: "Água mineral (com e sem gás)",
      quantidade: Math.ceil(convidados * 0.6 * timeFactor),
      unidade: "litros",
      observacao: "Aprox. 600ml por pessoa em 6h"
    },
    {
      grupo: "Bebidas",
      nome: "Refrigerantes e sucos",
      quantidade: Math.ceil(convidados * (input.perfilBebida === "sem_alcool" ? 1.1 : 0.65) * timeFactor),
      unidade: "litros",
      observacao: input.perfilBebida === "sem_alcool" ? "Reforçado para festa sem álcool" : "Inclui opções zero açúcar"
    }
  ];

  if (input.perfilBebida !== "sem_alcool") {
    const alcMult = input.perfilBebida === "animado" ? 1.35 : 1.0;
    items.push(
      {
        grupo: "Bebidas",
        nome: "Cerveja (garrafas 600ml)",
        quantidade: Math.ceil(convidados * 1.4 * alcMult * timeFactor),
        unidade: "garrafas",
        observacao: "Considerando ~60% dos convidados bebendo cerveja"
      },
      {
        grupo: "Bebidas",
        nome: "Espumante / Vinho (750ml)",
        quantidade: Math.ceil((convidados / 3) * alcMult),
        unidade: "garrafas",
        observacao: "1 garrafa a cada 3 convidados + brinde"
      },
      {
        grupo: "Bebidas",
        nome: "Destilados para drinks (1L)",
        quantidade: Math.max(2, Math.ceil((convidados / 18) * alcMult)),
        unidade: "garrafas",
        observacao: "Gin, vodka ou whisky para open bar"
      }
    );
  }

  items.push({
    grupo: "Bebidas",
    nome: "Gelo filtrado",
    quantidade: Math.ceil(convidados * 0.5 * timeFactor),
    unidade: "kg",
    observacao: "Para bebidas, baldes e bar de drinks"
  });

  return items;
}

// ============================================================================
// Enquetes
// ============================================================================

export interface PollOptionResult {
  id: string;
  texto: string;
  votos: number;
  percentual: number;
}

export interface PollResults {
  totalVotos: number;
  opcoes: PollOptionResult[];
}

export function calculatePollResults(poll: Poll, votes: PollVote[]): PollResults {
  const pollVotes = votes.filter((v) => v.enquete_id === poll.id);
  const counts = new Map<string, number>();
  for (const v of pollVotes) {
    counts.set(v.opcao_id, (counts.get(v.opcao_id) ?? 0) + 1);
  }
  const totalVotos = pollVotes.length;
  const opcoes: PollOptionResult[] = poll.opcoes.map((opt) => {
    const votos = counts.get(opt.id) ?? 0;
    const percentual = totalVotos > 0 ? Math.round((votos / totalVotos) * 100) : 0;
    return { id: opt.id, texto: opt.texto, votos, percentual };
  });
  return { totalVotos, opcoes };
}

// ============================================================================
// Múltiplos Administradores / Papéis
// ============================================================================

export const ROLE_LABELS: Record<MemberRole, string> = {
  casal: "Dono do site",
  parceiro: "Noivo(a) / Parceiro(a)",
  assessoria: "Assessoria / Cerimonial",
  editor: "Editor"
};

export const ROLE_DESCRIPTIONS: Record<MemberRole, string> = {
  casal: "Controle total do site, equipe e configurações.",
  parceiro: "Mesmo acesso de gestão do casal, incluindo convidar equipe.",
  assessoria: "Gerencia checklist, orçamento, convidados, eventos e conteúdo do site.",
  editor: "Edita páginas, fotos, recados e presentes do casamento."
};

export function canManageTeam(role: MemberRole | null | undefined, isOwner: boolean): boolean {
  if (isOwner) return true;
  return role === "casal" || role === "parceiro";
}

// ============================================================================
// Notificações unificadas do painel
// ============================================================================

export function buildDashboardNotifications(params: {
  rsvps: RsvpResponse[];
  messages: GuestMessage[];
  contributions: GiftContribution[];
  votes: PollVote[];
  polls: Poll[];
  readAt?: string | null;
}): { items: DashboardNotification[]; unreadCount: number } {
  const readTime = params.readAt ? new Date(params.readAt).getTime() : 0;
  const pollMap = new Map(params.polls.map((p) => [p.id, p.pergunta]));
  const items: DashboardNotification[] = [];

  for (const r of params.rsvps) {
    const ts = new Date(r.criado_em).getTime();
    items.push({
      id: `rsvp-${r.id}`,
      tipo: "rsvp",
      titulo: r.vai_comparecer ? `${r.nome} confirmou presença` : `${r.nome} avisou que não poderá ir`,
      descricao: r.vai_comparecer
        ? `${r.adultos} adulto(s)${r.criancas > 0 ? ` e ${r.criancas} criança(s)` : ""}`
        : "Resposta registrada na lista de RSVP",
      criado_em: r.criado_em,
      lida: ts <= readTime,
      link: "/painel/confirmacoes"
    });
  }

  for (const m of params.messages) {
    const ts = new Date(m.criado_em).getTime();
    items.push({
      id: `msg-${m.id}`,
      tipo: "recado",
      titulo: `Novo recado de ${m.nome}`,
      descricao: m.mensagem.slice(0, 90) + (m.mensagem.length > 90 ? "…" : ""),
      criado_em: m.criado_em,
      lida: ts <= readTime,
      link: "/painel/recados"
    });
  }

  for (const c of params.contributions) {
    const ts = new Date(c.criado_em).getTime();
    const totalVal = (Number(c.valor) || 0) + (Number(c.valor_extra) || 0);
    items.push({
      id: `gift-${c.id}`,
      tipo: "presente",
      titulo: `${c.nome_convidado} presenteou: ${c.nome_presente}`,
      descricao: `R$ ${totalVal.toFixed(2).replace(".", ",")} • Status: ${c.status}`,
      criado_em: c.criado_em,
      lida: ts <= readTime,
      link: "/painel/presentes"
    });
  }

  for (const v of params.votes.slice(0, 15)) {
    const ts = new Date(v.criado_em).getTime();
    items.push({
      id: `vote-${v.id}`,
      tipo: "enquete",
      titulo: `${v.nome_convidado || "Um convidado"} votou na enquete`,
      descricao: pollMap.get(v.enquete_id) ?? "Enquete do casamento",
      criado_em: v.criado_em,
      lida: ts <= readTime,
      link: "/painel/enquetes"
    });
  }

  items.sort((a, b) => new Date(b.criado_em).getTime() - new Date(a.criado_em).getTime());
  const unreadCount = items.filter((i) => !i.lida).length;
  return { items: items.slice(0, 30), unreadCount };
}

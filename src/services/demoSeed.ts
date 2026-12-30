import { DEMO_VENDOR_REVIEWS, DEMO_VENDORS, PRESET_TIMELINE_ITEMS } from "../data/demoVendors";
import { getThemePreset } from "../data/themes";
import type {
  ExternalStore,
  ExtraPage,
  GiftContribution,
  GiftItem,
  Guest,
  GuestMessage,
  Padrinho,
  Photo,
  RsvpResponse,
  UserProfile,
  Wedding,
  BudgetItem,
  ChecklistTask,
  MemberInvite,
  Poll,
  PollVote,
  SiteVisit,
  WeddingEvent,
  WeddingMember,
  TimelineItem,
  GuestPhoto,
  GravataContribution,
  Vendor,
  VendorReview
} from "../types/wedding";
import { buildDefaultChecklistTasks } from "../utils/planning";
import { DEFAULT_PAGES_CONFIG } from "../utils/pagesConfig";

import { DEMO_USER_ID as _DUID, DEMO_USER_EMAIL, DEMO_USER_PASSWORD, DEMO_WEDDING_SLUG } from "./demoConstants";
export const DEMO_USER_ID = _DUID;
export { DEMO_USER_EMAIL } from "./demoConstants";
export { DEMO_USER_PASSWORD } from "./demoConstants";
export const DEMO_WEDDING_ID = "demo-wedding-ana-bruno";
export { DEMO_WEDDING_SLUG } from "./demoConstants";

export interface LocalStoreState {
  users: Array<UserProfile & { password: string }>;
  sessionUserId: string | null;
  weddings: Wedding[];
  weddingPasswords: Record<string, string>;
  events: WeddingEvent[];
  photos: Photo[];
  padrinhos: Padrinho[];
  extraPages: ExtraPage[];
  guests: Guest[];
  externalStores: ExternalStore[];
  messages: GuestMessage[];
  rsvps: RsvpResponse[];
  gifts: GiftItem[];
  contributions: GiftContribution[];
  checklist: ChecklistTask[];
  budgetItems: BudgetItem[];
  polls: Poll[];
  pollVotes: PollVote[];
  visits: SiteVisit[];
  members: WeddingMember[];
  memberInvites: MemberInvite[];
  timelineItems: TimelineItem[];
  guestPhotos: GuestPhoto[];
  gravataContributions: GravataContribution[];
  vendors: Vendor[];
  vendorReviews: VendorReview[];
}

export function createInitialDemoState(): LocalStoreState {
  const theme = getThemePreset("classico");

  const wedding: Wedding = {
    id: DEMO_WEDDING_ID,
    owner_id: DEMO_USER_ID,
    slug: DEMO_WEDDING_SLUG,
    nome_1: "Ana Clara",
    nome_2: "Bruno",
    data: "2027-06-19",
    hora: "16:30",
    tema: theme.id,
    cores: { ...theme.cores },
    fontes: { ...theme.fontes },
    publicado: true,
    eh_exemplo: true,
    chave_pix: "ana.bruno@nossossim.demo",
    nome_recebedor_pix: "Ana Clara e Bruno",
    cidade_pix: "Fortaleza",
    capa_url: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1600&q=80",
    capa_tipo: "foto",
    capa_video_url: "",
    slideshow_ativo: false,
    musica_url: "",
    musica_titulo: "",
    videos: [
      {
        id: "demo-video-1",
        titulo: "Nosso Pré-Wedding ao Pôr do Sol",
        url: "https://www.youtube.com/watch?v=jfKfPfyJRdk",
        descricao: "Um pedacinho do ensaio que fizemos para celebrar a contagem regressiva."
      }
    ],
    paginas_config: DEFAULT_PAGES_CONFIG.map((p) => ({ ...p })),
    protegido_senha: false,
    rsvp_fechado: false,
    rsvp_campos_personalizados: [
      {
        id: "restricao_alimentar",
        label: "Possui alguma restrição alimentar?",
        tipo: "texto",
        obrigatorio: false
      },
      {
        id: "transporte",
        label: "Vai utilizar o transfer saindo do hotel?",
        tipo: "sim_nao",
        obrigatorio: false
      }
    ],
    mensagem_boas_vindas:
      "Estamos contando os dias para celebrar o nosso amor ao lado das pessoas que mais amamos. Aqui você encontra todos os detalhes do nosso grande dia!",
    historia_titulo: "De um café despretensioso ao nosso para sempre",
    historia_texto: [
      "Nos conhecemos em uma tarde chuvosa de sábado, em uma livraria no centro da cidade. O que começou como uma conversa sobre o mesmo livro virou horas de risadas em um café na esquina.",
      "",
      "Cinco anos, muitas viagens, dois cafés da manhã queimados e um pedido inesquecível ao pôr do sol depois, chegou a hora de reunir nossa família e nossos amigos para celebrar o nosso sim!"
    ].join("\n"),
    dress_code_titulo: "Passeio Completo / Esporte Fino",
    dress_code_texto:
      "A cerimônia será ao ar livre no fim da tarde. Sugerimos tons claros ou neutros, tecidos leves e sapatos confortáveis para o gramado.",
    dicas_texto:
      "Chegue com 20 minutos de antecedência para aproveitar o welcome drink. Haverá estacionamento com manobrista gratuito no local.",
    transmissao_url: "",
    transmissao_titulo: "Transmissão ao vivo da nossa cerimônia",
    transmissao_ativa: false,
    clima_cidade: "São Paulo",
    clima_ativo: true,
    notificacoes_email: "",
    notificacoes_lidas_em: null,
    orcamento_meta: 65000,
    orcamento_reserva_pct: 10,
    hospedagem_texto:
      "Reservamos tarifa especial no Hotel Praia Bela (a 10 minutos do espaço). Basta informar o código ANAEBRUNO na reserva.",
    criado_em: new Date().toISOString()
  };

  const events: WeddingEvent[] = [
    {
      id: "demo-evt-cerimonia",
      casamento_id: DEMO_WEDDING_ID,
      tipo: "cerimonia",
      nome: "Cerimônia ao Pôr do Sol",
      data: "2027-06-19",
      hora: "16:30",
      local: "Capela Jardim das Palmeiras",
      endereco: "Av. Beira Mar, 2400 — Meireles, Fortaleza - CE",
      mapa_url: "https://www.google.com/maps/search/?api=1&query=Av.+Beira+Mar+2400+Fortaleza+CE",
      lat: -3.7267,
      lng: -38.4936,
      dress_code: "Passeio Completo"
    },
    {
      id: "demo-evt-festa",
      casamento_id: DEMO_WEDDING_ID,
      tipo: "festa",
      nome: "Recepção & Festa",
      data: "2027-06-19",
      hora: "18:30",
      local: "Espaço Villa do Sol",
      endereco: "Rua das Dunas, 850 — Praia do Futuro, Fortaleza - CE",
      mapa_url: "https://www.google.com/maps/search/?api=1&query=Praia+do+Futuro+Fortaleza+CE",
      lat: -3.739,
      lng: -38.454,
      dress_code: "Passeio Completo"
    },
    {
      id: "demo-evt-cha",
      casamento_id: DEMO_WEDDING_ID,
      tipo: "cha_bar",
      nome: "Chá Bar dos Noivos",
      data: "2027-05-15",
      hora: "17:00",
      local: "Terraço do Botânico",
      endereco: "Rua Silva Jatahy, 420 — Meireles, Fortaleza - CE",
      mapa_url: "https://www.google.com/maps/search/?api=1&query=Meireles+Fortaleza+CE",
      dress_code: "Casual leve"
    }
  ];

  const photos: Photo[] = [
    {
      id: "demo-photo-1",
      casamento_id: DEMO_WEDDING_ID,
      url: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80",
      legenda: "Ensaio pré-wedding ao entardecer",
      ordem: 1
    },
    {
      id: "demo-photo-2",
      casamento_id: DEMO_WEDDING_ID,
      url: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1200&q=80",
      legenda: "O pedido que mudou tudo",
      ordem: 2
    },
    {
      id: "demo-photo-3",
      casamento_id: DEMO_WEDDING_ID,
      url: "https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=1200&q=80",
      legenda: "Nosso passeio favorito",
      ordem: 3
    },
    {
      id: "demo-photo-4",
      casamento_id: DEMO_WEDDING_ID,
      url: "https://images.unsplash.com/photo-1529634806980-85c3dd6d34ac?auto=format&fit=crop&w=1200&q=80",
      legenda: "Brindando aos próximos capítulos",
      ordem: 4
    }
  ];

  const padrinhos: Padrinho[] = [
    {
      id: "demo-pad-1",
      casamento_id: DEMO_WEDDING_ID,
      nome: "Mariana & Lucas",
      papel: "madrinha",
      lado: "noiva",
      foto_url: "https://images.unsplash.com/photo-1529636798458-92182e662485?auto=format&fit=crop&w=600&q=80",
      mensagem: "Amizade de infância que acompanhou cada capítulo da nossa história.",
      ordem: 1
    },
    {
      id: "demo-pad-2",
      casamento_id: DEMO_WEDDING_ID,
      nome: "Rafael & Camila",
      papel: "padrinho",
      lado: "noivo",
      foto_url: "https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=600&q=80",
      mensagem: "Parceiros de todas as horas e testemunhas do nosso amor.",
      ordem: 2
    },
    {
      id: "demo-pad-3",
      casamento_id: DEMO_WEDDING_ID,
      nome: "Dona Helena & Seu Carlos",
      papel: "homenagem",
      lado: "ambos",
      foto_url: "",
      mensagem: "Nossos maiores exemplos de carinho, parceria e família.",
      ordem: 3
    }
  ];

  const extraPages: ExtraPage[] = [
    {
      id: "demo-page-1",
      casamento_id: DEMO_WEDDING_ID,
      slug: "dicas-de-fortaleza",
      titulo: "Dicas de Fortaleza",
      conteudo: [
        "Para quem vem de fora aproveitar o fim de semana do casamento, separamos nossos lugares favoritos na cidade:",
        "",
        "• Passeio no fim de tarde pela Beira-Mar e Mercado dos Peixes.",
        "• Café da manhã especial no Dragão do Mar.",
        "• Praias tranquilas em Cumbuco e Praia do Futuro."
      ].join("\n"),
      imagem_url: "",
      visivel: true,
      ordem: 1
    }
  ];

  const guests: Guest[] = [
    {
      id: "demo-guest-1",
      casamento_id: DEMO_WEDDING_ID,
      nome: "Mariana e Lucas",
      familia_grupo: "Padrinhos",
      telefone: "(85) 99999-1111",
      email: "mariana@exemplo.com",
      max_pessoas: 2,
      codigo: "MARIANA",
      status: "confirmado",
      confirmacao_id: "demo-rsvp-1",
      criado_em: new Date(Date.now() - 86400000 * 6).toISOString()
    },
    {
      id: "demo-guest-2",
      casamento_id: DEMO_WEDDING_ID,
      nome: "Família Oliveira",
      familia_grupo: "Família da Noiva",
      telefone: "(85) 99999-2222",
      email: "oliveira@exemplo.com",
      max_pessoas: 4,
      codigo: "OLIVEIRA",
      status: "confirmado",
      confirmacao_id: "demo-rsvp-2",
      criado_em: new Date(Date.now() - 86400000 * 5).toISOString()
    },
    {
      id: "demo-guest-3",
      casamento_id: DEMO_WEDDING_ID,
      nome: "Carlos Eduardo & Sofia",
      familia_grupo: "Amigos da Faculdade",
      telefone: "(85) 99999-3333",
      email: "carlos@exemplo.com",
      max_pessoas: 2,
      codigo: "CARLOS",
      status: "pendente",
      confirmacao_id: null,
      criado_em: new Date(Date.now() - 86400000 * 2).toISOString()
    }
  ];

  const externalStores: ExternalStore[] = [
    {
      id: "demo-store-1",
      casamento_id: DEMO_WEDDING_ID,
      nome_loja: "Amazon Brasil",
      url: "https://www.amazon.com.br/wedding",
      descricao: "Lista com itens de cozinha e eletroportáteis.",
      ordem: 1
    },
    {
      id: "demo-store-2",
      casamento_id: DEMO_WEDDING_ID,
      nome_loja: "Camicado",
      url: "https://www.camicado.com.br/lista-de-casamento",
      descricao: "Aparelho de jantar, taças e decoração para a casa nova.",
      ordem: 2
    }
  ];

  const messages: GuestMessage[] = [
    {
      id: "demo-msg-1",
      casamento_id: DEMO_WEDDING_ID,
      nome: "Tia Helena",
      mensagem: "Que Deus abençoe infinitamente a união de vocês! Mal posso esperar para abraçar os dois no altar.",
      status: "aprovado",
      resposta: "Obrigado pelo carinho, tia! Vai ser lindo ter você lá.",
      criado_em: new Date(Date.now() - 86400000 * 5).toISOString()
    },
    {
      id: "demo-msg-2",
      casamento_id: DEMO_WEDDING_ID,
      nome: "Rafael & Camila",
      mensagem: "Casal mais querido! Já estamos com o traje separado e prontos para a pista de dança.",
      status: "aprovado",
      criado_em: new Date(Date.now() - 86400000 * 2).toISOString()
    },
    {
      id: "demo-msg-3",
      casamento_id: DEMO_WEDDING_ID,
      nome: "Pedro Henrique",
      mensagem: "Parabéns, amigos! Desejo uma vida inteira de cumplicidade e boas viagens.",
      status: "pendente",
      criado_em: new Date(Date.now() - 3600000 * 4).toISOString()
    }
  ];

  const rsvps: RsvpResponse[] = [
    {
      id: "demo-rsvp-1",
      casamento_id: DEMO_WEDDING_ID,
      nome: "Mariana e Lucas",
      vai_comparecer: true,
      adultos: 2,
      criancas: 0,
      contato: "(85) 99999-1111",
      observacoes: "Sem restrições alimentares.",
      convidado_id: "demo-guest-1",
      respostas_extras: { restricao_alimentar: "Nenhuma", transporte: "Sim" },
      criado_em: new Date(Date.now() - 86400000 * 3).toISOString()
    },
    {
      id: "demo-rsvp-2",
      casamento_id: DEMO_WEDDING_ID,
      nome: "Família Oliveira",
      vai_comparecer: true,
      adultos: 3,
      criancas: 1,
      contato: "(85) 99999-2222",
      observacoes: "Uma opção vegetariana, por favor.",
      convidado_id: "demo-guest-2",
      respostas_extras: { restricao_alimentar: "1 vegetariano", transporte: "Não" },
      criado_em: new Date(Date.now() - 86400000).toISOString()
    },
    {
      id: "demo-rsvp-3",
      casamento_id: DEMO_WEDDING_ID,
      nome: "Pedro Henrique",
      vai_comparecer: false,
      adultos: 0,
      criancas: 0,
      contato: "(85) 99999-5555",
      observacoes: "Estarei em viagem a trabalho, mas torcendo muito por vocês!",
      convidado_id: null,
      respostas_extras: {},
      criado_em: new Date(Date.now() - 3600000 * 12).toISOString()
    }
  ];

  const gifts: GiftItem[] = [
    {
      id: "demo-gift-1",
      casamento_id: DEMO_WEDDING_ID,
      lista: "Lua de Mel",
      nome: "Jantar romântico na lua de mel",
      descricao: "Um jantar especial à luz de velas para brindar a nova fase.",
      imagem: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=800&q=80",
      valor: 350,
      cotas_total: 1,
      cotas_vendidas: 0,
      ordem: 1
    },
    {
      id: "demo-gift-2",
      casamento_id: DEMO_WEDDING_ID,
      lista: "Lua de Mel",
      nome: "Cota das passagens aéreas",
      descricao: "Ajude o casal a decolar rumo à viagem dos sonhos!",
      imagem: "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=800&q=80",
      valor: 250,
      cotas_total: 10,
      cotas_vendidas: 2,
      ordem: 2
    },
    {
      id: "demo-gift-3",
      casamento_id: DEMO_WEDDING_ID,
      lista: "Casa Nova",
      nome: "Cafeteira espresso dos sonhos",
      descricao: "Para começar todas as manhãs da casa nova com café fresquinho.",
      imagem: "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=800&q=80",
      valor: 650,
      cotas_total: 1,
      cotas_vendidas: 0,
      ordem: 3
    },
    {
      id: "demo-gift-4",
      casamento_id: DEMO_WEDDING_ID,
      lista: "Cotas Divertidas",
      nome: "Primeira compra de supermercado",
      descricao: "Para não faltar nada na geladeira quando voltarmos da viagem.",
      imagem: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80",
      valor: 150,
      cotas_total: 4,
      cotas_vendidas: 1,
      ordem: 4
    },
    {
      id: "demo-gift-5",
      casamento_id: DEMO_WEDDING_ID,
      lista: "Lua de Mel",
      nome: "Passeio de barco ao pôr do sol",
      descricao: "Um passeio inesquecível pelo litoral na nossa lua de mel.",
      imagem: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80",
      valor: 420,
      cotas_total: 2,
      cotas_vendidas: 0,
      ordem: 5
    }
  ];

  const contributions: GiftContribution[] = [
    {
      id: "demo-contrib-1",
      casamento_id: DEMO_WEDDING_ID,
      presente_id: "demo-gift-2",
      nome_presente: "Cota das passagens aéreas",
      nome_convidado: "Tia Helena",
      valor: 500,
      cotas: 2,
      mensagem: "Boa viagem, queridos! Aproveitem cada segundo.",
      contato_convidado: "(85) 99999-4444",
      agradecido_em: null,
      status: "confirmado",
      criado_em: new Date(Date.now() - 86400000 * 4).toISOString()
    },
    {
      id: "demo-contrib-2",
      casamento_id: DEMO_WEDDING_ID,
      presente_id: "demo-gift-4",
      nome_presente: "Primeira compra de supermercado",
      nome_convidado: "Rafael & Camila",
      valor: 150,
      cotas: 1,
      mensagem: "Comprem bastante chocolate!",
      contato_convidado: "rafael@exemplo.com",
      agradecido_em: null,
      status: "informado",
      criado_em: new Date(Date.now() - 3600000 * 6).toISOString()
    }
  ];

  return {
    users: [
      {
        id: DEMO_USER_ID,
        email: DEMO_USER_EMAIL,
        nome: "Ana Clara & Bruno",
        password: DEMO_USER_PASSWORD,
        criado_em: new Date().toISOString()
      }
    ],
    sessionUserId: null,
    weddings: [wedding],
    weddingPasswords: {},
    events,
    photos,
    padrinhos,
    extraPages,
    guests,
    externalStores,
    messages,
    rsvps,
    gifts,
    contributions,
    checklist: buildDefaultChecklistTasks(wedding.data).slice(0, 8).map((t, i) => ({
      ...t,
      id: `demo-task-${i + 1}`,
      casamento_id: DEMO_WEDDING_ID,
      status: i < 2 ? "concluida" : i === 2 ? "em_andamento" : "pendente",
      criado_em: new Date().toISOString()
    })),
    budgetItems: [
      {
        id: "demo-budget-1",
        casamento_id: DEMO_WEDDING_ID,
        categoria: "Espaço & Cerimônia",
        descricao: "Locação da Fazenda Boa Vista",
        fornecedor: "Fazenda Boa Vista Eventos",
        valor_previsto: 15000,
        valor_contratado: 14500,
        valor_pago: 7250,
        vencimento: "2027-03-15",
        status: "parcial",
        notas: "50% na assinatura e 50% 60 dias antes.",
        criado_em: new Date().toISOString()
      },
      {
        id: "demo-budget-2",
        casamento_id: DEMO_WEDDING_ID,
        categoria: "Buffet & Bebidas",
        descricao: "Jantar completo + ilha gastronômica (120 convidados)",
        fornecedor: "Buffet Sabor & Arte",
        valor_previsto: 24000,
        valor_contratado: 23200,
        valor_pago: 5000,
        vencimento: "2027-05-01",
        status: "parcial",
        notas: "Degustação final agendada.",
        criado_em: new Date().toISOString()
      },
      {
        id: "demo-budget-3",
        casamento_id: DEMO_WEDDING_ID,
        categoria: "Fotografia & Vídeo",
        descricao: "Cobertura completa + ensaio pré-wedding",
        fornecedor: "Studio Luz Natural",
        valor_previsto: 7500,
        valor_contratado: 7500,
        valor_pago: 7500,
        vencimento: "2026-12-10",
        status: "pago",
        notas: "Quitado à vista com desconto.",
        criado_em: new Date().toISOString()
      }
    ],
    polls: [
      {
        id: "demo-poll-1",
        casamento_id: DEMO_WEDDING_ID,
        pergunta: "Qual música não pode faltar na pista de dança?",
        opcoes: [
          { id: "opt-1", texto: "Clássicos dos anos 90/2000" },
          { id: "opt-2", texto: "Sertanejo e pagode animado" },
          { id: "opt-3", texto: "Pop internacional e eletrônico" }
        ],
        ativa: true,
        ordem: 1,
        criado_em: new Date(Date.now() - 86400000 * 3).toISOString()
      },
      {
        id: "demo-poll-2",
        casamento_id: DEMO_WEDDING_ID,
        pergunta: "Qual destino vocês acham que combina mais com nossa Lua de Mel?",
        opcoes: [
          { id: "opt-a", texto: "Fernando de Noronha" },
          { id: "opt-b", texto: "Costa Amalfitana (Itália)" },
          { id: "opt-c", texto: "Gramado & Serra Gaúcha" }
        ],
        ativa: true,
        ordem: 2,
        criado_em: new Date(Date.now() - 86400000 * 2).toISOString()
      }
    ],
    pollVotes: [
      { id: "demo-vote-1", enquete_id: "demo-poll-1", casamento_id: DEMO_WEDDING_ID, opcao_id: "opt-1", nome_convidado: "Mariana", criado_em: new Date(Date.now() - 86400000).toISOString() },
      { id: "demo-vote-2", enquete_id: "demo-poll-1", casamento_id: DEMO_WEDDING_ID, opcao_id: "opt-2", nome_convidado: "Rafael", criado_em: new Date(Date.now() - 3600000 * 12).toISOString() },
      { id: "demo-vote-3", enquete_id: "demo-poll-1", casamento_id: DEMO_WEDDING_ID, opcao_id: "opt-1", nome_convidado: "Juliana", criado_em: new Date(Date.now() - 3600000 * 5).toISOString() },
      { id: "demo-vote-4", enquete_id: "demo-poll-2", casamento_id: DEMO_WEDDING_ID, opcao_id: "opt-b", nome_convidado: "Lucas", criado_em: new Date(Date.now() - 3600000 * 8).toISOString() }
    ],
    visits: [
      { id: "demo-vis-1", casamento_id: DEMO_WEDDING_ID, pagina: "inicio", data: new Date(Date.now() - 86400000 * 3).toISOString().slice(0, 10), visitas: 24 },
      { id: "demo-vis-2", casamento_id: DEMO_WEDDING_ID, pagina: "presentes", data: new Date(Date.now() - 86400000 * 2).toISOString().slice(0, 10), visitas: 16 },
      { id: "demo-vis-3", casamento_id: DEMO_WEDDING_ID, pagina: "confirmar", data: new Date(Date.now() - 86400000).toISOString().slice(0, 10), visitas: 19 },
      { id: "demo-vis-4", casamento_id: DEMO_WEDDING_ID, pagina: "inicio", data: new Date().toISOString().slice(0, 10), visitas: 12 }
    ],
    members: [
      {
        casamento_id: DEMO_WEDDING_ID,
        perfil_id: DEMO_USER_ID,
        papel: "casal",
        email: DEMO_USER_EMAIL,
        nome: "Ana Clara & Bruno",
        criado_em: new Date().toISOString()
      }
    ],
    memberInvites: [],
    timelineItems: PRESET_TIMELINE_ITEMS.map((item, idx) => ({
      ...item,
      id: `demo-tl-${idx + 1}`,
      casamento_id: DEMO_WEDDING_ID,
      criado_em: new Date().toISOString(),
    })),
    guestPhotos: [
      {
        id: "demo-gphoto-1",
        casamento_id: DEMO_WEDDING_ID,
        nome_convidado: "Camila (Madrinha)",
        legenda: "Brinde especial no pré-casamento! Que venha o grande dia 🥂",
        url: "https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=1000&q=80",
        storage_path: "",
        tamanho_bytes: 145000,
        status: "aprovado",
        criado_em: new Date().toISOString(),
      },
      {
        id: "demo-gphoto-2",
        casamento_id: DEMO_WEDDING_ID,
        nome_convidado: "Rafael (Padrinho)",
        legenda: "Bastidores da turma animada!",
        url: "https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1000&q=80",
        storage_path: "",
        tamanho_bytes: 132000,
        status: "pendente",
        criado_em: new Date().toISOString(),
      }
    ],
    gravataContributions: [
      {
        id: "demo-gravata-1",
        casamento_id: DEMO_WEDDING_ID,
        nome_convidado: "Lucas & Bia",
        valor: 100,
        mensagem: "Para o primeiro drink na lua de mel! Parabéns ao casal!",
        contato_convidado: "",
        status: "confirmado",
        criado_em: new Date().toISOString(),
      },
      {
        id: "demo-gravata-2",
        casamento_id: DEMO_WEDDING_ID,
        nome_convidado: "Tio Sérgio",
        valor: 150,
        mensagem: "Caprichem na pista de dança!",
        contato_convidado: "",
        status: "informado",
        criado_em: new Date().toISOString(),
      }
    ],
    vendors: DEMO_VENDORS.map((v) => ({ ...v })),
    vendorReviews: DEMO_VENDOR_REVIEWS.map((r) => ({ ...r })),
  };
}

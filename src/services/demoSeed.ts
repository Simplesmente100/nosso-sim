import { getThemePreset } from "../data/themes";
import type {
  GiftContribution,
  GiftItem,
  GuestMessage,
  Photo,
  RsvpResponse,
  UserProfile,
  Wedding,
  WeddingEvent
} from "../types/wedding";

export const DEMO_USER_ID = "demo-user-ana-bruno";
export const DEMO_USER_EMAIL = "casal@nossossim.demo";
export const DEMO_USER_PASSWORD = "demo123";
export const DEMO_WEDDING_ID = "demo-wedding-ana-bruno";
export const DEMO_WEDDING_SLUG = "ana-e-bruno";

export interface LocalStoreState {
  users: Array<UserProfile & { password: string }>;
  sessionUserId: string | null;
  weddings: Wedding[];
  events: WeddingEvent[];
  photos: Photo[];
  messages: GuestMessage[];
  rsvps: RsvpResponse[];
  gifts: GiftItem[];
  contributions: GiftContribution[];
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
    chave_pix: "ana.bruno@nossossim.demo",
    nome_recebedor_pix: "Ana Clara e Bruno",
    cidade_pix: "Fortaleza",
    capa_url: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1600&q=80",
    mensagem_boas_vindas:
      "Estamos contando os dias para celebrar o nosso amor ao lado das pessoas que mais amamos. Aqui você encontra todos os detalhes do nosso grande dia!",
    historia_titulo: "De um café despretensioso ao nosso para sempre",
    historia_texto: [
      "Nos conhecemos em uma tarde chuvosa de sábado, em uma livraria no centro da cidade. O que começou como uma conversa sobre o mesmo livro virou horas de risadas em um café na esquina.",
      "",
      "Cinco anos, muitas viagens, dois cafés da manhã queimados e um pedido inesquecível ao pôr do sol depois, chegou a hora de dizer o nosso sim diante da família e dos amigos que fizeram parte de cada capítulo dessa história."
    ].join("\n"),
    dress_code_titulo: "Esporte Fino / Passeio Completo",
    dress_code_texto:
      "A cerimônia será ao ar livre no fim da tarde. Sugerimos tecidos leves, tons suaves e sapatos confortáveis para aproveitar a grama e a pista de dança até o final da festa. Pedimos apenas que reservem o branco e o off-white para a noiva.",
    dicas_texto: [
      "• Chegue com 20 minutos de antecedência para curtir a recepção musical.",
      "• Haverá estacionamento com manobrista gratuito no local.",
      "• Se for brindar conosco, prefira táxi ou aplicativo de transporte.",
      "• A temperatura costuma cair levemente à noite — uma echarpe leve pode ser bem-vinda."
    ].join("\n"),
    hospedagem_texto: [
      "Para convidados de fora da cidade, sugerimos opções a 10 minutos da cerimônia:",
      "• Hotel Brisa do Atlântico — Av. Beira Mar, 1450 (use o cupom ANAEBRUNO para 10% off).",
      "• Pousada Jardim das Palmeiras — Rua das Flores, 280.",
      "• Flat Sol Nascente — ideal para famílias e grupos."
    ].join("\n"),
    criado_em: "2026-12-01T12:00:00.000Z"
  };

  const events: WeddingEvent[] = [
    {
      id: "demo-evt-cerimonia",
      casamento_id: DEMO_WEDDING_ID,
      tipo: "cerimonia",
      nome: "Cerimônia Religiosa",
      data: "2027-06-19",
      hora: "16:30",
      local: "Capela Jardim das Acácias",
      endereco: "Av. Beira Mar, 2400 — Meireles, Fortaleza - CE",
      mapa_url: "https://www.google.com/maps/search/?api=1&query=Avenida+Beira+Mar+2400+Fortaleza+CE",
      lat: -3.7269,
      lng: -38.4945,
      dress_code: "Esporte Fino"
    },
    {
      id: "demo-evt-festa",
      casamento_id: DEMO_WEDDING_ID,
      tipo: "festa",
      nome: "Recepção & Festa",
      data: "2027-06-19",
      hora: "18:30",
      local: "Espaço Villa do Sol",
      endereco: "Rua Vicente Leite, 880 — Aldeota, Fortaleza - CE",
      mapa_url: "https://www.google.com/maps/search/?api=1&query=Rua+Vicente+Leite+880+Fortaleza+CE",
      lat: -3.7358,
      lng: -38.4998,
      dress_code: "Esporte Fino / Confortável para dançar"
    }
  ];

  const photos: Photo[] = [
    {
      id: "demo-photo-1",
      casamento_id: DEMO_WEDDING_ID,
      url: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1000&q=80",
      legenda: "Ensaio pré-wedding ao entardecer",
      ordem: 1
    },
    {
      id: "demo-photo-2",
      casamento_id: DEMO_WEDDING_ID,
      url: "https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=1000&q=80",
      legenda: "O pedido que mudou nossas vidas",
      ordem: 2
    },
    {
      id: "demo-photo-3",
      casamento_id: DEMO_WEDDING_ID,
      url: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1000&q=80",
      legenda: "Brindando o amor com vista para o mar",
      ordem: 3
    },
    {
      id: "demo-photo-4",
      casamento_id: DEMO_WEDDING_ID,
      url: "https://images.unsplash.com/photo-1529634806980-85c3dd6d34ac?auto=format&fit=crop&w=1000&q=80",
      legenda: "Nossa viagem favorita juntos",
      ordem: 4
    },
    {
      id: "demo-photo-5",
      casamento_id: DEMO_WEDDING_ID,
      url: "https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=1000&q=80",
      legenda: "Contando os dias para o grande sim",
      ordem: 5
    },
    {
      id: "demo-photo-6",
      casamento_id: DEMO_WEDDING_ID,
      url: "https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=1000&q=80",
      legenda: "Detalhes pensados com muito carinho",
      ordem: 6
    }
  ];

  const messages: GuestMessage[] = [
    {
      id: "demo-msg-1",
      casamento_id: DEMO_WEDDING_ID,
      nome: "Tia Márcia & Tio Carlos",
      mensagem:
        "Que alegria imensa ver vocês realizando esse sonho! Desejamos uma vida repleta de cumplicidade, saúde e muitas risadas. Estaremos lá na primeira fila!",
      status: "aprovado",
      resposta: "Muito obrigado pelo carinho de sempre! Não vemos a hora de abraçar vocês.",
      criado_em: "2026-12-15T14:20:00.000Z"
    },
    {
      id: "demo-msg-2",
      casamento_id: DEMO_WEDDING_ID,
      nome: "Mariana Souza (Madrinha)",
      mensagem:
        "Acompanhei essa história desde o primeiro café e sempre soube que daria casamento! Já estou preparando o lencinho e o sapato confortável pra pista!",
      status: "aprovado",
      criado_em: "2026-12-18T19:05:00.000Z"
    },
    {
      id: "demo-msg-3",
      casamento_id: DEMO_WEDDING_ID,
      nome: "Rafael & Camila",
      mensagem:
        "Que o dia 19 de junho seja mágico! Parabéns pelo site lindo, já confirmamos nossa presença.",
      status: "pendente",
      criado_em: "2026-12-27T10:30:00.000Z"
    }
  ];

  const rsvps: RsvpResponse[] = [
    {
      id: "demo-rsvp-1",
      casamento_id: DEMO_WEDDING_ID,
      nome: "Márcia e Carlos Mendes",
      vai_comparecer: true,
      adultos: 2,
      criancas: 0,
      contato: "(85) 99911-2233",
      observacoes: "Sem restrições alimentares.",
      criado_em: "2026-12-15T14:15:00.000Z"
    },
    {
      id: "demo-rsvp-2",
      casamento_id: DEMO_WEDDING_ID,
      nome: "Mariana Souza e Família",
      vai_comparecer: true,
      adultos: 2,
      criancas: 1,
      contato: "(85) 98844-5566",
      observacoes: "Cadeirinha para bebê se possível.",
      criado_em: "2026-12-18T19:00:00.000Z"
    },
    {
      id: "demo-rsvp-3",
      casamento_id: DEMO_WEDDING_ID,
      nome: "Felipe Almeida",
      vai_comparecer: true,
      adultos: 1,
      criancas: 0,
      contato: "felipe@exemplo.com",
      observacoes: "Opção vegetariana.",
      criado_em: "2026-12-22T11:45:00.000Z"
    },
    {
      id: "demo-rsvp-4",
      casamento_id: DEMO_WEDDING_ID,
      nome: "Juliana Costa",
      vai_comparecer: false,
      adultos: 0,
      criancas: 0,
      contato: "(11) 97700-1122",
      observacoes: "Estarei viajando a trabalho, mas envio todo meu carinho!",
      criado_em: "2026-12-24T16:10:00.000Z"
    }
  ];

  const gifts: GiftItem[] = [
    {
      id: "demo-gift-1",
      casamento_id: DEMO_WEDDING_ID,
      lista: "Lua de Mel",
      nome: "Cota de passagens aéreas",
      descricao: "Ajude os noivos a decolarem para a lua de mel dos sonhos.",
      imagem: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80",
      valor: 250,
      cotas_total: 8,
      cotas_vendidas: 2,
      ordem: 1
    },
    {
      id: "demo-gift-2",
      casamento_id: DEMO_WEDDING_ID,
      lista: "Lua de Mel",
      nome: "Jantar romântico à luz de velas",
      descricao: "Uma noite inesquecível com menu degustação na viagem.",
      imagem: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80",
      valor: 380,
      cotas_total: 1,
      cotas_vendidas: 0,
      ordem: 2
    },
    {
      id: "demo-gift-3",
      casamento_id: DEMO_WEDDING_ID,
      lista: "Casa Nova",
      nome: "Cafeteira expresso",
      descricao: "Para começar todas as manhãs juntos com café fresquinho.",
      imagem: "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=800&q=80",
      valor: 450,
      cotas_total: 1,
      cotas_vendidas: 1,
      ordem: 3
    },
    {
      id: "demo-gift-4",
      casamento_id: DEMO_WEDDING_ID,
      lista: "Casa Nova",
      nome: "Robô aspirador (cotas)",
      descricao: "Para manter o lar sempre limpo com praticidade.",
      imagem: "https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=800&q=80",
      valor: 200,
      cotas_total: 6,
      cotas_vendidas: 1,
      ordem: 4
    },
    {
      id: "demo-gift-5",
      casamento_id: DEMO_WEDDING_ID,
      lista: "Cotas Divertidas",
      nome: "Primeira compra do supermercado",
      descricao: "Garante a despensa cheia na volta da lua de mel.",
      imagem: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80",
      valor: 150,
      cotas_total: 4,
      cotas_vendidas: 0,
      ordem: 5
    },
    {
      id: "demo-gift-6",
      casamento_id: DEMO_WEDDING_ID,
      lista: "Lua de Mel",
      nome: "Café da manhã na cama",
      descricao: "Mimo especial para começar o dia sem pressa.",
      imagem: "https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?auto=format&fit=crop&w=800&q=80",
      valor: 120,
      cotas_total: 2,
      cotas_vendidas: 0,
      ordem: 6
    }
  ];

  const contributions: GiftContribution[] = [
    {
      id: "demo-contrib-1",
      casamento_id: DEMO_WEDDING_ID,
      presente_id: "demo-gift-3",
      nome_presente: "Cafeteira expresso",
      nome_convidado: "Tia Márcia & Tio Carlos",
      valor: 450,
      cotas: 1,
      mensagem: "Para muitos cafés da manhã felizes na casa nova!",
      status: "confirmado",
      criado_em: "2026-12-16T10:00:00.000Z"
    },
    {
      id: "demo-contrib-2",
      casamento_id: DEMO_WEDDING_ID,
      presente_id: "demo-gift-1",
      nome_presente: "Cota de passagens aéreas",
      nome_convidado: "Mariana Souza",
      valor: 500,
      cotas: 2,
      mensagem: "Boa viagem, meus afilhados queridos!",
      status: "confirmado",
      criado_em: "2026-12-19T15:30:00.000Z"
    },
    {
      id: "demo-contrib-3",
      casamento_id: DEMO_WEDDING_ID,
      presente_id: "demo-gift-4",
      nome_presente: "Robô aspirador (cotas)",
      nome_convidado: "Felipe Almeida",
      valor: 200,
      cotas: 1,
      mensagem: "Acabei de fazer o PIX! Felicidades ao casal!",
      status: "informado",
      criado_em: "2026-12-26T20:15:00.000Z"
    }
  ];

  return {
    users: [
      {
        id: DEMO_USER_ID,
        email: DEMO_USER_EMAIL,
        nome: "Ana Clara & Bruno",
        password: DEMO_USER_PASSWORD,
        criado_em: "2026-12-01T12:00:00.000Z"
      }
    ],
    sessionUserId: null,
    weddings: [wedding],
    events,
    photos,
    messages,
    rsvps,
    gifts,
    contributions
  };
}

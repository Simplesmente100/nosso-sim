export interface PresetGiftTemplate {
  lista: string;
  nome: string;
  descricao: string;
  valor: number;
  cotas_total: number;
  imagem: string;
}

export interface PresetGiftList {
  key: string;
  titulo: string;
  descricao: string;
  itens: PresetGiftTemplate[];
}

export const PRESET_GIFT_LISTS: PresetGiftList[] = [
  {
    key: "lua-de-mel",
    titulo: "Lua de Mel",
    descricao: "Experiências inesquecíveis e cotas para a viagem dos sonhos.",
    itens: [
      {
        lista: "Lua de Mel",
        nome: "Cota de passagens aéreas",
        descricao: "Ajude os noivos a decolarem para a lua de mel.",
        valor: 250,
        cotas_total: 8,
        imagem: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80"
      },
      {
        lista: "Lua de Mel",
        nome: "Jantar romântico à luz de velas",
        descricao: "Uma noite especial com menu degustação para celebrar o casamento.",
        valor: 380,
        cotas_total: 1,
        imagem: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80"
      },
      {
        lista: "Lua de Mel",
        nome: "Diária em hotel à beira-mar",
        descricao: "Cota para uma diária inesquecível com vista para o mar.",
        valor: 300,
        cotas_total: 5,
        imagem: "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=800&q=80"
      },
      {
        lista: "Lua de Mel",
        nome: "Passeio de barco ao pôr do sol",
        descricao: "Um passeio especial para brindar o começo da nova vida.",
        valor: 220,
        cotas_total: 2,
        imagem: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=800&q=80"
      },
      {
        lista: "Lua de Mel",
        nome: "Café da manhã na cama",
        descricao: "Mimo especial para começar o dia sem pressa.",
        valor: 120,
        cotas_total: 1,
        imagem: "https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?auto=format&fit=crop&w=800&q=80"
      }
    ]
  },
  {
    key: "casa-nova",
    titulo: "Casa Nova",
    descricao: "Itens clássicos convertidos em dinheiro direto na conta do casal.",
    itens: [
      {
        lista: "Casa Nova",
        nome: "Cafeteira expresso",
        descricao: "Para começar todas as manhãs juntos com café fresquinho.",
        valor: 450,
        cotas_total: 1,
        imagem: "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=800&q=80"
      },
      {
        lista: "Casa Nova",
        nome: "Jogo de jantar completo",
        descricao: "Para receber amigos e família nos primeiros almoços de domingo.",
        valor: 320,
        cotas_total: 2,
        imagem: "https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=800&q=80"
      },
      {
        lista: "Casa Nova",
        nome: "Robô aspirador (cotas)",
        descricao: "Para manter o lar sempre limpo sem discussão.",
        valor: 200,
        cotas_total: 6,
        imagem: "https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=800&q=80"
      },
      {
        lista: "Casa Nova",
        nome: "Enxoval de cama 400 fios",
        descricao: "Conforto garantido para a suíte do casal.",
        valor: 490,
        cotas_total: 1,
        imagem: "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80"
      }
    ]
  },
  {
    key: "divertida",
    titulo: "Cotas Divertidas",
    descricao: "Presentes bem-humorados para arrancar sorrisos dos convidados.",
    itens: [
      {
        lista: "Cotas Divertidas",
        nome: "Primeira compra do supermercado",
        descricao: "Garante a despensa cheia na volta da lua de mel.",
        valor: 150,
        cotas_total: 4,
        imagem: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80"
      },
      {
        lista: "Cotas Divertidas",
        nome: "Kit maratona de séries no sofá",
        descricao: "Pipoca, cobertor e delivery para os sábados chuvosos.",
        valor: 95,
        cotas_total: 1,
        imagem: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80"
      },
      {
        lista: "Cotas Divertidas",
        nome: "Fundo para o primeiro pet",
        descricao: "Cota para ração, brinquedos e muito carinho.",
        valor: 110,
        cotas_total: 3,
        imagem: "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=800&q=80"
      }
    ]
  }
];

import type { GiftType } from "../types/wedding";

export interface PresetGiftTemplate {
  lista: string;
  nome: string;
  descricao: string;
  valor: number;
  cotas_total: number;
  imagem: string;
  tipo_presente?: GiftType;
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
  },
  {
    key: "cha-de-panela",
    titulo: "Chá de Panela",
    descricao: "Utensílios charmosos e práticos para a cozinha do casal.",
    itens: [
      {
        lista: "Chá de Panela",
        nome: "Conjunto de tigelas e travessas",
        descricao: "Para preparar e servir receitas especiais em casa.",
        valor: 95,
        cotas_total: 1,
        imagem: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=800&q=80"
      },
      {
        lista: "Chá de Panela",
        nome: "Kit de utensílios de silicone e bambu",
        descricao: "O kit completo para o dia a dia na cozinha.",
        valor: 120,
        cotas_total: 1,
        imagem: "https://images.unsplash.com/photo-1590794056226-79ef3a8147e1?auto=format&fit=crop&w=800&q=80"
      },
      {
        lista: "Chá de Panela",
        nome: "Chaleira elétrica inox",
        descricao: "Para o café passado na hora e os chás da tarde.",
        valor: 160,
        cotas_total: 1,
        imagem: "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=800&q=80"
      },
      {
        lista: "Chá de Panela",
        nome: "Jogo de potes herméticos",
        descricao: "Despensa organizada desde o primeiro dia.",
        valor: 110,
        cotas_total: 2,
        imagem: "https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?auto=format&fit=crop&w=800&q=80"
      }
    ]
  },
  {
    key: "cha-bar",
    titulo: "Chá Bar",
    descricao: "Taças, drinks e itens para receber os amigos em casa.",
    itens: [
      {
        lista: "Chá Bar",
        nome: "Kit coqueteleira e dosador",
        descricao: "Para preparar bons drinks quando os amigos vierem visitar.",
        valor: 140,
        cotas_total: 1,
        imagem: "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=800&q=80"
      },
      {
        lista: "Chá Bar",
        nome: "Jogo de 6 taças de vinho",
        descricao: "Para brindar todas as conquistas do casal.",
        valor: 180,
        cotas_total: 1,
        imagem: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=800&q=80"
      },
      {
        lista: "Chá Bar",
        nome: "Balde de gelo térmico + pinça",
        descricao: "Bebida sempre gelada nos encontros de fim de semana.",
        valor: 130,
        cotas_total: 1,
        imagem: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80"
      },
      {
        lista: "Chá Bar",
        nome: "Tábua de frios e queijos",
        descricao: "Perfeita para noites de vinho e petiscos.",
        valor: 115,
        cotas_total: 1,
        imagem: "https://images.unsplash.com/photo-1541529086526-db283c563270?auto=format&fit=crop&w=800&q=80"
      }
    ]
  },
  {
    key: "doacoes",
    titulo: "Doações & Contribuição Livre",
    descricao: "Presentes solidários e opção de contribuição com valor livre.",
    itens: [
      {
        lista: "Doações",
        nome: "Doação de cesta básica solidária",
        descricao: "Convertemos seu presente em alimentos para famílias da nossa comunidade.",
        valor: 120,
        cotas_total: 10,
        imagem: "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=800&q=80",
        tipo_presente: "doacao"
      },
      {
        lista: "Doações",
        nome: "Apoio a abrigo de animais resgatados",
        descricao: "Ajude cães e gatos acolhidos com ração e cuidados veterinários.",
        valor: 80,
        cotas_total: 10,
        imagem: "https://images.unsplash.com/photo-1450778869180-41d0601e046e?auto=format&fit=crop&w=800&q=80",
        tipo_presente: "doacao"
      },
      {
        lista: "Contribuição Livre",
        nome: "Presenteie com o valor que desejar",
        descricao: "Escolha livremente qualquer valor via PIX para abençoar o início da nossa vida a dois.",
        valor: 100,
        cotas_total: 99,
        imagem: "https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&w=800&q=80",
        tipo_presente: "livre"
      }
    ]
  }
];

import type { FontPairId, ThemeId, WeddingColors, WeddingFonts } from "../types/wedding";

export interface ThemePreset {
  id: ThemeId;
  nome: string;
  descricao: string;
  cores: WeddingColors;
  fontes: WeddingFonts;
  gradienteCapa: string;
}

export const FONT_PAIRS: Record<FontPairId, { label: string; titulo: string; corpo: string }> = {
  "playfair-lato": {
    label: "Playfair Display + Lato (Clássico)",
    titulo: '"Playfair Display", Georgia, serif',
    corpo: '"Lato", system-ui, sans-serif'
  },
  "cormorant-montserrat": {
    label: "Cormorant Garamond + Montserrat (Editorial)",
    titulo: '"Cormorant Garamond", Georgia, serif',
    corpo: '"Montserrat", system-ui, sans-serif'
  },
  "playfair-inter": {
    label: "Playfair Display + Inter (Contemporâneo)",
    titulo: '"Playfair Display", Georgia, serif',
    corpo: '"Inter", system-ui, sans-serif'
  },
  "cormorant-inter": {
    label: "Cormorant Garamond + Inter (Minimalista)",
    titulo: '"Cormorant Garamond", Georgia, serif',
    corpo: '"Inter", system-ui, sans-serif'
  }
};

export const THEMES: ThemePreset[] = [
  {
    id: "classico",
    nome: "Clássico Dourado",
    descricao: "Elegância atemporal em marfim e dourado suave.",
    cores: { primaria: "#B08D57", fundo: "#FAF7F2", texto: "#2C2621" },
    fontes: { par: "playfair-lato", ...FONT_PAIRS["playfair-lato"] },
    gradienteCapa: "from-stone-900/65 via-stone-900/35 to-stone-900/70"
  },
  {
    id: "botanico",
    nome: "Botânico & Campo",
    descricao: "Verde oliva e tons naturais para casamentos ao ar livre.",
    cores: { primaria: "#587259", fundo: "#F5F7F2", texto: "#243025" },
    fontes: { par: "cormorant-montserrat", ...FONT_PAIRS["cormorant-montserrat"] },
    gradienteCapa: "from-emerald-950/65 via-emerald-950/30 to-emerald-950/70"
  },
  {
    id: "romantico",
    nome: "Romântico Rosé",
    descricao: "Rosa antigo delicado com atmosfera acolhedora.",
    cores: { primaria: "#B86B77", fundo: "#FDF7F8", texto: "#3A2529" },
    fontes: { par: "playfair-lato", ...FONT_PAIRS["playfair-lato"] },
    gradienteCapa: "from-rose-950/60 via-rose-950/30 to-rose-950/70"
  },
  {
    id: "minimalista",
    nome: "Minimalista Moderno",
    descricao: "Preto, branco e grafite com tipografia limpa.",
    cores: { primaria: "#1F2937", fundo: "#FFFFFF", texto: "#111827" },
    fontes: { par: "cormorant-inter", ...FONT_PAIRS["cormorant-inter"] },
    gradienteCapa: "from-black/70 via-black/35 to-black/70"
  },
  {
    id: "praia",
    nome: "Praia & Pôr do Sol",
    descricao: "Areia clara e azul sereno para cerimônias à beira-mar.",
    cores: { primaria: "#2E6F8E", fundo: "#F4F8FA", texto: "#1E303B" },
    fontes: { par: "playfair-inter", ...FONT_PAIRS["playfair-inter"] },
    gradienteCapa: "from-sky-950/60 via-sky-950/30 to-sky-950/70"
  },
  {
    id: "terracota",
    nome: "Boho Terracota",
    descricao: "Tons terrosos quentes para casamentos rústicos e boho chic.",
    cores: { primaria: "#B55D3C", fundo: "#FBF5F0", texto: "#33221A" },
    fontes: { par: "cormorant-montserrat", ...FONT_PAIRS["cormorant-montserrat"] },
    gradienteCapa: "from-orange-950/65 via-orange-950/30 to-orange-950/70"
  },
  {
    id: "lavanda",
    nome: "Jardim Lavanda",
    descricao: "Lilás suave e elegante inspirado em campos floridos.",
    cores: { primaria: "#7A6298", fundo: "#F9F7FC", texto: "#2A2336" },
    fontes: { par: "playfair-lato", ...FONT_PAIRS["playfair-lato"] },
    gradienteCapa: "from-purple-950/65 via-purple-950/30 to-purple-950/70"
  },
  {
    id: "noturno",
    nome: "Noite de Gala",
    descricao: "Fundo escuro sofisticado com detalhes em champagne.",
    cores: { primaria: "#D4AF6A", fundo: "#18171A", texto: "#F5F2EC" },
    fontes: { par: "cormorant-montserrat", ...FONT_PAIRS["cormorant-montserrat"] },
    gradienteCapa: "from-black/75 via-black/45 to-black/80"
  },
  {
    id: "tropical",
    nome: "Tropical Brasileiro",
    descricao: "Verde esmeralda vibrante para festas alegres e solares.",
    cores: { primaria: "#1E7A5F", fundo: "#F3FAF7", texto: "#17332A" },
    fontes: { par: "playfair-inter", ...FONT_PAIRS["playfair-inter"] },
    gradienteCapa: "from-teal-950/65 via-teal-950/30 to-teal-950/70"
  },
  {
    id: "marsala",
    nome: "Marsala & Vinho",
    descricao: "Clássico noturno em vinho profundo e bege quente.",
    cores: { primaria: "#7E2E3E", fundo: "#FAF5F5", texto: "#2E191E" },
    fontes: { par: "playfair-lato", ...FONT_PAIRS["playfair-lato"] },
    gradienteCapa: "from-rose-950/70 via-rose-950/40 to-rose-950/75"
  },
  {
    id: "celeste",
    nome: "Azul Serenity",
    descricao: "Azul acinzentado leve e romântico para cerimônias diurnas.",
    cores: { primaria: "#5B7FA6", fundo: "#F5F8FC", texto: "#1E2B3A" },
    fontes: { par: "cormorant-inter", ...FONT_PAIRS["cormorant-inter"] },
    gradienteCapa: "from-slate-900/60 via-slate-900/30 to-slate-900/70"
  },
  {
    id: "vintage",
    nome: "Vintage Romântico",
    descricao: "Sépia suave e bronze antigo com charme retrô.",
    cores: { primaria: "#8C6249", fundo: "#F8F3EC", texto: "#2F241D" },
    fontes: { par: "cormorant-montserrat", ...FONT_PAIRS["cormorant-montserrat"] },
    gradienteCapa: "from-amber-950/65 via-amber-950/35 to-amber-950/70"
  }
];

export function getThemePreset(id: ThemeId): ThemePreset {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

export const THEME_PRESETS = THEMES;

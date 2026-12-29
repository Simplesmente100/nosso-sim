import type { FontPairId, ThemeId, WeddingColors, WeddingFonts } from "../types/wedding";

export interface ThemePreset {
  id: ThemeId;
  nome: string;
  descricao: string;
  cores: WeddingColors;
  fontes: WeddingFonts;
  accentSoft: string;
}

export const FONT_PAIRS: Record<FontPairId, { id: FontPairId; nome: string; titulo: string; corpo: string }> = {
  "playfair-lato": {
    id: "playfair-lato",
    nome: "Clássico (Playfair + Lato)",
    titulo: '"Playfair Display", Georgia, serif',
    corpo: '"Lato", system-ui, sans-serif'
  },
  "cormorant-montserrat": {
    id: "cormorant-montserrat",
    nome: "Editorial (Cormorant + Montserrat)",
    titulo: '"Cormorant Garamond", Georgia, serif',
    corpo: '"Montserrat", system-ui, sans-serif'
  },
  "playfair-inter": {
    id: "playfair-inter",
    nome: "Romântico Moderno (Playfair + Inter)",
    titulo: '"Playfair Display", Georgia, serif',
    corpo: '"Inter", system-ui, sans-serif'
  },
  "cormorant-inter": {
    id: "cormorant-inter",
    nome: "Minimalista (Cormorant + Inter)",
    titulo: '"Cormorant Garamond", Georgia, serif',
    corpo: '"Inter", system-ui, sans-serif'
  }
};

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "classico",
    nome: "Clássico Dourado",
    descricao: "Marfim acolhedor com detalhes em dourado champagne.",
    cores: { primaria: "#B08D57", fundo: "#FAF7F2", texto: "#2C2621" },
    fontes: {
      par: "playfair-lato",
      titulo: FONT_PAIRS["playfair-lato"].titulo,
      corpo: FONT_PAIRS["playfair-lato"].corpo
    },
    accentSoft: "#F3ECE0"
  },
  {
    id: "botanico",
    nome: "Jardim Botânico",
    descricao: "Verde oliva e tons naturais para casamentos ao ar livre.",
    cores: { primaria: "#4A6B53", fundo: "#F4F7F4", texto: "#223026" },
    fontes: {
      par: "cormorant-montserrat",
      titulo: FONT_PAIRS["cormorant-montserrat"].titulo,
      corpo: FONT_PAIRS["cormorant-montserrat"].corpo
    },
    accentSoft: "#E6EFE7"
  },
  {
    id: "romantico",
    nome: "Romance Rosé",
    descricao: "Rosé suave e elegante para um clima delicado e afetivo.",
    cores: { primaria: "#B76E79", fundo: "#FDF6F7", texto: "#332428" },
    fontes: {
      par: "playfair-inter",
      titulo: FONT_PAIRS["playfair-inter"].titulo,
      corpo: FONT_PAIRS["playfair-inter"].corpo
    },
    accentSoft: "#F8E8EB"
  },
  {
    id: "minimalista",
    nome: "Minimalista Editorial",
    descricao: "Branco puro, tipografia marcante e estética de revista.",
    cores: { primaria: "#7C6F64", fundo: "#FFFFFF", texto: "#1C1917" },
    fontes: {
      par: "cormorant-inter",
      titulo: FONT_PAIRS["cormorant-inter"].titulo,
      corpo: FONT_PAIRS["cormorant-inter"].corpo
    },
    accentSoft: "#F4F2EF"
  },
  {
    id: "praia",
    nome: "Brisa do Mar",
    descricao: "Areia clara e azul sereno, ideal para casamentos na praia.",
    cores: { primaria: "#3D6E7A", fundo: "#FBF9F5", texto: "#1F2D33" },
    fontes: {
      par: "cormorant-montserrat",
      titulo: FONT_PAIRS["cormorant-montserrat"].titulo,
      corpo: FONT_PAIRS["cormorant-montserrat"].corpo
    },
    accentSoft: "#E8F0F2"
  }
];

export const COLOR_SWATCHES = [
  "#B08D57",
  "#4A6B53",
  "#B76E79",
  "#3D6E7A",
  "#8C5A3C",
  "#6B5B7B",
  "#7C6F64",
  "#2F4858"
];

export function getThemePreset(id: ThemeId): ThemePreset {
  return THEME_PRESETS.find((t) => t.id === id) ?? THEME_PRESETS[0];
}

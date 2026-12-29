import type { MonogramStyle } from "../types/wedding";

export const MONOGRAM_STYLES: { id: MonogramStyle; label: string; desc: string }[] = [
  { id: "classico", label: "Clássico Duplo", desc: "Círculo duplo elegante com serifa" },
  { id: "floral", label: "Botânico Floral", desc: "Ramos delicados abraçando as iniciais" },
  { id: "minimalista", label: "Minimalista", desc: "Linhas finas e geométricas" },
  { id: "brasao", label: "Brasão Real", desc: "Moldura em losango clássico" },
  { id: "moderno", label: "Moderno Editorial", desc: "Tipografia limpa em selo contemporâneo" },
];

export function deriveMonogramInitials(nome1: string, nome2: string, custom?: string): string {
  const trimmed = (custom || "").trim();
  if (trimmed) return trimmed.slice(0, 9);
  const c1 = (nome1 || "N").trim().charAt(0).toUpperCase() || "N";
  const c2 = (nome2 || "S").trim().charAt(0).toUpperCase() || "S";
  return `${c1} & ${c2}`;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function buildMonogramSvg(params: {
  initials: string;
  style: MonogramStyle;
  primaryColor: string;
  bgColor?: string;
  dateLabel?: string;
}): string {
  const color = params.primaryColor || "#B08D57";
  const bg = params.bgColor || "transparent";
  const text = escapeXml(params.initials.trim() || "A & B");
  const dateText = params.dateLabel ? escapeXml(params.dateLabel) : "";

  let frame = "";
  let fontFamily = "'Playfair Display', Georgia, serif";
  let fontSize = text.length > 5 ? 36 : 44;

  switch (params.style) {
    case "floral":
      frame = `
        <circle cx="100" cy="100" r="82" fill="none" stroke="${color}" stroke-width="1.5" stroke-dasharray="3 4" opacity="0.7" />
        <path d="M35 142 C 25 110, 30 70, 58 45" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" />
        <path d="M165 142 C 175 110, 170 70, 142 45" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" />
        <ellipse cx="42" cy="70" rx="6" ry="3" transform="rotate(-35 42 70)" fill="${color}" opacity="0.65" />
        <ellipse cx="34" cy="100" rx="6" ry="3" transform="rotate(-15 34 100)" fill="${color}" opacity="0.65" />
        <ellipse cx="42" cy="128" rx="6" ry="3" transform="rotate(20 42 128)" fill="${color}" opacity="0.65" />
        <ellipse cx="158" cy="70" rx="6" ry="3" transform="rotate(35 158 70)" fill="${color}" opacity="0.65" />
        <ellipse cx="166" cy="100" rx="6" ry="3" transform="rotate(15 166 100)" fill="${color}" opacity="0.65" />
        <ellipse cx="158" cy="128" rx="6" ry="3" transform="rotate(-20 158 128)" fill="${color}" opacity="0.65" />
        <circle cx="100" cy="24" r="3" fill="${color}" />
        <circle cx="100" cy="176" r="3" fill="${color}" />
      `;
      fontFamily = "'Cormorant Garamond', Georgia, serif";
      break;
    case "minimalista":
      frame = `
        <rect x="26" y="26" width="148" height="148" fill="none" stroke="${color}" stroke-width="1.5" />
        <line x1="60" y1="62" x2="140" y2="62" stroke="${color}" stroke-width="1" opacity="0.55" />
        <line x1="60" y1="138" x2="140" y2="138" stroke="${color}" stroke-width="1" opacity="0.55" />
      `;
      fontFamily = "'Montserrat', sans-serif";
      fontSize = text.length > 5 ? 28 : 34;
      break;
    case "brasao":
      frame = `
        <polygon points="100,14 186,100 100,186 14,100" fill="none" stroke="${color}" stroke-width="2" />
        <polygon points="100,24 176,100 100,176 24,100" fill="none" stroke="${color}" stroke-width="1" opacity="0.6" />
        <circle cx="100" cy="14" r="3.5" fill="${color}" />
        <circle cx="100" cy="186" r="3.5" fill="${color}" />
      `;
      fontFamily = "'Cormorant Garamond', Georgia, serif";
      break;
    case "moderno":
      frame = `
        <rect x="22" y="42" width="156" height="116" rx="58" fill="none" stroke="${color}" stroke-width="2.2" />
      `;
      fontFamily = "'Inter', sans-serif";
      fontSize = text.length > 5 ? 30 : 38;
      break;
    case "classico":
    default:
      frame = `
        <circle cx="100" cy="100" r="84" fill="none" stroke="${color}" stroke-width="2" />
        <circle cx="100" cy="100" r="76" fill="none" stroke="${color}" stroke-width="0.9" opacity="0.65" />
      `;
      break;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200" role="img" aria-label="Monograma ${text}">
  ${bg !== "transparent" ? `<rect width="200" height="200" rx="24" fill="${bg}" />` : ""}
  ${frame}
  <text x="100" y="${dateText ? 104 : 112}" text-anchor="middle" fill="${color}" font-family="${fontFamily}" font-size="${fontSize}" font-weight="600" letter-spacing="2">${text}</text>
  ${dateText ? `<text x="100" y="132" text-anchor="middle" fill="${color}" font-family="'Inter', sans-serif" font-size="11" letter-spacing="2.5" opacity="0.8">${dateText}</text>` : ""}
</svg>`;
}

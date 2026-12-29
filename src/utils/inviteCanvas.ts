import QRCode from "qrcode";
import type { Wedding, WeddingEvent } from "../types/wedding";
import { formatWeddingDate, getPublicCoupleUrl } from "./format";

export type InviteKind = "save_the_date" | "convite";
export type InviteStyle = "moldura" | "editorial" | "minimalista";
export type InviteFormat = "feed" | "stories";

export interface InviteRenderOptions {
  kind: InviteKind;
  style: InviteStyle;
  format: InviteFormat;
  headline: string;
  subtitle: string;
  footerNote: string;
  includeQr: boolean;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(/\s+/);
  let line = "";
  let curY = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = word;
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
}

export async function renderInviteToCanvas(
  canvas: HTMLCanvasElement,
  wedding: Wedding,
  events: WeddingEvent[],
  options: InviteRenderOptions
): Promise<void> {
  const width = 1080;
  const height = options.format === "stories" ? 1920 : 1350;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const bg = wedding.cores.fundo || "#FAF7F2";
  const primary = wedding.cores.primaria || "#B08D57";
  const textColor = wedding.cores.texto || "#2C2621";

  // Background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  if (options.style === "editorial") {
    ctx.fillStyle = primary + "18";
    ctx.fillRect(0, 0, width, height * 0.36);
  }

  // Decorative frame
  const pad = 64;
  ctx.strokeStyle = primary;
  ctx.lineWidth = options.style === "moldura" ? 4 : 2;
  ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

  if (options.style === "moldura") {
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = primary + "80";
    ctx.strokeRect(pad + 18, pad + 18, width - (pad + 18) * 2, height - (pad + 18) * 2);
  }

  ctx.textAlign = "center";

  // Headline badge
  const topY = options.format === "stories" ? 260 : 185;
  ctx.fillStyle = primary;
  ctx.font = '600 28px "Lato", system-ui, sans-serif';
  ctx.fillText(options.headline.toUpperCase(), width / 2, topY);

  // Decorative divider
  ctx.fillRect(width / 2 - 60, topY + 28, 120, 2);

  // Couple names
  ctx.fillStyle = textColor;
  ctx.font = '600 84px "Playfair Display", Georgia, serif';
  ctx.fillText(wedding.nome_1, width / 2, topY + 150);

  ctx.fillStyle = primary;
  ctx.font = 'italic 58px "Playfair Display", Georgia, serif';
  ctx.fillText("&", width / 2, topY + 225);

  ctx.fillStyle = textColor;
  ctx.font = '600 84px "Playfair Display", Georgia, serif';
  ctx.fillText(wedding.nome_2, width / 2, topY + 315);

  // Subtitle
  ctx.fillStyle = textColor + "CC";
  ctx.font = '400 32px "Lato", system-ui, sans-serif';
  let curY = wrapText(ctx, options.subtitle, width / 2, topY + 410, width - 220, 46);

  // Date & Time
  curY += 34;
  ctx.fillStyle = primary;
  ctx.font = '700 36px "Lato", system-ui, sans-serif';
  const dateLine = `${formatWeddingDate(wedding.data)}${wedding.hora ? ` • ${wedding.hora}` : ""}`;
  ctx.fillText(dateLine, width / 2, curY);
  curY += 56;

  // Main event venue for full invite
  const cerimonia = events.find((e) => e.tipo === "cerimonia") ?? events[0];
  if (options.kind === "convite" && cerimonia) {
    ctx.fillStyle = textColor;
    ctx.font = '600 30px "Lato", system-ui, sans-serif';
    curY = wrapText(ctx, cerimonia.local, width / 2, curY + 10, width - 240, 42);
    if (cerimonia.endereco) {
      ctx.fillStyle = textColor + "B0";
      ctx.font = '400 24px "Lato", system-ui, sans-serif';
      curY = wrapText(ctx, cerimonia.endereco, width / 2, curY + 4, width - 240, 34);
    }
    if (wedding.dress_code_titulo) {
      ctx.fillStyle = primary;
      ctx.font = '600 24px "Lato", system-ui, sans-serif';
      curY += 16;
      ctx.fillText(`Traje: ${wedding.dress_code_titulo}`, width / 2, curY);
      curY += 36;
    }
  }

  // QR Code
  const publicUrl = getPublicCoupleUrl(wedding.slug);
  if (options.includeQr) {
    const qrSize = options.format === "stories" ? 260 : 210;
    const qrY = height - pad - qrSize - 135;
    const qrDataUrl = await QRCode.toDataURL(publicUrl, {
      width: qrSize,
      margin: 2,
      color: { dark: "#1C1917", light: "#FFFFFF" }
    });
    await new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(width / 2 - qrSize / 2 - 12, qrY - 12, qrSize + 24, qrSize + 24);
        ctx.drawImage(img, width / 2 - qrSize / 2, qrY, qrSize, qrSize);
        resolve();
      };
      img.onerror = () => resolve();
      img.src = qrDataUrl;
    });
  }

  // Footer note & site address
  ctx.fillStyle = textColor + "B0";
  ctx.font = '400 24px "Lato", system-ui, sans-serif';
  ctx.fillText(options.footerNote, width / 2, height - pad - 80);

  ctx.fillStyle = primary;
  ctx.font = '600 22px "Lato", system-ui, sans-serif';
  ctx.fillText(publicUrl.replace(/^https?:\/\//, ""), width / 2, height - pad - 42);
}

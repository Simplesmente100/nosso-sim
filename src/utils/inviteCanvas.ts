import QRCode from "qrcode";
import type { Wedding, WeddingEvent } from "../types/wedding";
import { formatWeddingDate, getPublicCoupleUrl } from "./format";

export type InviteKind = "save_the_date" | "convite" | "evento" | "adiamento";
export type InviteStyle =
  | "moldura"
  | "editorial"
  | "minimalista"
  | "botanico"
  | "dourado"
  | "noturno";
export type InviteFormat = "feed" | "stories";

export interface InviteRenderOptions {
  kind: InviteKind;
  style: InviteStyle;
  format: InviteFormat;
  headline: string;
  subtitle: string;
  footerNote: string;
  includeQr: boolean;
  eventId?: string;
  novaData?: string;
  novaHora?: string;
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

  let bg = wedding.cores.fundo || "#FAF7F2";
  let primary = wedding.cores.primaria || "#B08D57";
  let textColor = wedding.cores.texto || "#2C2621";

  if (options.style === "botanico") {
    bg = "#F4F7F3";
    primary = "#4A6B53";
    textColor = "#1F2E24";
  } else if (options.style === "dourado") {
    bg = "#FDFBF5";
    primary = "#B88A3B";
    textColor = "#2A2116";
  } else if (options.style === "noturno") {
    bg = "#171821";
    primary = "#D9B675";
    textColor = "#F5F2EB";
  }

  // Background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  if (options.style === "editorial") {
    ctx.fillStyle = primary + "18";
    ctx.fillRect(0, 0, width, height * 0.36);
  } else if (options.style === "botanico") {
    ctx.fillStyle = primary + "14";
    ctx.beginPath();
    ctx.arc(0, 0, 280, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(width, height, 320, 0, Math.PI * 2);
    ctx.fill();
  } else if (options.style === "dourado") {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, primary + "22");
    grad.addColorStop(0.5, "transparent");
    grad.addColorStop(1, primary + "22");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  // Decorative frame
  const pad = 64;
  ctx.strokeStyle = primary;
  ctx.lineWidth = options.style === "moldura" || options.style === "dourado" ? 4 : 2;
  ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

  if (options.style === "moldura" || options.style === "dourado" || options.style === "noturno") {
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = primary + "80";
    ctx.strokeRect(pad + 18, pad + 18, width - (pad + 18) * 2, height - (pad + 18) * 2);
  }

  ctx.textAlign = "center";

  // Headline badge
  const topY = options.format === "stories" ? 245 : 175;
  ctx.fillStyle = primary;
  ctx.font = '600 28px "Lato", system-ui, sans-serif';
  ctx.fillText(options.headline.toUpperCase(), width / 2, topY);

  // Decorative divider
  ctx.fillRect(width / 2 - 60, topY + 28, 120, 2);

  // Couple names
  ctx.fillStyle = textColor;
  ctx.font = '600 80px "Playfair Display", Georgia, serif';
  ctx.fillText(wedding.nome_1, width / 2, topY + 145);

  ctx.fillStyle = primary;
  ctx.font = 'italic 54px "Playfair Display", Georgia, serif';
  ctx.fillText("&", width / 2, topY + 215);

  ctx.fillStyle = textColor;
  ctx.font = '600 80px "Playfair Display", Georgia, serif';
  ctx.fillText(wedding.nome_2, width / 2, topY + 305);

  // Subtitle
  ctx.fillStyle = textColor + "CC";
  ctx.font = '400 30px "Lato", system-ui, sans-serif';
  let curY = wrapText(ctx, options.subtitle, width / 2, topY + 390, width - 220, 44);

  const selectedEvent =
    (options.eventId ? events.find((e) => e.id === options.eventId) : undefined) ??
    events.find((e) => e.tipo === "cerimonia") ??
    events[0];

  // Date & details by kind
  curY += 30;
  if (options.kind === "adiamento") {
    ctx.fillStyle = textColor + "90";
    ctx.font = '500 26px "Lato", system-ui, sans-serif';
    ctx.fillText(`Data anterior: ${formatWeddingDate(wedding.data)}`, width / 2, curY);
    curY += 54;

    ctx.fillStyle = primary;
    ctx.font = '700 38px "Lato", system-ui, sans-serif';
    const novaDataLabel = options.novaData ? formatWeddingDate(options.novaData) : "Nova data em breve";
    const horaLabel = options.novaHora || wedding.hora;
    ctx.fillText(`NOVA DATA: ${novaDataLabel}${horaLabel ? ` • ${horaLabel}` : ""}`, width / 2, curY);
    curY += 56;
  } else if (options.kind === "evento" && selectedEvent) {
    ctx.fillStyle = primary;
    ctx.font = '700 34px "Lato", system-ui, sans-serif';
    ctx.fillText(selectedEvent.nome, width / 2, curY);
    curY += 48;

    ctx.fillStyle = textColor;
    ctx.font = '600 30px "Lato", system-ui, sans-serif';
    const evDate = `${formatWeddingDate(selectedEvent.data)}${selectedEvent.hora ? ` • ${selectedEvent.hora}` : ""}`;
    ctx.fillText(evDate, width / 2, curY);
    curY += 46;

    ctx.fillStyle = textColor + "CC";
    ctx.font = '400 26px "Lato", system-ui, sans-serif';
    curY = wrapText(ctx, selectedEvent.local, width / 2, curY, width - 240, 38);
    if (selectedEvent.endereco) {
      curY = wrapText(ctx, selectedEvent.endereco, width / 2, curY + 4, width - 240, 34);
    }
  } else {
    ctx.fillStyle = primary;
    ctx.font = '700 36px "Lato", system-ui, sans-serif';
    const dateLine = `${formatWeddingDate(wedding.data)}${wedding.hora ? ` • ${wedding.hora}` : ""}`;
    ctx.fillText(dateLine, width / 2, curY);
    curY += 56;

    if (options.kind === "convite" && selectedEvent) {
      ctx.fillStyle = textColor;
      ctx.font = '600 30px "Lato", system-ui, sans-serif';
      curY = wrapText(ctx, selectedEvent.local, width / 2, curY + 8, width - 240, 42);
      if (selectedEvent.endereco) {
        ctx.fillStyle = textColor + "B0";
        ctx.font = '400 24px "Lato", system-ui, sans-serif';
        curY = wrapText(ctx, selectedEvent.endereco, width / 2, curY + 4, width - 240, 34);
      }
      if (wedding.dress_code_titulo) {
        ctx.fillStyle = primary;
        ctx.font = '600 24px "Lato", system-ui, sans-serif';
        curY += 16;
        ctx.fillText(`Traje: ${wedding.dress_code_titulo}`, width / 2, curY);
        curY += 36;
      }
    }
  }

  // QR Code
  const publicUrl = getPublicCoupleUrl(wedding.slug);
  if (options.includeQr) {
    const qrSize = options.format === "stories" ? 250 : 200;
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

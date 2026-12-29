import { Download, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SiteQrCodeCard } from "../../components/SiteQrCodeCard";
import { WhatsAppShareButton } from "../../components/WhatsAppShareButton";
import { dataService } from "../../services";
import type { WeddingEvent } from "../../types/wedding";
import { formatWeddingDate, getPublicCoupleUrl } from "../../utils/format";
import {
  renderInviteToCanvas,
  type InviteFormat,
  type InviteKind,
  type InviteStyle
} from "../../utils/inviteCanvas";
import { useDashboard } from "./DashboardLayout";

export function DashboardInvitesPage() {
  const { wedding } = useDashboard();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [events, setEvents] = useState<WeddingEvent[]>([]);

  const [kind, setKind] = useState<InviteKind>("save_the_date");
  const [style, setStyle] = useState<InviteStyle>("moldura");
  const [format, setFormat] = useState<InviteFormat>("feed");
  const [headline, setHeadline] = useState("Save the Date");
  const [subtitle, setSubtitle] = useState("Reserve esta data especial para celebrar o nosso amor!");
  const [footerNote, setFooterNote] = useState("Confirme sua presença e veja a lista de presentes:");
  const [includeQr, setIncludeQr] = useState(true);

  useEffect(() => {
    dataService.getEvents(wedding.id).then(setEvents);
  }, [wedding.id]);

  function handleKindChange(next: InviteKind) {
    setKind(next);
    if (next === "save_the_date") {
      setHeadline("Save the Date");
      setSubtitle("Reserve esta data especial para celebrar o nosso amor!");
    } else {
      setHeadline("Convite de Casamento");
      setSubtitle("Com a bênção de Deus e de nossas famílias, convidamos você para o nosso casamento.");
    }
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderInviteToCanvas(canvas, wedding, events, {
      kind,
      style,
      format,
      headline,
      subtitle,
      footerNote,
      includeQr
    });
  }, [wedding, events, kind, style, format, headline, subtitle, footerNote, includeQr]);

  function handleDownloadPng() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${kind}-${wedding.slug}-${format}.png`;
    a.click();
  }

  const publicUrl = getPublicCoupleUrl(wedding.slug);
  const shareText = `${headline}: ${wedding.nome_1} & ${wedding.nome_2} em ${formatWeddingDate(wedding.data)}! Acesse nosso site: ${publicUrl}`;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif-display text-3xl font-semibold text-stone-900">
          Save the Date, Convite Digital &amp; QR Code
        </h1>
        <p className="text-sm text-stone-600 mt-1">
          Personalize e baixe imagens em alta resolução (PNG) para enviar pelo WhatsApp ou imprimir.
        </p>
      </div>

      <SiteQrCodeCard slug={wedding.slug} coupleNames={`${wedding.nome_1} & ${wedding.nome_2}`} />

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <div className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4">
          <h2 className="font-semibold text-stone-900 text-base flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#B08D57]" />
            Personalizar arte
          </h2>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleKindChange("save_the_date")}
              className={`py-2.5 rounded-xl text-xs font-semibold border transition ${
                kind === "save_the_date"
                  ? "bg-[#B08D57] text-white border-transparent"
                  : "bg-white text-stone-700 border-stone-300"
              }`}
            >
              Save the Date
            </button>
            <button
              type="button"
              onClick={() => handleKindChange("convite")}
              className={`py-2.5 rounded-xl text-xs font-semibold border transition ${
                kind === "convite"
                  ? "bg-[#B08D57] text-white border-transparent"
                  : "bg-white text-stone-700 border-stone-300"
              }`}
            >
              Convite Digital
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Estilo</label>
              <select
                value={style}
                onChange={(e) => setStyle(e.target.value as InviteStyle)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
              >
                <option value="moldura">Clássico Moldura</option>
                <option value="editorial">Editorial</option>
                <option value="minimalista">Minimalista</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Formato</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as InviteFormat)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
              >
                <option value="feed">Feed / WhatsApp (4:5)</option>
                <option value="stories">Stories / Status (9:16)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">Título superior</label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">Frase do convite</label>
            <textarea
              rows={2}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">Texto do rodapé</label>
            <input
              type="text"
              value={footerNote}
              onChange={(e) => setFooterNote(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={includeQr}
              onChange={(e) => setIncludeQr(e.target.checked)}
              className="rounded border-stone-300"
            />
            Incluir QR Code do site na imagem
          </label>

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#B08D57] text-white text-xs font-semibold hover:bg-[#997845] transition"
            >
              <Download className="w-4 h-4" />
              Baixar imagem (PNG)
            </button>
            <WhatsAppShareButton text={shareText} label="Enviar texto no WhatsApp" />
          </div>
        </div>

        <div className="rounded-3xl bg-white border border-stone-200 p-4 flex flex-col items-center gap-3">
          <p className="text-xs font-medium text-stone-500">Pré-visualização em tempo real</p>
          <canvas
            ref={canvasRef}
            className="w-full max-w-sm rounded-2xl shadow-sm border border-stone-200"
          />
        </div>
      </div>
    </div>
  );
}

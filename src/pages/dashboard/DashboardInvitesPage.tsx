import { Download, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { READY_TEXTS } from "../../data/readyTexts";
import { dataService } from "../../services";
import type { WeddingEvent } from "../../types/wedding";
import {
  renderInviteToCanvas,
  type InviteFormat,
  type InviteKind,
  type InviteStyle
} from "../../utils/inviteCanvas";
import { useDashboard } from "./DashboardLayout";

const KIND_DEFAULTS: Record<InviteKind, { headline: string; subtitle: string; footerNote: string }> = {
  save_the_date: {
    headline: "Save the Date",
    subtitle: "Reserve esta data especial no seu calendário! Em breve enviaremos todos os detalhes.",
    footerNote: "Acesse nosso site para acompanhar a contagem regressiva"
  },
  convite: {
    headline: "Convite de Casamento",
    subtitle: "Com muita alegria, convidamos você para celebrar o dia mais especial das nossas vidas.",
    footerNote: "Confirme sua presença pelo QR Code ou no link abaixo"
  },
  evento: {
    headline: "Você é nosso convidado",
    subtitle: "Venha celebrar esse momento especial conosco antes do grande dia!",
    footerNote: "Confira mais detalhes no nosso site"
  },
  adiamento: {
    headline: "Comunicado de Nova Data",
    subtitle: "Nosso amor continua firme e decidimos remarcar a data para celebrarmos juntos da melhor forma.",
    footerNote: "Todos os detalhes atualizados estão no nosso site"
  }
};

export function DashboardInvitesPage() {
  const { wedding } = useDashboard();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [events, setEvents] = useState<WeddingEvent[]>([]);

  const [kind, setKind] = useState<InviteKind>("save_the_date");
  const [style, setStyle] = useState<InviteStyle>("moldura");
  const [format, setFormat] = useState<InviteFormat>("feed");
  const [headline, setHeadline] = useState(KIND_DEFAULTS.save_the_date.headline);
  const [subtitle, setSubtitle] = useState(KIND_DEFAULTS.save_the_date.subtitle);
  const [footerNote, setFooterNote] = useState(KIND_DEFAULTS.save_the_date.footerNote);
  const [includeQr, setIncludeQr] = useState(true);
  const [selectedEventId, setSelectedEventId] = useState("");
  const [novaData, setNovaData] = useState(wedding.data);
  const [novaHora, setNovaHora] = useState(wedding.hora);

  const adiamentoTemplates = READY_TEXTS.filter((t) => t.categoria === "adiamento");

  useEffect(() => {
    void dataService.getEvents(wedding.id).then((list) => {
      setEvents(list);
      const preWedding = list.find((e) => e.tipo !== "cerimonia" && e.tipo !== "festa") ?? list[0];
      if (preWedding) setSelectedEventId(preWedding.id);
    });
  }, [wedding.id]);

  const handleKindChange = (next: InviteKind) => {
    setKind(next);
    setHeadline(KIND_DEFAULTS[next].headline);
    setSubtitle(KIND_DEFAULTS[next].subtitle);
    setFooterNote(KIND_DEFAULTS[next].footerNote);
  };

  useEffect(() => {
    if (!canvasRef.current) return;
    void renderInviteToCanvas(canvasRef.current, wedding, events, {
      kind,
      style,
      format,
      headline,
      subtitle,
      footerNote,
      includeQr,
      eventId: selectedEventId || undefined,
      novaData,
      novaHora
    });
  }, [wedding, events, kind, style, format, headline, subtitle, footerNote, includeQr, selectedEventId, novaData, novaHora]);

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const url = canvasRef.current.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${kind}-${wedding.slug}-${format}.png`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-stone-900">
            Editor de Convites &amp; Comunicados
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Crie Save the Date, convite oficial, convites de chá/eventos pré-casamento e comunicado de adiamento em PNG com QR Code.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownload}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#B08D57] text-white text-sm font-medium hover:bg-[#997845]"
        >
          <Download className="w-4 h-4" />
          Baixar imagem PNG
        </button>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <div className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-2">Tipo de arte</label>
            <div className="grid grid-cols-2 gap-2">
              {([
                ["save_the_date", "Save the Date"],
                ["convite", "Convite Oficial"],
                ["evento", "Evento Pré-Casamento"],
                ["adiamento", "Comunicado de Adiamento"]
              ] as const).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => handleKindChange(k)}
                  className={`px-3 py-2 rounded-xl text-xs font-medium border transition ${
                    kind === k
                      ? "bg-stone-900 text-white border-stone-900"
                      : "bg-white text-stone-700 border-stone-200 hover:bg-stone-50"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 mb-2">Modelo visual (6 estilos)</label>
            <div className="grid grid-cols-3 gap-2">
              {([
                ["moldura", "Moldura"],
                ["editorial", "Editorial"],
                ["minimalista", "Minimalista"],
                ["botanico", "Botânico"],
                ["dourado", "Dourado"],
                ["noturno", "Noturno"]
              ] as const).map(([s, label]) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStyle(s)}
                  className={`px-3 py-2 rounded-xl text-xs font-medium border transition ${
                    style === s
                      ? "bg-[#B08D57] text-white border-[#B08D57]"
                      : "bg-white text-stone-700 border-stone-200 hover:bg-stone-50"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 mb-2">Formato</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setFormat("feed")}
                className={`flex-1 py-2 rounded-xl text-xs font-medium border ${
                  format === "feed" ? "bg-stone-900 text-white border-stone-900" : "border-stone-200 text-stone-700"
                }`}
              >
                Feed / WhatsApp (4:5)
              </button>
              <button
                type="button"
                onClick={() => setFormat("stories")}
                className={`flex-1 py-2 rounded-xl text-xs font-medium border ${
                  format === "stories" ? "bg-stone-900 text-white border-stone-900" : "border-stone-200 text-stone-700"
                }`}
              >
                Stories (9:16)
              </button>
            </div>
          </div>

          {kind === "evento" && events.length > 0 && (
            <div>
              <label htmlFor="DashboardInvitesPage-b1" className="block text-xs font-medium text-stone-600 mb-1">Evento</label>
              <select id="DashboardInvitesPage-b1"
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.nome} ({ev.data})
                  </option>
                ))}
              </select>
            </div>
          )}

          {kind === "adiamento" && (
            <div className="space-y-3 rounded-2xl bg-amber-50/70 border border-amber-200 p-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="DashboardInvitesPage-b2" className="block text-xs font-medium text-stone-600 mb-1">Nova data</label>
                  <input id="DashboardInvitesPage-b2"
                    type="date"
                    value={novaData}
                    onChange={(e) => setNovaData(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="DashboardInvitesPage-b3" className="block text-xs font-medium text-stone-600 mb-1">Novo horário</label>
                  <input id="DashboardInvitesPage-b3"
                    type="time"
                    value={novaHora}
                    onChange={(e) => setNovaHora(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-sm"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {adiamentoTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSubtitle(tpl.texto)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-amber-300 text-[11px] text-amber-900 hover:bg-amber-100"
                  >
                    <Sparkles className="w-3 h-3" />
                    Usar texto: {tpl.titulo}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label htmlFor="DashboardInvitesPage-b4" className="block text-xs font-medium text-stone-600 mb-1">Título superior</label>
            <input id="DashboardInvitesPage-b4"
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="DashboardInvitesPage-b5" className="block text-xs font-medium text-stone-600 mb-1">Mensagem principal</label>
            <textarea id="DashboardInvitesPage-b5"
              rows={3}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="DashboardInvitesPage-b6" className="block text-xs font-medium text-stone-600 mb-1">Rodapé</label>
            <input id="DashboardInvitesPage-b6"
              type="text"
              value={footerNote}
              onChange={(e) => setFooterNote(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={includeQr}
              onChange={(e) => setIncludeQr(e.target.checked)}
              className="rounded accent-[#B08D57]"
            />
            Incluir QR Code apontando para o site do casal
          </label>
        </div>

        <div className="rounded-3xl bg-white border border-stone-200 p-4 flex flex-col items-center">
          <canvas
            ref={canvasRef}
            className="w-full max-w-[380px] h-auto rounded-2xl shadow-md border border-stone-100"
          />
        </div>
      </div>
    </div>
  );
}

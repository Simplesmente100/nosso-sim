import {
  CalendarCheck2,
  Camera,
  Check,
  Copy,
  ExternalLink,
  Gift,
  MessageSquareHeart
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Countdown } from "../../components/Countdown";
import { WhatsAppShareButton } from "../../components/WhatsAppShareButton";
import { dataService } from "../../services";
import type { GiftContribution, GuestMessage, Photo, RsvpResponse } from "../../types/wedding";
import { formatCurrency, formatWeddingDate, getPublicCoupleUrl } from "../../utils/format";
import { useDashboard } from "./DashboardLayout";

export function DashboardOverviewPage() {
  const { wedding } = useDashboard();
  const [rsvps, setRsvps] = useState<RsvpResponse[]>([]);
  const [messages, setMessages] = useState<GuestMessage[]>([]);
  const [contributions, setContributions] = useState<GiftContribution[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    Promise.all([
      dataService.getRsvps(wedding.id),
      dataService.getAllMessages(wedding.id),
      dataService.getContributions(wedding.id),
      dataService.getPhotos(wedding.id)
    ]).then(([r, m, c, p]) => {
      setRsvps(r);
      setMessages(m);
      setContributions(c);
      setPhotos(p);
    });
  }, [wedding.id]);

  const publicUrl = getPublicCoupleUrl(wedding.slug);
  const confirmedGuests = rsvps.filter((r) => r.vai_comparecer);
  const totalPeople = confirmedGuests.reduce((acc, r) => acc + r.adultos + r.criancas, 0);
  const pendingMessages = messages.filter((m) => m.status === "pendente").length;
  const totalConfirmedGifts = contributions
    .filter((c) => c.status === "confirmado")
    .reduce((acc, c) => acc + c.valor, 0);
  const totalPendingGifts = contributions
    .filter((c) => c.status === "informado")
    .reduce((acc, c) => acc + c.valor, 0);

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-3xl font-semibold text-stone-900">
            Olá, {wedding.nome_1} &amp; {wedding.nome_2}!
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Casamento em {formatWeddingDate(wedding.data)} • Status:{" "}
            <strong className={wedding.publicado ? "text-emerald-700" : "text-amber-700"}>
              {wedding.publicado ? "Publicado" : "Rascunho"}
            </strong>
          </p>
        </div>

        <Link
          to={`/casal/${wedding.slug}`}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 transition self-start"
        >
          Abrir site público <ExternalLink className="w-4 h-4" />
        </Link>
      </div>

      {/* Countdown & Share */}
      <div className="rounded-3xl bg-white border border-stone-200/80 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="text-center space-y-3">
          <p className="text-xs uppercase tracking-[0.2em] text-stone-500 font-semibold">
            Contagem regressiva
          </p>
          <Countdown
            date={wedding.data}
            time={wedding.hora}
            accentColor={wedding.cores.primaria}
          />
        </div>

        <div className="pt-4 border-t border-stone-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex-1 flex items-center gap-2 bg-stone-50 border border-stone-200 rounded-full px-4 py-2 text-xs text-stone-600 overflow-hidden">
            <span className="truncate">{publicUrl}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-stone-300 bg-white text-xs font-medium text-stone-800 hover:bg-stone-50 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "Link copiado!" : "Copiar link"}
            </button>
            <WhatsAppShareButton
              text={`Nosso site de casamento está no ar! Veja os detalhes, confirme sua presença e confira nossa lista de presentes: ${publicUrl}`}
              label="Enviar no WhatsApp"
              className="text-xs py-2"
            />
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/painel/confirmacoes"
          className="rounded-2xl bg-white border border-stone-200/80 p-5 shadow-xs hover:shadow-md transition space-y-2"
        >
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-xs font-medium">Presenças confirmadas</span>
            <CalendarCheck2 className="w-4 h-4 text-[#B08D57]" />
          </div>
          <p className="font-serif-display text-3xl font-semibold text-stone-900">{totalPeople}</p>
          <p className="text-xs text-stone-500">
            {confirmedGuests.length} respostas positivas ({rsvps.length} total)
          </p>
        </Link>

        <Link
          to="/painel/presentes"
          className="rounded-2xl bg-white border border-stone-200/80 p-5 shadow-xs hover:shadow-md transition space-y-2"
        >
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-xs font-medium">Presentes confirmados</span>
            <Gift className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-serif-display text-3xl font-semibold text-stone-900">
            {formatCurrency(totalConfirmedGifts)}
          </p>
          <p className="text-xs text-stone-500">
            {totalPendingGifts > 0
              ? `+ ${formatCurrency(totalPendingGifts)} aguardando conferência`
              : "Nenhuma pendência"}
          </p>
        </Link>

        <Link
          to="/painel/recados"
          className="rounded-2xl bg-white border border-stone-200/80 p-5 shadow-xs hover:shadow-md transition space-y-2"
        >
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-xs font-medium">Mural de recados</span>
            <MessageSquareHeart className="w-4 h-4 text-rose-500" />
          </div>
          <p className="font-serif-display text-3xl font-semibold text-stone-900">
            {messages.length}
          </p>
          <p className="text-xs text-stone-500">
            {pendingMessages > 0
              ? `${pendingMessages} aguardando aprovação`
              : "Todos moderados"}
          </p>
        </Link>

        <Link
          to="/painel/fotos"
          className="rounded-2xl bg-white border border-stone-200/80 p-5 shadow-xs hover:shadow-md transition space-y-2"
        >
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-xs font-medium">Galeria de fotos</span>
            <Camera className="w-4 h-4 text-sky-600" />
          </div>
          <p className="font-serif-display text-3xl font-semibold text-stone-900">
            {photos.length}
          </p>
          <p className="text-xs text-stone-500">Fotos publicadas no álbum</p>
        </Link>
      </div>
    </div>
  );
}

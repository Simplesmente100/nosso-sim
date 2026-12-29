import {
  CalendarCheck2,
  Camera,
  Check,
  Copy,
  ExternalLink,
  Gift,
  Lock,
  MessageSquareHeart,
  QrCode,
  Users
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Countdown } from "../../components/Countdown";
import { SiteQrCodeCard } from "../../components/SiteQrCodeCard";
import { WhatsAppShareButton } from "../../components/WhatsAppShareButton";
import { dataService } from "../../services";
import type { GiftContribution, Guest, GuestMessage, Photo, RsvpResponse } from "../../types/wedding";
import { formatCurrency, formatWeddingDate, getPublicCoupleUrl } from "../../utils/format";
import { useDashboard } from "./DashboardLayout";

export function DashboardOverviewPage() {
  const { wedding } = useDashboard();
  const [rsvps, setRsvps] = useState<RsvpResponse[]>([]);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [messages, setMessages] = useState<GuestMessage[]>([]);
  const [contributions, setContributions] = useState<GiftContribution[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    Promise.all([
      dataService.getRsvps(wedding.id),
      dataService.getGuests(wedding.id),
      dataService.getAllMessages(wedding.id),
      dataService.getContributions(wedding.id),
      dataService.getPhotos(wedding.id)
    ]).then(([r, g, m, c, p]) => {
      setRsvps(r);
      setGuests(g);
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
      <div className="rounded-3xl bg-white border border-stone-200 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs uppercase tracking-[0.2em] font-semibold text-[#B08D57]">
              Painel do Casal
            </span>
            {wedding.protegido_senha && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[11px] font-medium">
                <Lock className="w-3 h-3" />
                Site com senha
              </span>
            )}
            {wedding.rsvp_fechado && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[11px] font-medium">
                RSVP fechado
              </span>
            )}
          </div>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-stone-900">
            {wedding.nome_1} &amp; {wedding.nome_2}
          </h1>
          <p className="text-sm text-stone-600">{formatWeddingDate(wedding.data)}</p>
          <div className="flex flex-wrap gap-2 pt-2">
            <Link
              to={`/casal/${wedding.slug}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#B08D57] text-white text-xs font-semibold hover:bg-[#997845] transition"
            >
              Abrir site
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-stone-300 text-stone-700 text-xs font-medium hover:bg-stone-50"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "Copiado!" : "Copiar link"}
            </button>
            <WhatsAppShareButton
              text={`Nosso site de casamento já está no ar! Acesse: ${publicUrl}`}
              label="Enviar no WhatsApp"
            />
          </div>
        </div>

        <Countdown date={wedding.data} time={wedding.hora} accentColor={wedding.cores.primaria} />
      </div>

      {/* KPIs */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/painel/confirmacoes"
          className="rounded-3xl bg-white border border-stone-200 p-5 hover:border-[#B08D57]/60 transition space-y-2"
        >
          <div className="flex items-center justify-between text-stone-500 text-xs">
            <span>Confirmados</span>
            <CalendarCheck2 className="w-4 h-4 text-[#B08D57]" />
          </div>
          <p className="text-3xl font-bold text-stone-900">{totalPeople}</p>
          <p className="text-xs text-stone-500">
            {confirmedGuests.length} confirmações • {guests.length} na lista
          </p>
        </Link>

        <Link
          to="/painel/presentes"
          className="rounded-3xl bg-white border border-stone-200 p-5 hover:border-[#B08D57]/60 transition space-y-2"
        >
          <div className="flex items-center justify-between text-stone-500 text-xs">
            <span>Presentes PIX</span>
            <Gift className="w-4 h-4 text-[#B08D57]" />
          </div>
          <p className="text-2xl font-bold text-stone-900">{formatCurrency(totalConfirmedGifts)}</p>
          <p className="text-xs text-stone-500">
            + {formatCurrency(totalPendingGifts)} aguardando conferência
          </p>
        </Link>

        <Link
          to="/painel/recados"
          className="rounded-3xl bg-white border border-stone-200 p-5 hover:border-[#B08D57]/60 transition space-y-2"
        >
          <div className="flex items-center justify-between text-stone-500 text-xs">
            <span>Recados</span>
            <MessageSquareHeart className="w-4 h-4 text-[#B08D57]" />
          </div>
          <p className="text-3xl font-bold text-stone-900">{messages.length}</p>
          <p className="text-xs text-stone-500">{pendingMessages} aguardando aprovação</p>
        </Link>

        <Link
          to="/painel/fotos"
          className="rounded-3xl bg-white border border-stone-200 p-5 hover:border-[#B08D57]/60 transition space-y-2"
        >
          <div className="flex items-center justify-between text-stone-500 text-xs">
            <span>Fotos &amp; Vídeos</span>
            <Camera className="w-4 h-4 text-[#B08D57]" />
          </div>
          <p className="text-3xl font-bold text-stone-900">{photos.length}</p>
          <p className="text-xs text-stone-500">{wedding.videos.length} vídeo(s) publicados</p>
        </Link>
      </div>

      {/* QR Code & Quick Actions */}
      <div className="grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <SiteQrCodeCard slug={wedding.slug} coupleNames={`${wedding.nome_1} & ${wedding.nome_2}`} />
        </div>
        <div className="rounded-3xl bg-white border border-stone-200 p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-[#B08D57]/15 text-[#B08D57] flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <h3 className="font-serif-display text-xl font-semibold text-stone-900">
              Save the Date &amp; Convite Digital
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              Gere artes prontas para WhatsApp e Instagram Stories com as cores do seu tema e QR Code.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <Link
              to="/painel/convites"
              className="w-full py-2.5 px-4 rounded-full bg-[#B08D57] text-white text-xs font-semibold text-center hover:bg-[#997845] transition"
            >
              Criar convite digital
            </Link>
            <Link
              to="/painel/padrinhos"
              className="w-full py-2.5 px-4 rounded-full border border-stone-300 text-stone-700 text-xs font-medium text-center hover:bg-stone-50 transition inline-flex items-center justify-center gap-1.5"
            >
              <Users className="w-3.5 h-3.5" />
              Gerenciar padrinhos
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

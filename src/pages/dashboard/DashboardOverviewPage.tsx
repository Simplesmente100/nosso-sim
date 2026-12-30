import {
  BarChart3,
  Bell,
  CalendarCheck2,
  Check,
  CheckCheck,
  Copy,
  Eye,
  Gift,
  ListChecks,
  Mail,
  MessageSquareHeart,
  Share2,
  Wallet
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { SiteQrCodeCard } from "../../components/SiteQrCodeCard";
import { WeddingUsageMeter } from "../../components/WeddingUsageMeter";
import { dataService } from "../../services";
import type {
  BudgetItem,
  ChecklistTask,
  GiftContribution,
  GuestMessage,
  Poll,
  PollVote,
  RsvpResponse,
  SiteVisit
} from "../../types/wedding";
import { buildWhatsAppShareUrl, formatCurrency, formatWeddingDate, getPublicCoupleUrl } from "../../utils/format";
import { buildDashboardNotifications, calculateBudgetSummary } from "../../utils/planning";
import { useDashboard } from "./DashboardLayout";
import { OnboardingCard } from "../../components/OnboardingCard";

export function DashboardOverviewPage() {
  const { wedding, updateWeddingState } = useDashboard();
  const [rsvps, setRsvps] = useState<RsvpResponse[]>([]);
  const [messages, setMessages] = useState<GuestMessage[]>([]);
  const [contributions, setContributions] = useState<GiftContribution[]>([]);
  const [checklist, setChecklist] = useState<ChecklistTask[]>([]);
  const [budget, setBudget] = useState<BudgetItem[]>([]);
  const [polls, setPolls] = useState<Poll[]>([]);
  const [votes, setVotes] = useState<PollVote[]>([]);
  const [visits, setVisits] = useState<SiteVisit[]>([]);
  const [copied, setCopied] = useState(false);
  const [notifEmail, setNotifEmail] = useState(wedding.notificacoes_email || "");
  const [savingEmail, setSavingEmail] = useState(false);

  const publicUrl = getPublicCoupleUrl(wedding.slug);

  useEffect(() => {
    let active = true;
    Promise.all([
      dataService.getRsvps(wedding.id),
      dataService.getAllMessages(wedding.id),
      dataService.getContributions(wedding.id),
      dataService.getChecklist(wedding.id),
      dataService.getBudgetItems(wedding.id),
      dataService.getPolls(wedding.id),
      dataService.getPollVotes(wedding.id),
      dataService.getVisits(wedding.id)
    ]).then(([r, m, c, ch, b, p, v, vis]) => {
      if (!active) return;
      setRsvps(r);
      setMessages(m);
      setContributions(c);
      setChecklist(ch);
      setBudget(b);
      setPolls(p);
      setVotes(v);
      setVisits(vis);
    });
    return () => {
      active = false;
    };
  }, [wedding.id]);

  const confirmedPeople = rsvps
    .filter((r) => r.vai_comparecer)
    .reduce((acc, r) => acc + r.adultos + r.criancas, 0);
  const declinedCount = rsvps.filter((r) => !r.vai_comparecer).length;
  const totalGiftsValue = contributions.reduce(
    (acc, c) => acc + (Number(c.valor) || 0) + (Number(c.valor_extra) || 0),
    0
  );
  const pendingMessages = messages.filter((m) => m.status === "pendente").length;
  const totalVisits = visits.reduce((acc, v) => acc + v.visitas, 0);

  const visitsByPage = useMemo(() => {
    const map = new Map<string, number>();
    for (const v of visits) {
      map.set(v.pagina, (map.get(v.pagina) ?? 0) + v.visitas);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [visits]);

  const checklistPct = useMemo(() => {
    if (checklist.length === 0) return 0;
    const done = checklist.filter((t) => t.status === "concluida").length;
    return Math.round((done / checklist.length) * 100);
  }, [checklist]);

  const budgetSummary = useMemo(
    () =>
      calculateBudgetSummary(
        budget,
        wedding.orcamento_meta,
        wedding.orcamento_reserva_pct,
        wedding.data
      ),
    [budget, wedding.orcamento_meta, wedding.orcamento_reserva_pct, wedding.data]
  );

  const notifications = useMemo(
    () =>
      buildDashboardNotifications({
        rsvps,
        messages,
        contributions,
        votes,
        polls,
        readAt: wedding.notificacoes_lidas_em
      }),
    [rsvps, messages, contributions, votes, polls, wedding.notificacoes_lidas_em]
  );

  const handleCopy = async () => {
    await navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleMarkAllRead = async () => {
    const updated = await dataService.updateWedding(wedding.id, {
      notificacoes_lidas_em: new Date().toISOString()
    });
    updateWeddingState(updated);
  };

  const handleSaveNotifEmail = async () => {
    setSavingEmail(true);
    try {
      const updated = await dataService.updateWedding(wedding.id, {
        notificacoes_email: notifEmail.trim()
      });
      updateWeddingState(updated);
    } finally {
      setSavingEmail(false);
    }
  };

  const mailtoSummaryHref = useMemo(() => {
    const to = encodeURIComponent(notifEmail.trim());
    const subject = encodeURIComponent(`Resumo do casamento ${wedding.nome_1} & ${wedding.nome_2}`);
    const body = encodeURIComponent(
      [
        `Resumo atualizado — ${wedding.nome_1} & ${wedding.nome_2} (${formatWeddingDate(wedding.data)})`,
        `• Visitas ao site: ${totalVisits}`,
        `• Presenças confirmadas: ${confirmedPeople} pessoa(s) (${declinedCount} recusa(s))`,
        `• Presentes via PIX: ${formatCurrency(totalGiftsValue)} (${contributions.length} contribuição(ões))`,
        `• Recados pendentes: ${pendingMessages}`,
        `• Checklist concluído: ${checklistPct}%`,
        `• Orçamento pago: ${formatCurrency(budgetSummary.pago)} de ${formatCurrency(budgetSummary.contratado || budgetSummary.previsto)}`,
        `Site: ${publicUrl}`
      ].join("\n")
    );
    return `mailto:${to}?subject=${subject}&body=${body}`;
  }, [
    notifEmail,
    wedding,
    totalVisits,
    confirmedPeople,
    declinedCount,
    totalGiftsValue,
    contributions.length,
    pendingMessages,
    checklistPct,
    budgetSummary,
    publicUrl
  ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#B08D57] font-semibold">
            Painel de Planejamento
          </p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-stone-900 mt-1">
            {wedding.nome_1} &amp; {wedding.nome_2}
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            {formatWeddingDate(wedding.data)}
            {wedding.hora ? ` às ${wedding.hora}` : ""} •{" "}
            {wedding.publicado ? "Site publicado" : "Rascunho privado"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-stone-300 bg-white text-stone-700 text-xs font-medium hover:bg-stone-50"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Link copiado!" : "Copiar link"}
          </button>
          <a
            href={buildWhatsAppShareUrl(
              `Oi! Nosso site de casamento já está no ar 💕 Confira os detalhes e confirme sua presença: ${publicUrl}`
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
          >
            <Share2 className="w-3.5 h-3.5" />
            WhatsApp
          </a>
        </div>
      </div>

      <OnboardingCard wedding={wedding} />

      {/* KPIs principais */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl bg-white border border-stone-200 p-5">
          <div className="flex items-center justify-between text-stone-500 text-xs">
            <span>Visitas ao site</span>
            <Eye className="w-4 h-4 text-[#B08D57]" />
          </div>
          <p className="text-3xl font-semibold text-stone-900 mt-2">{totalVisits}</p>
          <p className="text-xs text-stone-500 mt-1">
            {votes.length} voto(s) em {polls.length} enquete(s)
          </p>
        </div>

        <Link
          to="/painel/confirmacoes"
          className="rounded-3xl bg-white border border-stone-200 p-5 hover:border-[#B08D57] transition"
        >
          <div className="flex items-center justify-between text-stone-500 text-xs">
            <span>Presenças confirmadas</span>
            <CalendarCheck2 className="w-4 h-4 text-[#B08D57]" />
          </div>
          <p className="text-3xl font-semibold text-stone-900 mt-2">{confirmedPeople}</p>
          <p className="text-xs text-stone-500 mt-1">
            {rsvps.length} respostas ({declinedCount} recusas)
          </p>
        </Link>

        <Link
          to="/painel/presentes"
          className="rounded-3xl bg-white border border-stone-200 p-5 hover:border-[#B08D57] transition"
        >
          <div className="flex items-center justify-between text-stone-500 text-xs">
            <span>Presentes via PIX</span>
            <Gift className="w-4 h-4 text-[#B08D57]" />
          </div>
          <p className="text-3xl font-semibold text-stone-900 mt-2">
            {formatCurrency(totalGiftsValue)}
          </p>
          <p className="text-xs text-stone-500 mt-1">
            {contributions.length} contribuição(ões)
          </p>
        </Link>

        <Link
          to="/painel/recados"
          className="rounded-3xl bg-white border border-stone-200 p-5 hover:border-[#B08D57] transition"
        >
          <div className="flex items-center justify-between text-stone-500 text-xs">
            <span>Recados dos convidados</span>
            <MessageSquareHeart className="w-4 h-4 text-[#B08D57]" />
          </div>
          <p className="text-3xl font-semibold text-stone-900 mt-2">{messages.length}</p>
          <p className="text-xs text-stone-500 mt-1">
            {pendingMessages > 0 ? `${pendingMessages} aguardando aprovação` : "Tudo moderado"}
          </p>
        </Link>
      </div>

      {/* Progresso de Planejamento (Checklist & Orçamento) */}
      <div className="grid md:grid-cols-2 gap-4">
        <Link
          to="/painel/checklist"
          className="rounded-3xl bg-white border border-stone-200 p-6 space-y-3 hover:border-[#B08D57] transition"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-semibold text-stone-900 text-sm">
              <ListChecks className="w-4 h-4 text-[#B08D57]" />
              Checklist de tarefas
            </span>
            <span className="text-xs font-semibold text-[#8A6C3D]">{checklistPct}%</span>
          </div>
          <div className="h-2.5 rounded-full bg-stone-100 overflow-hidden">
            <div className="h-full rounded-full bg-[#B08D57]" style={{ width: `${checklistPct}%` }} />
          </div>
          <p className="text-xs text-stone-500">
            {checklist.filter((t) => t.status === "concluida").length} de {checklist.length} tarefas concluídas
          </p>
        </Link>

        <Link
          to="/painel/orcamento"
          className="rounded-3xl bg-white border border-stone-200 p-6 space-y-3 hover:border-[#B08D57] transition"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-semibold text-stone-900 text-sm">
              <Wallet className="w-4 h-4 text-[#B08D57]" />
              Orçamento & Reserva
            </span>
            <span className="text-xs font-semibold text-emerald-700">
              Pago: {formatCurrency(budgetSummary.pago)}
            </span>
          </div>
          <p className="text-xs text-stone-600">
            Previsto: <strong>{formatCurrency(budgetSummary.previsto)}</strong> • Contratado:{" "}
            <strong>{formatCurrency(budgetSummary.contratado)}</strong> • Guardar/mês:{" "}
            <strong>{formatCurrency(budgetSummary.guardarPorMes)}</strong>
          </p>
        </Link>
      </div>

      {/* Notificações + Estatísticas de páginas */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-3xl bg-white border border-stone-200 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-[#B08D57]" />
              <h2 className="font-semibold text-stone-900">Notificações do painel</h2>
              {notifications.unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-xs font-semibold">
                  {notifications.unreadCount} nova(s)
                </span>
              )}
            </div>
            {notifications.unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void handleMarkAllRead()}
                className="inline-flex items-center gap-1.5 text-xs text-[#8A6C3D] font-medium hover:underline"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Marcar tudo como lido
              </button>
            )}
          </div>

          {notifications.items.length === 0 ? (
            <p className="text-sm text-stone-500 py-4">
              Nenhuma atividade recente ainda. Quando convidados confirmarem presença, enviarem recados ou presentes, tudo aparece aqui.
            </p>
          ) : (
            <div className="divide-y divide-stone-100 max-h-80 overflow-y-auto">
              {notifications.items.slice(0, 10).map((n) => (
                <Link
                  key={n.id}
                  to={n.link}
                  className="py-3 flex items-start justify-between gap-3 hover:bg-stone-50 px-2 rounded-xl transition"
                >
                  <div>
                    <p className="text-sm font-medium text-stone-900 flex items-center gap-2">
                      {!n.lida && <span className="w-2 h-2 rounded-full bg-[#B08D57] shrink-0" />}
                      {n.titulo}
                    </p>
                    <p className="text-xs text-stone-500 mt-0.5">{n.descricao}</p>
                  </div>
                  <span className="text-[11px] text-stone-400 shrink-0">
                    {new Date(n.criado_em).toLocaleDateString("pt-BR")}
                  </span>
                </Link>
              ))}
            </div>
          )}

          {/* E-mail da assessoria / resumo */}
          <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center gap-2">
            <input
              type="email"
              value={notifEmail}
              onChange={(e) => setNotifEmail(e.target.value)}
              placeholder="E-mail da assessoria ou casal para envio de resumo"
              className="flex-1 min-w-[200px] rounded-xl border border-stone-300 px-3 py-1.5 text-xs"
            />
            <button
              type="button"
              onClick={() => void handleSaveNotifEmail()}
              disabled={savingEmail}
              className="px-3.5 py-1.5 rounded-full bg-stone-900 text-white text-xs font-medium"
            >
              {savingEmail ? "Salvando..." : "Salvar"}
            </button>
            <a
              href={mailtoSummaryHref}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-stone-300 text-stone-700 text-xs font-medium hover:bg-stone-50"
            >
              <Mail className="w-3.5 h-3.5" />
              Enviar resumo por e-mail
            </a>
          </div>
        </div>

        {/* Páginas mais visitadas + QR Code */}
        <div className="space-y-6">
          <div className="rounded-3xl bg-white border border-stone-200 p-6 space-y-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#B08D57]" />
              <h2 className="font-semibold text-stone-900 text-sm">Páginas mais acessadas</h2>
            </div>
            {visitsByPage.length === 0 ? (
              <p className="text-xs text-stone-500">Ainda sem acessos registrados.</p>
            ) : (
              <div className="space-y-2">
                {visitsByPage.map(([page, count]) => (
                  <div key={page} className="flex items-center justify-between text-xs">
                    <span className="capitalize text-stone-700">{page}</span>
                    <span className="font-semibold text-stone-900">{count} visitas</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <WeddingUsageMeter weddingId={wedding.id} />

          <SiteQrCodeCard
            slug={wedding.slug}
            coupleNames={`${wedding.nome_1} & ${wedding.nome_2}`}
          />
        </div>
      </div>
    </div>
  );
}

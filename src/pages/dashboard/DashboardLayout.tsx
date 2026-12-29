import {
  BarChart3,
  Calculator,
  Download,
  PartyPopper,
  CalendarCheck2,
  Camera,
  CheckCircle2,
  ExternalLink,
  Gift,
  Heart,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  MessageSquareHeart,
  Palette,
  QrCode,
  ShieldCheck,
  Users,
  Wallet,
  X
} from "lucide-react";
import { createContext, useContext, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { dataService } from "../../services";
import type { MemberInvite, Wedding } from "../../types/wedding";
import { ROLE_LABELS } from "../../utils/planning";

interface DashboardContextValue {
  wedding: Wedding;
  refreshWedding: () => Promise<void>;
  reloadWeddings: () => Promise<void>;
  updateWeddingState: (updated: Wedding) => void;
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error("useDashboard deve ser usado dentro de DashboardLayout.");
  return ctx;
}

const NAV_LINKS = [
  { to: "/painel", label: "Visão Geral & Estatísticas", icon: LayoutDashboard, end: true },
  { to: "/painel/checklist", label: "Checklist de Tarefas", icon: ListChecks },
  { to: "/painel/orcamento", label: "Orçamento", icon: Wallet },
  { to: "/painel/calculadoras", label: "Calculadoras", icon: Calculator },
  { to: "/painel/site", label: "Site, Temas, Live & Clima", icon: Palette },
  { to: "/painel/enquetes", label: "Enquetes", icon: BarChart3 },
  { to: "/painel/padrinhos", label: "Padrinhos & Homenagens", icon: Users },
  { to: "/painel/fotos", label: "Galeria de Fotos", icon: Camera },
  { to: "/painel/confirmacoes", label: "Convidados & RSVP", icon: CalendarCheck2 },
  { to: "/painel/presentes", label: "Presentes, Chás & PIX", icon: Gift },
  { to: "/painel/recados", label: "Moderação de Recados", icon: MessageSquareHeart },
  { to: "/painel/convites", label: "Editor de Convites", icon: QrCode },
  { to: "/painel/festa", label: "Festa, Telão & Monograma", icon: PartyPopper },
  { to: "/painel/equipe", label: "Equipe & Assessoria", icon: ShieldCheck },
  { to: "/painel/exportar", label: "Exportar & Recordação", icon: Download },
  { to: "/painel/conta", label: "Conta & Privacidade", icon: ShieldCheck }
];

export function DashboardLayout() {
  const { user, loading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const [weddings, setWeddings] = useState<Wedding[]>([]);
  const [selectedWeddingId, setSelectedWeddingId] = useState<string | null>(null);
  const [pendingInvites, setPendingInvites] = useState<MemberInvite[]>([]);
  const [loading, setLoading] = useState(true);
  const [mobileMenu, setMobileMenu] = useState(false);

  const wedding =
    weddings.find((w) => w.id === selectedWeddingId) ?? weddings[0] ?? null;

  async function refreshWedding() {
    if (!user) return;
    const [list, invites] = await Promise.all([
      dataService.getMyWeddings(user.id),
      dataService.getMyPendingInvites()
    ]);
    setWeddings(list);
    setPendingInvites(invites);
    if (list.length > 0 && !list.some((w) => w.id === selectedWeddingId)) {
      setSelectedWeddingId(list[0].id);
    }
  }

  function updateWeddingState(updated: Wedding) {
    setWeddings((prev) => prev.map((w) => (w.id === updated.id ? updated : w)));
  }

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/entrar", { replace: true });
      return;
    }
    setLoading(true);
    refreshWedding().finally(() => setLoading(false));
  }, [user, authLoading]);

  async function handleAcceptInvite(inviteId: string) {
    await dataService.acceptMemberInvite(inviteId);
    await refreshWedding();
  }

  async function handleLogout() {
    await signOut();
    navigate("/");
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF8F5] text-stone-500 text-sm">
        Carregando seu painel...
      </div>
    );
  }

  if (!wedding) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAF8F5] px-4 text-center space-y-5">
        <Heart className="w-10 h-10 text-[#B08D57]" />
        <h1 className="font-serif-display text-3xl font-semibold text-stone-900">
          Nenhum casamento cadastrado ainda
        </h1>
        {pendingInvites.length > 0 && (
          <div className="w-full max-w-md rounded-3xl bg-amber-50 border border-amber-200 p-5 space-y-3 text-left">
            <p className="text-sm font-semibold text-amber-900">
              Você foi convidado(a) para administrar um casamento!
            </p>
            {pendingInvites.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between gap-3 bg-white rounded-2xl p-3 border border-amber-200/70">
                <div className="text-xs text-stone-700">
                  Papel: <strong>{ROLE_LABELS[inv.papel]}</strong>
                </div>
                <button
                  type="button"
                  onClick={() => void handleAcceptInvite(inv.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-medium"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Aceitar
                </button>
              </div>
            ))}
          </div>
        )}
        <p className="text-sm text-stone-600 max-w-md">
          Crie o primeiro site do casal para liberar o painel completo de planejamento e personalização.
        </p>
        <Link
          to="/criar"
          className="px-6 py-2.5 rounded-full bg-[#B08D57] text-white text-sm font-medium"
        >
          Criar meu site grátis
        </Link>
      </div>
    );
  }

  return (
    <DashboardContext.Provider
      value={{
        wedding,
        refreshWedding,
        reloadWeddings: refreshWedding,
        updateWeddingState
      }}
    >
      <div className="min-h-screen flex bg-[#FAF8F5]">
        <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-white border-r border-stone-200">
          <div className="p-5 border-b border-stone-100">
            <Link to="/" className="flex items-center gap-2 text-stone-900">
              <span className="w-8 h-8 rounded-full bg-[#B08D57]/15 flex items-center justify-center text-[#B08D57]">
                <Heart className="w-4 h-4 fill-current" />
              </span>
              <span className="font-serif-display text-lg font-semibold">Nosso Sim</span>
            </Link>
            {weddings.length > 1 ? (
              <select
                value={wedding.id}
                onChange={(e) => setSelectedWeddingId(e.target.value)}
                className="mt-3 w-full rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs font-medium text-stone-800"
              >
                {weddings.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.nome_1} &amp; {w.nome_2}
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-xs text-stone-500 mt-2 truncate">
                {wedding.nome_1} &amp; {wedding.nome_2}
              </p>
            )}
          </div>

          <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition ${
                    isActive
                      ? "bg-[#B08D57]/15 text-[#8A6C3D] font-semibold"
                      : "text-stone-700 hover:bg-stone-100"
                  }`
                }
              >
                <item.icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="p-4 border-t border-stone-100 space-y-2">
            <Link
              to={`/casal/${wedding.slug}`}
              className="flex items-center justify-center gap-2 w-full py-2 rounded-full bg-[#B08D57] text-white text-xs font-medium hover:bg-[#997845] transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Ver site do casal
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center justify-center gap-2 w-full py-1.5 text-stone-500 hover:text-stone-800 text-xs"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </aside>

        <div className="flex-1 flex flex-col min-w-0">
          <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-stone-200 px-4 h-14 flex items-center justify-between">
            <Link to="/painel" className="font-serif-display text-lg font-semibold text-stone-900 truncate">
              {wedding.nome_1} &amp; {wedding.nome_2}
            </Link>
            <div className="flex items-center gap-2">
              <Link
                to={`/casal/${wedding.slug}`}
                className="px-3 py-1.5 rounded-full bg-[#B08D57] text-white text-xs font-medium"
              >
                Ver site
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenu((v) => !v)}
                className="p-2 rounded-lg hover:bg-stone-100"
                aria-label="Menu do painel"
              >
                {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </header>

          {mobileMenu && (
            <nav className="lg:hidden bg-white border-b border-stone-200 p-3 space-y-1 text-sm max-h-[75vh] overflow-y-auto">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileMenu(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2 rounded-xl ${
                      isActive ? "bg-[#B08D57]/15 text-[#8A6C3D] font-semibold" : "text-stone-700"
                    }`
                  }
                >
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </NavLink>
              ))}
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-2 px-3 py-2 text-stone-500 text-xs"
              >
                <LogOut className="w-4 h-4" />
                Sair
              </button>
            </nav>
          )}

          <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <Outlet />
          </main>
        </div>
      </div>
    </DashboardContext.Provider>
  );
}

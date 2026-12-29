import {
  CalendarCheck2,
  Camera,
  ExternalLink,
  Gift,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareHeart,
  Palette,
  X
} from "lucide-react";
import { createContext, useContext, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { dataService } from "../../services";
import type { Wedding } from "../../types/wedding";

interface DashboardContextValue {
  wedding: Wedding;
  refreshWedding: () => Promise<void>;
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error("useDashboard deve ser usado dentro de DashboardLayout.");
  return ctx;
}

const NAV_LINKS = [
  { to: "/painel", label: "Visão Geral", icon: LayoutDashboard, end: true },
  { to: "/painel/site", label: "Site, Temas & Evento", icon: Palette },
  { to: "/painel/fotos", label: "Galeria de Fotos", icon: Camera },
  { to: "/painel/confirmacoes", label: "Confirmações (RSVP)", icon: CalendarCheck2 },
  { to: "/painel/presentes", label: "Presentes & PIX", icon: Gift },
  { to: "/painel/recados", label: "Moderação de Recados", icon: MessageSquareHeart }
];

export function DashboardLayout() {
  const { user, loading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const [wedding, setWedding] = useState<Wedding | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileMenu, setMobileMenu] = useState(false);

  async function refreshWedding() {
    if (!user) return;
    const list = await dataService.getMyWeddings(user.id);
    setWedding(list[0] ?? null);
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

  async function handleLogout() {
    await signOut();
    navigate("/");
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF8F5] text-sm text-stone-500">
        Carregando painel do casal...
      </div>
    );
  }

  if (!user) return null;

  if (!wedding) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAF8F5] px-4 text-center space-y-4">
        <Heart className="w-10 h-10 text-[#B08D57]" />
        <h1 className="font-serif-display text-3xl font-semibold text-stone-900">
          Você ainda não criou seu site
        </h1>
        <p className="text-sm text-stone-600 max-w-md">
          Crie o site do seu casamento em poucos segundos para começar a personalizar.
        </p>
        <Link
          to="/criar"
          className="px-6 py-3 rounded-full bg-[#B08D57] text-white text-sm font-medium"
        >
          Criar meu site agora
        </Link>
      </div>
    );
  }

  return (
    <DashboardContext.Provider value={{ wedding, refreshWedding }}>
      <div className="min-h-screen flex flex-col lg:flex-row bg-[#FAF8F5] text-stone-900">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-white border-r border-stone-200/90 p-5 justify-between shrink-0">
          <div className="space-y-6">
            <Link to="/" className="flex items-center gap-2 text-stone-900">
              <span className="w-8 h-8 rounded-full bg-[#B08D57]/15 flex items-center justify-center text-[#B08D57]">
                <Heart className="w-4 h-4 fill-current" />
              </span>
              <span className="font-serif-display text-xl font-semibold">Nosso Sim</span>
            </Link>

            <div className="rounded-2xl bg-[#FAF7F2] border border-stone-200/80 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-stone-500">Seu casamento</p>
              <p className="font-serif-display font-semibold text-stone-900 truncate mt-0.5">
                {wedding.nome_1} &amp; {wedding.nome_2}
              </p>
              <Link
                to={`/casal/${wedding.slug}`}
                className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#9A7843] hover:underline"
              >
                Ver site público <ExternalLink className="w-3 h-3" />
              </Link>
            </div>

            <nav className="space-y-1" aria-label="Menu do painel">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm transition ${
                      isActive
                        ? "bg-[#B08D57]/15 text-[#7A5D30] font-semibold"
                        : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                    }`
                  }
                >
                  <item.icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="pt-4 border-t border-stone-200">
            <p className="text-xs text-stone-500 truncate mb-2">{user.email}</p>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-xs text-stone-600 hover:text-stone-900 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Sair da conta
            </button>
          </div>
        </aside>

        {/* Mobile Header */}
        <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-stone-200 px-4 h-14 flex items-center justify-between">
          <Link to="/painel" className="font-serif-display font-semibold text-lg truncate">
            {wedding.nome_1} &amp; {wedding.nome_2}
          </Link>
          <div className="flex items-center gap-2">
            <Link
              to={`/casal/${wedding.slug}`}
              className="text-xs px-3 py-1.5 rounded-full bg-[#B08D57]/15 text-[#8A6A3B] font-medium"
            >
              Ver site
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenu((v) => !v)}
              className="p-2 rounded-lg hover:bg-stone-100"
              aria-label="Abrir menu do painel"
            >
              {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </header>

        {mobileMenu && (
          <nav className="lg:hidden bg-white border-b border-stone-200 px-4 py-3 space-y-1">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileMenu(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm ${
                    isActive ? "bg-[#B08D57]/15 text-[#7A5D30] font-semibold" : "text-stone-600"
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
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-stone-500"
            >
              <LogOut className="w-4 h-4" /> Sair
            </button>
          </nav>
        )}

        <main className="flex-1 p-4 sm:p-8 max-w-5xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </DashboardContext.Provider>
  );
}

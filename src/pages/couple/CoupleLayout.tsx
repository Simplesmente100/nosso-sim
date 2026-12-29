import { Heart, Menu, X } from "lucide-react";
import { createContext, useContext, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useParams } from "react-router-dom";
import { WhatsAppShareButton } from "../../components/WhatsAppShareButton";
import { dataService } from "../../services";
import type { Wedding } from "../../types/wedding";
import { formatWeddingDate, getPublicCoupleUrl } from "../../utils/format";

interface CoupleContextValue {
  wedding: Wedding;
  reloadWedding: () => Promise<void>;
}

const CoupleContext = createContext<CoupleContextValue | null>(null);

export function useCouple() {
  const ctx = useContext(CoupleContext);
  if (!ctx) throw new Error("useCouple deve ser usado dentro de CoupleLayout.");
  return ctx;
}

export function CoupleLayout() {
  const { slug } = useParams<{ slug: string }>();
  const [wedding, setWedding] = useState<Wedding | null>(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  async function load() {
    if (!slug) {
      setWedding(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const found = await dataService.getWeddingBySlug(slug);
      setWedding(found);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    setMenuOpen(false);
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF8F5] text-stone-500 text-sm">
        Carregando site do casal...
      </div>
    );
  }

  if (!wedding) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAF8F5] px-4 text-center space-y-4">
        <Heart className="w-10 h-10 text-[#B08D57]" />
        <h1 className="font-serif-display text-3xl font-semibold text-stone-900">
          Site não encontrado
        </h1>
        <p className="text-sm text-stone-600 max-w-md">
          Não encontramos um casamento com o endereço <code>/casal/{slug}</code>. Verifique o link ou
          busque pelo nome dos noivos.
        </p>
        <div className="flex gap-3">
          <Link
            to="/buscar"
            className="px-5 py-2.5 rounded-full bg-[#B08D57] text-white text-sm font-medium"
          >
            Buscar casal
          </Link>
          <Link
            to="/"
            className="px-5 py-2.5 rounded-full bg-white border border-stone-300 text-stone-700 text-sm font-medium"
          >
            Ir para o início
          </Link>
        </div>
      </div>
    );
  }

  const base = `/casal/${wedding.slug}`;
  const navItems = [
    { to: base, label: "Início", end: true },
    { to: `${base}/historia`, label: "História" },
    { to: `${base}/evento`, label: "Cerimônia & Festa" },
    { to: `${base}/fotos`, label: "Fotos" },
    { to: `${base}/presentes`, label: "Presentes" },
    { to: `${base}/confirmar`, label: "Confirmar Presença" },
    { to: `${base}/recados`, label: "Recados" }
  ];

  const shareText = `Você está convidado para o casamento de ${wedding.nome_1} & ${wedding.nome_2} em ${formatWeddingDate(wedding.data)}! Acesse o site para detalhes, presentes e confirmação de presença: ${getPublicCoupleUrl(wedding.slug)}`;

  const themeStyle = {
    "--wedding-bg": wedding.cores.fundo,
    "--wedding-text": wedding.cores.texto,
    "--wedding-primary": wedding.cores.primaria,
    "--wedding-font-heading": wedding.fontes.titulo,
    "--wedding-font-body": wedding.fontes.corpo
  } as React.CSSProperties;

  return (
    <CoupleContext.Provider value={{ wedding, reloadWedding: load }}>
      <div className="min-h-screen flex flex-col wedding-surface" style={themeStyle}>
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-stone-200/70">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <Link to={base} className="wedding-heading text-xl sm:text-2xl font-semibold tracking-tight truncate">
              {wedding.nome_1}{" "}
              <span style={{ color: wedding.cores.primaria }}>&amp;</span>{" "}
              {wedding.nome_2}
            </Link>

            <nav className="hidden lg:flex items-center gap-5 text-sm" aria-label="Navegação do casamento">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `py-1 transition border-b-2 ${
                      isActive ? "font-semibold" : "border-transparent opacity-75 hover:opacity-100"
                    }`
                  }
                  style={({ isActive }) =>
                    isActive
                      ? { borderColor: wedding.cores.primaria, color: wedding.cores.primaria }
                      : undefined
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg hover:bg-stone-100"
              aria-label="Menu do site"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          {menuOpen && (
            <nav className="lg:hidden border-t border-stone-200 bg-white px-4 py-3 flex flex-col gap-1 text-sm">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-xl ${isActive ? "font-semibold bg-stone-100" : "opacity-80"}`
                  }
                  style={({ isActive }) =>
                    isActive ? { color: wedding.cores.primaria } : undefined
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          )}
        </header>

        <main className="flex-1">
          <Outlet />
        </main>

        <footer className="mt-16 border-t border-stone-200/80 bg-white/70 py-10 px-4 text-center space-y-4">
          <p className="wedding-heading text-2xl font-semibold">
            {wedding.nome_1} <span style={{ color: wedding.cores.primaria }}>&amp;</span> {wedding.nome_2}
          </p>
          <p className="text-sm opacity-75">{formatWeddingDate(wedding.data)}</p>
          <div className="pt-1">
            <WhatsAppShareButton text={shareText} label="Compartilhar site no WhatsApp" />
          </div>
          <p className="text-xs opacity-60 pt-4">
            Criado gratuitamente com{" "}
            <Link to="/" className="underline hover:opacity-100">
              Nosso Sim
            </Link>
          </p>
        </footer>
      </div>
    </CoupleContext.Provider>
  );
}

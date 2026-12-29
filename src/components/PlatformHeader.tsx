import { BookOpen, Building2, Heart, HelpCircle, LayoutDashboard, LogOut, Menu, Search, X } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { BetaBadge } from "./BetaBadge";
import { DEMO_WEDDING_SLUG } from "../services/demoConstants";

export function PlatformHeader() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await signOut();
    setMenuOpen(false);
    navigate("/");
  }

  return (
    <header className="sticky top-0 z-30 bg-[#FAF8F5]/95 backdrop-blur border-b border-stone-200/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-stone-900 group">
          <span className="w-8 h-8 rounded-full bg-[#B08D57]/15 flex items-center justify-center text-[#B08D57] group-hover:bg-[#B08D57]/25 transition">
            <Heart className="w-4 h-4 fill-current" aria-hidden="true" />
          </span>
          <span className="font-serif-display text-xl font-semibold tracking-tight">
            Nosso Sim
          </span>
          <BetaBadge />
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm text-stone-700" aria-label="Principal">
          <Link to={`/casal/${DEMO_WEDDING_SLUG}`} className="hover:text-stone-950 transition">
            Site exemplo
          </Link>
          <Link to="/buscar" className="inline-flex items-center gap-1.5 hover:text-stone-950 transition">
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            Buscar casal
          </Link>
          <Link to="/fornecedores" className="inline-flex items-center gap-1.5 hover:text-stone-950 transition">
            <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
            Fornecedores
          </Link>
          <Link to="/blog" className="inline-flex items-center gap-1.5 hover:text-stone-950 transition">
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            Blog
          </Link>
          <Link to="/ajuda" className="inline-flex items-center gap-1.5 hover:text-stone-950 transition">
            <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
            Ajuda
          </Link>
          {user ? (
            <>
              <Link
                to="/painel"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#B08D57] text-white font-medium hover:bg-[#997845] transition"
              >
                <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
                Meu painel
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 text-stone-500 hover:text-stone-900 transition"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                Sair
              </button>
            </>
          ) : (
            <>
              <Link to="/entrar" className="hover:text-stone-950 transition">
                Entrar
              </Link>
              <Link
                to="/criar"
                className="px-4 py-2 rounded-full bg-[#B08D57] text-white font-medium hover:bg-[#997845] transition shadow-xs"
              >
                Criar site grátis
              </Link>
            </>
          )}
        </nav>

        <button
          type="button"
          className="md:hidden p-2 rounded-lg text-stone-700 hover:bg-stone-100"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Abrir menu"
        >
          {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-stone-200 bg-[#FAF8F5] px-4 py-4 flex flex-col gap-3 text-sm">
          <Link to={`/casal/${DEMO_WEDDING_SLUG}`} onClick={() => setMenuOpen(false)} className="py-1 text-stone-700">
            Ver site exemplo
          </Link>
          <Link to="/buscar" onClick={() => setMenuOpen(false)} className="py-1 text-stone-700">
            Buscar casal
          </Link>
          <Link to="/fornecedores" onClick={() => setMenuOpen(false)} className="py-1 text-stone-700">
            Fornecedores
          </Link>
          <Link to="/blog" onClick={() => setMenuOpen(false)} className="py-1 text-stone-700">
            Blog &amp; Guias
          </Link>
          <Link to="/ajuda" onClick={() => setMenuOpen(false)} className="py-1 text-stone-700">
            Central de Ajuda
          </Link>
          {user ? (
            <>
              <Link
                to="/painel"
                onClick={() => setMenuOpen(false)}
                className="py-2 px-4 rounded-full bg-[#B08D57] text-white text-center font-medium"
              >
                Meu painel
              </Link>
              <button type="button" onClick={handleLogout} className="py-1 text-left text-stone-500">
                Sair
              </button>
            </>
          ) : (
            <>
              <Link to="/entrar" onClick={() => setMenuOpen(false)} className="py-1 text-stone-700">
                Entrar
              </Link>
              <Link
                to="/criar"
                onClick={() => setMenuOpen(false)}
                className="py-2 px-4 rounded-full bg-[#B08D57] text-white text-center font-medium"
              >
                Criar site grátis
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}

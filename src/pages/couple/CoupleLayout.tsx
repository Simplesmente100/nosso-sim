import { Heart, Lock, Menu, X } from "lucide-react";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useParams } from "react-router-dom";
import { MonogramBadge } from "../../components/MonogramBadge";
import { CoupleDesktopNav } from "../../components/CoupleDesktopNav";
import { isReadOnlySample } from "../../utils/sampleSite";
import { MusicPlayer } from "../../components/MusicPlayer";
import { WeddingIntroOverlay } from "../../components/WeddingIntroOverlay";
import { WhatsAppShareButton } from "../../components/WhatsAppShareButton";
import { ReportButton } from "../../components/ReportButton";
import { dataService } from "../../services";
import type { SiteLanguage, UnlockedWeddingBundle, Wedding, WeddingAccessStatus } from "../../types/wedding";
import { normalizeSiteLanguage, SITE_LANGUAGES, tCouple, translateBuiltInPageLabel } from "../../utils/coupleI18n";
import { formatWeddingDate, getPublicCoupleUrl } from "../../utils/format";
import { BUILT_IN_PAGE_PATHS, getNormalizedPagesConfig } from "../../utils/pagesConfig";

interface CoupleContextValue {
  wedding: Wedding;
  bundle: UnlockedWeddingBundle;
  sitePassword?: string;
  lang: SiteLanguage;
  setLang: (lang: SiteLanguage) => void;
  reloadWedding: () => Promise<void>;
}

const CoupleContext = createContext<CoupleContextValue | null>(null);

export function useCouple() {
  const ctx = useContext(CoupleContext);
  if (!ctx) throw new Error("useCouple deve ser usado dentro de CoupleLayout.");
  return ctx;
}

function getSessionPassword(slug: string): string {
  try {
    return window.sessionStorage.getItem(`nosso_sim_pw_${slug}`) ?? "";
  } catch {
    return "";
  }
}

function saveSessionPassword(slug: string, password: string): void {
  try {
    if (password) window.sessionStorage.setItem(`nosso_sim_pw_${slug}`, password);
    else window.sessionStorage.removeItem(`nosso_sim_pw_${slug}`);
  } catch {
    // ignore
  }
}

export function CoupleLayout() {
  const { slug } = useParams<{ slug: string }>();
  const location = useLocation();
  const [bundle, setBundle] = useState<UnlockedWeddingBundle | null>(null);
  const [accessStatus, setAccessStatus] = useState<WeddingAccessStatus | null>(null);
  const [sitePassword, setSitePassword] = useState<string>("");
  const [passwordInput, setPasswordInput] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [loading, setLoading] = useState(true);
  const loadedOnce = useRef(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [lang, setLangState] = useState<SiteLanguage>("pt-BR");
  const [introDismissed, setIntroDismissed] = useState(false);

  async function load(explicitPassword?: string) {
    if (!slug) {
      setBundle(null);
      setAccessStatus({ existe: false, protegido_senha: false });
      loadedOnce.current = true;
      setLoading(false);
      return;
    }
    if (!loadedOnce.current) setLoading(true);
    setPasswordError("");
    try {
      const status = await dataService.getWeddingAccessStatus(slug);
      setAccessStatus(status);
      if (!status.existe) {
        setBundle(null);
        return;
      }

      const pw = explicitPassword !== undefined ? explicitPassword : getSessionPassword(slug);
      if (!status.protegido_senha) {
        const unlocked = await dataService.unlockWedding(slug, "");
        setBundle(unlocked);
        setSitePassword("");
      } else if (pw) {
        const unlocked = await dataService.unlockWedding(slug, pw);
        if (unlocked) {
          setBundle(unlocked);
          setSitePassword(pw);
        } else {
          saveSessionPassword(slug, "");
          setBundle(null);
          setSitePassword("");
        }
      } else {
        setBundle(null);
      }
    } finally {
      loadedOnce.current = true;
      setLoading(false);
    }
  }

  useEffect(() => {
    setPasswordInput("");
    load();
    setMenuOpen(false);
    try {
      const seen = window.sessionStorage.getItem(`nosso_sim_intro_${slug}`) === "1";
      setIntroDismissed(seen);
    } catch {
      setIntroDismissed(false);
    }
  }, [slug]);

  useEffect(() => {
    if (!bundle?.casamento) return;
    const w = bundle.casamento;
    try {
      const saved = window.sessionStorage.getItem(`nosso_sim_lang_${w.slug}`);
      if (saved) {
        setLangState(normalizeSiteLanguage(saved));
        return;
      }
    } catch {
      // ignore
    }
    setLangState(normalizeSiteLanguage(w.idioma_padrao));
  }, [bundle?.casamento?.slug, bundle?.casamento?.idioma_padrao]);

  function setLang(next: SiteLanguage) {
    setLangState(next);
    if (bundle?.casamento?.slug) {
      try {
        window.sessionStorage.setItem(`nosso_sim_lang_${bundle.casamento.slug}`, next);
      } catch {
        // ignore
      }
    }
  }

  useEffect(() => {
    if (!bundle?.casamento?.id || !bundle.casamento.publicado) return;
    const parts = location.pathname.split("/").filter(Boolean);
    const pageKey = parts[2] || "inicio";
    void dataService.recordVisit(bundle.casamento.id, pageKey);
  }, [bundle?.casamento?.id, bundle?.casamento?.publicado, location.pathname]);

  async function handleUnlockSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!slug || !passwordInput.trim()) {
      setPasswordError("Digite a senha informada pelos noivos.");
      return;
    }
    setUnlocking(true);
    setPasswordError("");
    try {
      const unlocked = await dataService.unlockWedding(slug, passwordInput.trim());
      if (!unlocked) {
        setPasswordError("Senha incorreta. Tente novamente.");
        return;
      }
      saveSessionPassword(slug, passwordInput.trim());
      setSitePassword(passwordInput.trim());
      setBundle(unlocked);
    } catch {
      setPasswordError("Não foi possível verificar a senha. Tente novamente.");
    } finally {
      setUnlocking(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#FAF8F5] text-stone-600 text-sm" role="status">
        Carregando site do casal...
      </main>
    );
  }

  if (!accessStatus?.existe) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center bg-[#FAF8F5] px-4 text-center space-y-4">
        <Heart className="w-10 h-10 text-[#B08D57]" aria-hidden="true" />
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
      </main>
    );
  }

  if (accessStatus.protegido_senha && !bundle) {
    const primary = accessStatus.cores?.primaria ?? "#B08D57";
    const bg = accessStatus.cores?.fundo ?? "#FAF7F2";
    const text = accessStatus.cores?.texto ?? "#2C2621";
    return (
      <main
        className="min-h-screen flex flex-col items-center justify-center px-4 py-12"
        style={{ backgroundColor: bg, color: text }}
      >
        <div className="max-w-md w-full rounded-3xl bg-white/95 border border-stone-200 p-8 shadow-sm text-center space-y-5 text-stone-900">
          <div
            className="w-14 h-14 rounded-full mx-auto flex items-center justify-center text-white"
            style={{ backgroundColor: primary }}
          >
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs uppercase tracking-[0.22em] font-semibold" style={{ color: primary }}>
              Site Privado
            </p>
            <h1 className="font-serif-display text-3xl font-semibold">
              {accessStatus.nome_1} <span style={{ color: primary }}>&amp;</span> {accessStatus.nome_2}
            </h1>
            <p className="text-sm text-stone-600">
              Este site de casamento é protegido por senha. Digite a senha enviada pelos noivos para
              continuar.
            </p>
          </div>

          <form onSubmit={handleUnlockSubmit} className="space-y-3 text-left">
            <div>
              <label htmlFor="site-password" className="block text-xs font-medium text-stone-600 mb-1">
                Senha do site
              </label>
              <input
                id="site-password"
                type="password"
                autoFocus
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Digite a senha..."
                className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#B08D57]/40"
              />
            </div>
            {passwordError && <p className="text-xs text-red-600">{passwordError}</p>}
            <button
              type="submit"
              disabled={unlocking}
              className="w-full py-3 rounded-full text-white text-sm font-semibold hover:opacity-95 transition disabled:opacity-60"
              style={{ backgroundColor: primary }}
            >
              {unlocking ? "Verificando..." : "Entrar no site"}
            </button>
          </form>

          <Link to="/buscar" className="inline-block text-xs text-stone-500 hover:underline">
            Voltar para a busca de casais
          </Link>
        </div>
      </main>
    );
  }

  if (!bundle) return null;

  const wedding = bundle.casamento;
  const base = `/casal/${wedding.slug}`;
  const pagesConfig = getNormalizedPagesConfig(wedding.paginas_config);

  const builtInNavItems = pagesConfig
    .filter((p) => p.visivel)
    .map((p) => {
      const sub = BUILT_IN_PAGE_PATHS[p.key];
      return {
        to: sub ? `${base}/${sub}` : base,
        label: translateBuiltInPageLabel(lang, p.key, p.label),
        end: p.key === "inicio"
      };
    });

  const fase4NavItems = [
    ...(wedding.album_colaborativo_ativo !== false
      ? [{ to: `${base}/album`, label: tCouple(lang, "nav_album"), end: false }]
      : []),
    ...(wedding.gravata_ativa !== false
      ? [{ to: `${base}/gravata`, label: tCouple(lang, "nav_gravata"), end: false }]
      : []),
  ];

  const extraNavItems = bundle.paginas_extras
    .filter((p) => p.visivel)
    .map((p) => ({
      to: `${base}/pagina/${p.slug}`,
      label: p.titulo,
      end: false
    }));

  const navItems = [...builtInNavItems, ...fase4NavItems, ...extraNavItems];
  const isLiveWallRoute = location.pathname.endsWith("/telao");
  const enabledLangs: SiteLanguage[] =
    wedding.idiomas_ativos && wedding.idiomas_ativos.length > 0 ? wedding.idiomas_ativos : ["pt-BR", "en", "es"];

  const shareText = `Você está convidado para o casamento de ${wedding.nome_1} & ${wedding.nome_2} em ${formatWeddingDate(wedding.data)}! Acesse o site para detalhes, presentes e confirmação de presença: ${getPublicCoupleUrl(wedding.slug)}`;

  const themeStyle = {
    "--wedding-bg": wedding.cores.fundo,
    "--wedding-text": wedding.cores.texto,
    "--wedding-primary": wedding.cores.primaria,
    "--wedding-font-heading": wedding.fontes.titulo,
    "--wedding-font-body": wedding.fontes.corpo
  } as React.CSSProperties;

  return (
    <CoupleContext.Provider
      value={{
        wedding,
        bundle,
        sitePassword: sitePassword || undefined,
        lang,
        setLang,
        reloadWedding: () => load(sitePassword)
      }}
    >
      {wedding.intro_animada_ativa && !introDismissed && !isLiveWallRoute && (
        <WeddingIntroOverlay
          wedding={wedding}
          lang={lang}
          onFinish={() => {
            setIntroDismissed(true);
            try {
              window.sessionStorage.setItem(`nosso_sim_intro_${wedding.slug}`, "1");
            } catch {
              // ignore
            }
          }}
        />
      )}
      <div className="min-h-screen flex flex-col wedding-surface" style={themeStyle}>
        {!isLiveWallRoute && isReadOnlySample(wedding) && (
          <div role="note" data-testid="sample-banner" className="bg-amber-50 border-b border-amber-200 text-amber-900 text-xs sm:text-sm text-center px-4 py-2">
            <strong>Site de exemplo</strong> — casal fictício Ana Clara &amp; Bruno, só para você conhecer o Nosso Sim. Os envios de convidados ficam desativados aqui.{" "}
            <Link to="/criar" className="underline font-medium">Crie o seu grátis</Link>.
          </div>
        )}
        {!isLiveWallRoute && !wedding.publicado && (
          <div role="note" data-testid="draft-banner" className="bg-stone-900 text-white text-xs sm:text-sm text-center px-4 py-2">
            <strong>Rascunho:</strong> só você e sua equipe veem este site. Publique quando estiver pronto em{" "}
            <Link to="/painel/site" className="underline font-medium">Site</Link>.
          </div>
        )}
        {!isLiveWallRoute && (
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-stone-200/70 text-stone-900">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <Link to={base} className="flex items-center gap-2 wedding-heading text-lg sm:text-xl font-semibold tracking-tight shrink-0 max-w-[70%] lg:max-w-[40%]">
              {wedding.monograma_ativo !== false && (
                <MonogramBadge
                  nome1={wedding.nome_1}
                  nome2={wedding.nome_2}
                  customInitials={wedding.monograma_iniciais}
                  style={wedding.monograma_estilo ?? "classico"}
                  primaryColor={wedding.cores.primaria}
                  size={36}
                />
              )}
              <span className="truncate">
                {wedding.nome_1}{" "}
                <span style={{ color: wedding.cores.primaria }}>&amp;</span>{" "}
                {wedding.nome_2}
              </span>
            </Link>

            <CoupleDesktopNav items={navItems} primaryColor={wedding.cores.primaria} className="hidden lg:block" />

            <div className="flex items-center gap-2 shrink-0">
              {enabledLangs.length > 1 && (
                <div className="flex items-center rounded-full border border-stone-200 bg-stone-50 p-0.5 text-[11px]">
                  {SITE_LANGUAGES.filter((l) => enabledLangs.includes(l.code)).map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => setLang(l.code)}
                      className={`px-2 py-0.5 rounded-full font-medium transition cursor-pointer ${
                        lang === l.code ? "bg-stone-900 text-white" : "text-stone-600 hover:text-stone-900"
                      }`}
                      title={l.label}
                    >
                      {l.short}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="lg:hidden p-2 rounded-lg hover:bg-stone-100"
                aria-label="Menu do site"
              >
                {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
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
        )}

        <main className="flex-1">
          <Outlet />
        </main>

        {wedding.musica_url && (
          <MusicPlayer
            url={wedding.musica_url}
            title={wedding.musica_titulo}
            primaryColor={wedding.cores.primaria}
          />
        )}

        <footer className="mt-16 border-t border-stone-200/80 bg-white/70 text-stone-800 py-10 px-4 text-center space-y-4">
          <p className="wedding-heading text-2xl font-semibold">
            {wedding.nome_1} <span style={{ color: wedding.cores.primaria }}>&amp;</span> {wedding.nome_2}
          </p>
          <p className="text-sm opacity-75">{formatWeddingDate(wedding.data)}</p>
          <div className="pt-1">
            <WhatsAppShareButton text={shareText} label="Compartilhar site no WhatsApp" />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <ReportButton tipo="casamento" alvoId={wedding.id} casamentoId={wedding.id} label="Denunciar este site" />
            <Link to="/privacidade" className="text-xs opacity-60 underline hover:opacity-100">Privacidade</Link>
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

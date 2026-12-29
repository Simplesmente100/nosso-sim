import { ArrowLeft, BookOpen, CheckCircle2, Clock, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { PlatformHeader } from "../../components/PlatformHeader";
import { BLOG_ARTICLES } from "../../data/blogArticles";

const CATEGORIES = ["Todos", "Planejamento", "Orçamento", "Tendências", "Etiqueta", "DIY & Economia", "Lua de Mel"] as const;

export function BlogPage() {
  const { slug } = useParams<{ slug?: string }>();
  const [selectedCat, setSelectedCat] = useState<string>("Todos");
  const [search, setSearch] = useState("");

  const activeArticle = slug ? BLOG_ARTICLES.find((a) => a.slug === slug) : undefined;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return BLOG_ARTICLES.filter((a) => {
      if (selectedCat !== "Todos" && a.categoria !== selectedCat) return false;
      if (!q) return true;
      return a.titulo.toLowerCase().includes(q) || a.resumo.toLowerCase().includes(q);
    });
  }, [selectedCat, search]);

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-800">
      <PlatformHeader />
      <main className="max-w-5xl mx-auto px-4 py-10">
        {activeArticle ? (
          <article className="bg-white rounded-3xl border border-stone-200 overflow-hidden shadow-sm">
            <div className="h-64 sm:h-80 overflow-hidden bg-stone-100">
              <img loading="lazy" decoding="async" src={activeArticle.capa} alt={activeArticle.titulo} className="w-full h-full object-cover" />
            </div>
            <div className="p-6 sm:p-10">
              <Link to="/blog" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B08D57] hover:underline mb-4">
                <ArrowLeft className="w-3.5 h-3.5" />
                Voltar para todos os guias
              </Link>
              <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500 mb-3">
                <span className="px-2.5 py-0.5 rounded-full bg-[#B08D57]/15 text-[#8A6B3A] font-semibold">
                  {activeArticle.categoria}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {activeArticle.tempoLeitura} de leitura
                </span>
                <span>{activeArticle.dataPublicacao}</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-semibold text-stone-900 mb-6" style={{ fontFamily: "'Playfair Display', serif" }}>
                {activeArticle.titulo}
              </h1>
              <div className="space-y-4 text-stone-700 leading-relaxed text-base">
                {activeArticle.conteudo.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>
              <div className="mt-8 p-5 rounded-2xl bg-[#FAF8F5] border border-stone-200">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-[#B08D57] mb-3">Dicas rápidas</h2>
                <ul className="space-y-2 text-sm text-stone-700">
                  {activeArticle.dicasRapidas.map((d, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#B08D57] shrink-0 mt-0.5" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-8 pt-6 border-t border-stone-100 flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm text-stone-600">Pronto para colocar em prática no seu casamento?</p>
                <Link to="/criar" className="px-5 py-2.5 rounded-full bg-[#B08D57] text-white text-sm font-medium hover:opacity-90">
                  Criar meu site grátis
                </Link>
              </div>
            </div>
          </article>
        ) : (
          <>
            <div className="mb-8">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#B08D57] mb-2">
                <BookOpen className="w-4 h-4" />
                Blog &amp; Guias de Inspiração
              </span>
              <h1 className="text-3xl sm:text-4xl font-semibold text-stone-900" style={{ fontFamily: "'Playfair Display', serif" }}>
                Ideias e guias práticos para planejar seu casamento
              </h1>
              <p className="text-sm text-stone-600 mt-1">
                Conteúdo editorial gratuito do Nosso Sim sobre orçamento, etiqueta, listas PIX, convites digitais e tendências.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 mb-6">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Pesquisar guias..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-300 bg-white text-sm"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCat(cat)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                      selectedCat === cat
                        ? "bg-[#B08D57] text-white"
                        : "bg-white border border-stone-200 text-stone-600 hover:bg-stone-100"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((article) => (
                <Link
                  key={article.slug}
                  to={`/blog/${article.slug}`}
                  className="group bg-white rounded-3xl border border-stone-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col"
                >
                  <div className="h-44 overflow-hidden bg-stone-100">
                    <img
                      src={article.capa}
                      alt={article.titulo}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center justify-between text-[11px] text-stone-500 mb-2">
                      <span className="font-semibold text-[#B08D57]">{article.categoria}</span>
                      <span>{article.tempoLeitura}</span>
                    </div>
                    <h2 className="text-base font-semibold text-stone-900 group-hover:text-[#B08D57] transition mb-2">
                      {article.titulo}
                    </h2>
                    <p className="text-xs text-stone-600 flex-1">{article.resumo}</p>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

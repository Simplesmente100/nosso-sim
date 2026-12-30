import { Calendar, Heart, Lock, Search, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { PlatformHeader } from "../../components/PlatformHeader";
import { dataService } from "../../services";
import type { PublicWeddingSummary } from "../../types/wedding";
import { formatWeddingDate } from "../../utils/format";

export function SearchPage() {
  const [weddings, setWeddings] = useState<PublicWeddingSummary[]>([]);
  const [query, setQuery] = useState("");
  const [yearFilter, setYearFilter] = useState("todos");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    dataService
      .searchPublishedWeddings("")
      .then(setWeddings)
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  }, []);

  const years = useMemo(() => {
    const set = new Set(weddings.map((w) => w.data?.slice(0, 4)).filter(Boolean));
    return Array.from(set).sort();
  }, [weddings]);

  const hasQuery = query.trim().length > 0;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return weddings.filter((w) => {
      if (yearFilter !== "todos" && !w.data?.startsWith(yearFilter)) return false;
      if (!q) return true;
      return (
        w.nome_1.toLowerCase().includes(q) ||
        w.nome_2.toLowerCase().includes(q) ||
        w.slug.toLowerCase().includes(q)
      );
    });
  }, [weddings, query, yearFilter]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
      <PlatformHeader />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="text-center space-y-2">
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-stone-900">
            Encontrar o site de um casal
          </h1>
          <p className="text-sm text-stone-600">
            Digite o nome dos noivos ou o endereço do site para confirmar presença ou presentear.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 max-w-2xl mx-auto">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Buscar pelo nome dos noivos ou endereço do site"
              placeholder="Ex.: Ana Clara, Bruno, ana-e-bruno..."
              className="w-full rounded-full bg-white border border-stone-300 pl-11 pr-4 py-3 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-[#B08D57]/40"
            />
          </div>
          {years.length > 1 && (
            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              aria-label="Filtrar por ano"
              className="rounded-full bg-white border border-stone-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#B08D57]/40"
            >
              <option value="todos">Todos os anos</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          )}
        </div>

        {!loading && !loadError && filtered.length > 0 && (
          <h2 className="text-sm font-semibold text-stone-700" data-testid="search-heading">
            {hasQuery
              ? `${filtered.length} ${filtered.length === 1 ? "site encontrado" : "sites encontrados"}`
              : "Sites publicados recentemente"}
          </h2>
        )}

        {loading ? (
          <p className="text-center text-sm text-stone-500">Carregando sites...</p>
        ) : loadError ? (
          <div role="alert" className="text-center py-12 bg-white rounded-3xl border border-stone-200 space-y-3">
            <Heart className="w-8 h-8 text-stone-300 mx-auto" />
            <p className="text-sm text-stone-600">Não foi possível carregar os sites agora. Tente novamente em instantes.</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-3xl border border-stone-200 space-y-3" data-testid="search-empty">
            <Heart className="w-8 h-8 text-stone-300 mx-auto" />
            <p className="text-sm text-stone-600">
              {hasQuery
                ? `Nenhum site encontrado para “${query.trim()}”. Confira a grafia ou peça o link diretamente aos noivos.`
                : yearFilter !== "todos"
                  ? "Nenhum site publicado para o ano selecionado."
                  : "Ainda não há sites publicados por aqui."}
            </p>
            <Link to="/criar" className="inline-block text-sm font-medium text-[#9A7843] underline">
              Criar o site do meu casamento
            </Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-5" data-testid="search-results">
            {filtered.map((w) => (
              <Link
                key={w.id}
                to={`/casal/${w.slug}`}
                className="group rounded-3xl overflow-hidden bg-white border border-stone-200/90 hover:border-[#B08D57]/60 hover:shadow-md transition flex flex-col"
              >
                <div className="h-44 overflow-hidden bg-stone-100 relative">
                  {w.protegido_senha ? (
                    <div
                      className="w-full h-full flex flex-col items-center justify-center gap-2 text-stone-600"
                      style={{ backgroundColor: w.cores?.fundo || "#FAF7F2" }}
                    >
                      <Lock className="w-7 h-7" style={{ color: w.cores?.primaria || "#B08D57" }} />
                      <span className="text-xs font-medium">Site protegido por senha</span>
                    </div>
                  ) : (
                    <img loading="lazy" decoding="async"
                      src={w.capa_url}
                      alt={`${w.nome_1} e ${w.nome_2}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                  )}
                  {w.eh_exemplo && (
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-[#7D6136] text-[11px] font-semibold shadow-sm">
                      <Sparkles className="w-3 h-3" aria-hidden="true" />
                      Site de exemplo
                    </span>
                  )}
                </div>
                <div className="p-5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-serif-display text-2xl font-semibold text-stone-900">
                      {w.nome_1} &amp; {w.nome_2}
                    </h2>
                    {w.protegido_senha && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-600 text-[11px] font-medium">
                        <Lock className="w-3 h-3" />
                        Privado
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-stone-500 inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#B08D57]" />
                    {formatWeddingDate(w.data)}
                  </p>
                  <p className="text-xs text-stone-400 pt-1">/casal/{w.slug}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

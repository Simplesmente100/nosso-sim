import { Calendar, Heart, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PlatformHeader } from "../../components/PlatformHeader";
import { dataService } from "../../services";
import type { Wedding } from "../../types/wedding";
import { formatWeddingDate } from "../../utils/format";

export function SearchPage() {
  const [weddings, setWeddings] = useState<Wedding[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dataService
      .listPublishedWeddings()
      .then(setWeddings)
      .finally(() => setLoading(false));
  }, []);

  const filtered = weddings.filter((w) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      w.nome_1.toLowerCase().includes(q) ||
      w.nome_2.toLowerCase().includes(q) ||
      w.slug.toLowerCase().includes(q)
    );
  });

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

        <div className="relative max-w-xl mx-auto">
          <Search className="w-4 h-4 text-stone-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ex.: Ana Clara, Bruno, ana-e-bruno..."
            className="w-full rounded-full bg-white border border-stone-300 pl-11 pr-4 py-3 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-[#B08D57]/40"
          />
        </div>

        {loading ? (
          <p className="text-center text-sm text-stone-500">Carregando sites...</p>
        ) : filtered.length === 0 ? (
          <div className="text-center py-10 bg-white rounded-3xl border border-stone-200">
            <p className="text-stone-600 text-sm">Nenhum casal encontrado para "{query}".</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-5">
            {filtered.map((w) => (
              <Link
                key={w.id}
                to={`/casal/${w.slug}`}
                className="group rounded-3xl overflow-hidden bg-white border border-stone-200/80 shadow-xs hover:shadow-md transition flex flex-col"
              >
                <div className="h-44 overflow-hidden bg-stone-100 relative">
                  {w.capa_url && (
                    <img
                      src={w.capa_url}
                      alt={`${w.nome_1} e ${w.nome_2}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 text-white">
                    <h2 className="font-serif-display text-2xl font-semibold">
                      {w.nome_1} &amp; {w.nome_2}
                    </h2>
                  </div>
                </div>
                <div className="p-4 flex items-center justify-between text-xs text-stone-600">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#B08D57]" />
                    {formatWeddingDate(w.data)}
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-[#9A7843]">
                    <Heart className="w-3.5 h-3.5" /> Visitar site
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

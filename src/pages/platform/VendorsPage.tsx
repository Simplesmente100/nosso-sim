import { HoneypotField } from "../../components/HoneypotField";
import { ReportButton } from "../../components/ReportButton";
import {
  Building2,
  ExternalLink,
  Instagram,
  MapPin,
  MessageSquarePlus,
  Plus,
  Search,
  Star,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { PlatformHeader } from "../../components/PlatformHeader";
import { useAuth } from "../../contexts/AuthContext";
import { VENDOR_CATEGORIES } from "../../data/demoVendors";
import { dataService } from "../../services";
import type { Vendor, VendorCategory, VendorPriceTier, VendorReview } from "../../types/wedding";

export function VendorsPage() {
  const { user } = useAuth();
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [reviews, setReviews] = useState<VendorReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [website, setWebsite] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("todos");
  const [priceFilter, setPriceFilter] = useState<string>("todos");

  // Review form state
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [revName, setRevName] = useState("");
  const [revNota, setRevNota] = useState(5);
  const [revComment, setRevComment] = useState("");
  const [revBusy, setRevBusy] = useState(false);

  // Add vendor modal
  const [showAdd, setShowAdd] = useState(false);
  const [vNome, setVNome] = useState("");
  const [vCat, setVCat] = useState<VendorCategory>("assessoria");
  const [vCidade, setVCidade] = useState("");
  const [vEstado, setVEstado] = useState("");
  const [vPreco, setVPreco] = useState<VendorPriceTier>("$$");
  const [vDesc, setVDesc] = useState("");
  const [vSite, setVSite] = useState("");
  const [vInsta, setVInsta] = useState("");
  const [vBusy, setVBusy] = useState(false);
  const [feedback, setFeedback] = useState("");

  async function loadAll() {
    setLoading(true);
    try {
      const [v, r] = await Promise.all([dataService.getVendors(), dataService.getVendorReviews()]);
      setVendors(v);
      setReviews(r);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
  }, []);

  const reviewsByVendor = useMemo(() => {
    const map = new Map<string, VendorReview[]>();
    for (const r of reviews) {
      const list = map.get(r.fornecedor_id) ?? [];
      list.push(r);
      map.set(r.fornecedor_id, list);
    }
    return map;
  }, [reviews]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vendors.filter((v) => {
      if (category !== "todos" && v.categoria !== category) return false;
      if (priceFilter !== "todos" && v.faixa_preco !== priceFilter) return false;
      if (!q) return true;
      return (
        v.nome.toLowerCase().includes(q) ||
        v.cidade.toLowerCase().includes(q) ||
        v.estado.toLowerCase().includes(q) ||
        v.descricao.toLowerCase().includes(q)
      );
    });
  }, [vendors, search, category, priceFilter]);

  function getCategoryLabel(cat: VendorCategory): string {
    return VENDOR_CATEGORIES.find((c) => c.id === cat)?.label ?? cat;
  }

  async function handleSubmitReview(e: React.FormEvent, vendorId: string) {
    e.preventDefault();
    if (website.trim()) return;
    setRevBusy(true);
    setFeedback("");
    try {
      await dataService.addVendorReview(vendorId, {
        autor_nome: revName.trim() || user?.nome || "Casal",
        nota: revNota,
        comentario: revComment.trim(),
      });
      setReviewingId(null);
      setRevComment("");
      setFeedback("Avaliação publicada com sucesso!");
      await loadAll();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Erro ao publicar avaliação.");
    } finally {
      setRevBusy(false);
    }
  }

  async function handleAddVendor(e: React.FormEvent) {
    e.preventDefault();
    if (website.trim()) return;
    setVBusy(true);
    setFeedback("");
    try {
      await dataService.addVendor({
        nome: vNome.trim(),
        categoria: vCat,
        cidade: vCidade.trim(),
        estado: vEstado.trim().toUpperCase().slice(0, 2),
        faixa_preco: vPreco,
        descricao: vDesc.trim(),
        site_url: vSite.trim(),
        whatsapp: "",
        instagram: vInsta.trim(),
        foto_url: "",
      });
      setShowAdd(false);
      setVNome("");
      setVCidade("");
      setVEstado("");
      setVDesc("");
      setVSite("");
      setVInsta("");
      setFeedback("Fornecedor cadastrado no diretório!");
      await loadAll();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Erro ao cadastrar fornecedor.");
    } finally {
      setVBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-800">
      <PlatformHeader />
      <main className="max-w-6xl mx-auto px-4 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#B08D57] mb-2">
              <Building2 className="w-4 h-4" />
              Diretório de Fornecedores &amp; Assessorias
            </span>
            <h1 className="text-3xl sm:text-4xl font-semibold text-stone-900" style={{ fontFamily: "'Playfair Display', serif" }}>
              Encontre profissionais para o seu casamento
            </h1>
            <p className="text-sm text-stone-600 mt-1 max-w-2xl">
              Explore categorias, compare faixas de preço e leia avaliações de outros casais. Itens marcados como{" "}
              <strong>Exemplo</strong> são cadastros fictícios ilustrativos da plataforma.
            </p>
          </div>
          {user ? (
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#B08D57] text-white text-sm font-medium hover:opacity-90 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Indicar fornecedor
            </button>
          ) : (
            <Link
              to="/entrar"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-stone-300 text-sm text-stone-700 hover:bg-stone-100"
            >
              Entrar para avaliar ou indicar
            </Link>
          )}
        </div>

        {feedback && (
          <div className="mb-6 px-4 py-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
            {feedback}
          </div>
        )}

        {showAdd && user && (
          <form onSubmit={handleAddVendor} className="mb-8 bg-white rounded-3xl border border-stone-200 p-6 shadow-sm space-y-4">
            <HoneypotField value={website} onChange={setWebsite} />
            <h2 className="text-lg font-semibold text-stone-800">Indicar fornecedor ou assessoria</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <input
                type="text"
                required
                placeholder="Nome do profissional / empresa *"
                aria-label="Nome do profissional ou empresa"
                value={vNome}
                onChange={(e) => setVNome(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
              />
              <select aria-label="Categoria do fornecedor"
                value={vCat}
                onChange={(e) => setVCat(e.target.value as VendorCategory)}
                className="px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
              >
                {VENDOR_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              <select aria-label="Faixa de preço do fornecedor"
                value={vPreco}
                onChange={(e) => setVPreco(e.target.value as VendorPriceTier)}
                className="px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
              >
                <option value="$">$ — Econômico</option>
                <option value="$$">$$ — Intermediário</option>
                <option value="$$$">$$$ — Sofisticado</option>
                <option value="$$$$">$$$$ — Luxo</option>
              </select>
              <input
                type="text"
                required
                placeholder="Cidade *"
                value={vCidade}
                onChange={(e) => setVCidade(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
              />
              <input
                type="text"
                maxLength={2}
                placeholder="UF (ex.: SP)"
                value={vEstado}
                onChange={(e) => setVEstado(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
              />
              <input
                type="text"
                placeholder="Instagram (ex.: @perfil)"
                value={vInsta}
                onChange={(e) => setVInsta(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <input
              type="url"
              placeholder="Site (opcional, https://...)"
              value={vSite}
              onChange={(e) => setVSite(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
            />
            <textarea
              rows={2}
              placeholder="Breve descrição dos serviços"
              value={vDesc}
              onChange={(e) => setVDesc(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
            />
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-4 py-2 rounded-full border border-stone-300 text-sm"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={vBusy}
                className="px-5 py-2 rounded-full bg-[#B08D57] text-white text-sm font-medium disabled:opacity-50"
              >
                {vBusy ? "Salvando..." : "Salvar fornecedor"}
              </button>
            </div>
          </form>
        )}

        {/* Filtros */}
        <div className="bg-white rounded-2xl border border-stone-200 p-4 mb-8 flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, cidade ou serviço..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <select aria-label="Filtrar por categoria"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
          >
            <option value="todos">Todas as categorias</option>
            {VENDOR_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <select aria-label="Filtrar por faixa de preço"
            value={priceFilter}
            onChange={(e) => setPriceFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
          >
            <option value="todos">Todas as faixas</option>
            <option value="$">$</option>
            <option value="$$">$$</option>
            <option value="$$$">$$$</option>
            <option value="$$$$">$$$$</option>
          </select>
        </div>

        {loading ? (
          <p className="text-center text-stone-500 py-12 text-sm">Carregando fornecedores...</p>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-3xl border border-stone-200">
            <p className="text-stone-500 text-sm">Nenhum fornecedor encontrado com esses filtros.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map((vendor) => {
              const vReviews = reviewsByVendor.get(vendor.id) ?? [];
              const avg =
                vReviews.length > 0
                  ? vReviews.reduce((acc, r) => acc + r.nota, 0) / vReviews.length
                  : 0;
              return (
                <article key={vendor.id} className="bg-white rounded-3xl border border-stone-200 overflow-hidden shadow-sm flex flex-col">
                  {vendor.foto_url && (
                    <div className="h-44 overflow-hidden bg-stone-100 relative">
                      <img src={vendor.foto_url} alt={vendor.nome} className="w-full h-full object-cover" loading="lazy" />
                      {vendor.eh_exemplo && (
                        <span className="absolute top-3 left-3 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-100/95 text-amber-900 border border-amber-300">
                          Exemplo fictício
                        </span>
                      )}
                    </div>
                  )}
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-medium text-[#B08D57]">{getCategoryLabel(vendor.categoria)}</span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-stone-100 text-stone-700">
                        {vendor.faixa_preco}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-lg font-semibold text-stone-900">{vendor.nome}</h2>
                      <ReportButton tipo="fornecedor" alvoId={vendor.id} />
                    </div>
                    <p className="text-xs text-stone-500 flex items-center gap-1 mt-0.5 mb-3">
                      <MapPin className="w-3.5 h-3.5" />
                      {vendor.cidade}
                      {vendor.estado ? ` - ${vendor.estado}` : ""}
                      {vendor.eh_exemplo && !vendor.foto_url && (
                        <span className="ml-2 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                          Exemplo fictício
                        </span>
                      )}
                    </p>
                    <p className="text-sm text-stone-600 mb-4 flex-1">{vendor.descricao}</p>

                    {/* Links */}
                    {(vendor.site_url || vendor.instagram) && (
                      <div className="flex flex-wrap gap-3 mb-4 text-xs text-stone-600">
                        {vendor.site_url && (
                          <a href={vendor.site_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-[#B08D57]">
                            <ExternalLink className="w-3.5 h-3.5" />
                            Site
                          </a>
                        )}
                        {vendor.instagram && (
                          <span className="inline-flex items-center gap-1">
                            <Instagram className="w-3.5 h-3.5" />
                            {vendor.instagram}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Avaliações */}
                    <div className="border-t border-stone-100 pt-3 mt-auto">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-1.5 text-xs">
                          <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                          <strong>{avg > 0 ? avg.toFixed(1) : "Novo"}</strong>
                          <span className="text-stone-400">({vReviews.length} avaliações)</span>
                        </div>
                        {user && (
                          <button
                            type="button"
                            onClick={() => setReviewingId(reviewingId === vendor.id ? null : vendor.id)}
                            className="text-xs font-medium text-[#B08D57] hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <MessageSquarePlus className="w-3.5 h-3.5" />
                            Avaliar
                          </button>
                        )}
                      </div>

                      {vReviews.slice(0, 2).map((rev) => (
                        <div key={rev.id} className="text-xs bg-stone-50 rounded-xl p-2.5 mt-2">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-stone-700">{rev.autor_nome}</span>
                            <span className="text-amber-600">{"★".repeat(rev.nota)}</span>
                          </div>
                          {rev.comentario && <p className="text-stone-600 mt-0.5">{rev.comentario}</p>}
                          <div className="mt-1 text-right">
                            <ReportButton tipo="avaliacao" alvoId={rev.id} label="Denunciar avaliação" className="inline-flex items-center gap-1 text-[10px] text-stone-400 hover:text-stone-700 underline cursor-pointer" />
                          </div>
                        </div>
                      ))}

                      {reviewingId === vendor.id && user && (
                        <form onSubmit={(e) => handleSubmitReview(e, vendor.id)} className="mt-3 p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                          <HoneypotField value={website} onChange={setWebsite} />
                          <div className="flex gap-2">
                            <input
                              type="text"
                              placeholder="Seu nome"
                              aria-label="Seu nome"
                              value={revName}
                              onChange={(e) => setRevName(e.target.value)}
                              className="flex-1 px-2.5 py-1.5 rounded-lg border border-stone-300 text-xs bg-white"
                            />
                            <select aria-label="Nota da avaliação"
                              value={revNota}
                              onChange={(e) => setRevNota(Number(e.target.value))}
                              className="px-2 py-1.5 rounded-lg border border-stone-300 text-xs bg-white"
                            >
                              {[5, 4, 3, 2, 1].map((n) => (
                                <option key={n} value={n}>
                                  {n} ★
                                </option>
                              ))}
                            </select>
                          </div>
                          <textarea
                            rows={2}
                            required
                            placeholder="Conte sua experiência..."
                            value={revComment}
                            onChange={(e) => setRevComment(e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 text-xs bg-white"
                          />
                          <button
                            type="submit"
                            disabled={revBusy}
                            className="px-3 py-1.5 rounded-full bg-[#B08D57] text-white text-xs font-medium disabled:opacity-50"
                          >
                            {revBusy ? "Enviando..." : "Enviar avaliação"}
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

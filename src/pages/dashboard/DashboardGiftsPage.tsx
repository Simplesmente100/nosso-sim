import { CheckCircle2, Plus, QrCode, Sparkles, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { PRESET_GIFT_LISTS } from "../../data/presetGifts";
import { dataService } from "../../services";
import type { GiftContribution, GiftItem } from "../../types/wedding";
import { formatCurrency } from "../../utils/format";
import { useDashboard } from "./DashboardLayout";

export function DashboardGiftsPage() {
  const { wedding, refreshWedding } = useDashboard();

  // PIX settings
  const [chavePix, setChavePix] = useState(wedding.chave_pix);
  const [nomeRecebedor, setNomeRecebedor] = useState(wedding.nome_recebedor_pix);
  const [cidadePix, setCidadePix] = useState(wedding.cidade_pix);
  const [pixSaved, setPixSaved] = useState(false);

  // Gifts & contributions
  const [gifts, setGifts] = useState<GiftItem[]>([]);
  const [contributions, setContributions] = useState<GiftContribution[]>([]);
  const [tab, setTab] = useState<"lista" | "contribuicoes">("lista");

  // New custom gift
  const [gLista, setGLista] = useState("Personalizada");
  const [gNome, setGNome] = useState("");
  const [gDesc, setGDesc] = useState("");
  const [gValor, setGValor] = useState("150");
  const [gCotas, setGCotas] = useState("1");
  const [gImagem, setGImagem] = useState("");

  async function loadAll() {
    const [g, c] = await Promise.all([
      dataService.getGifts(wedding.id),
      dataService.getContributions(wedding.id)
    ]);
    setGifts(g);
    setContributions(c);
  }

  useEffect(() => {
    loadAll();
  }, [wedding.id]);

  async function handleSavePix(e: React.FormEvent) {
    e.preventDefault();
    await dataService.updateWedding(wedding.id, {
      chave_pix: chavePix.trim(),
      nome_recebedor_pix: nomeRecebedor.trim(),
      cidade_pix: cidadePix.trim()
    });
    await refreshWedding();
    setPixSaved(true);
    setTimeout(() => setPixSaved(false), 2500);
  }

  async function handleImportPreset(key: string) {
    await dataService.addPresetGifts(wedding.id, key);
    await loadAll();
  }

  async function handleAddGift(e: React.FormEvent) {
    e.preventDefault();
    if (!gNome.trim()) return;
    await dataService.saveGift({
      casamento_id: wedding.id,
      lista: gLista,
      nome: gNome,
      descricao: gDesc,
      valor: Number(gValor) || 100,
      cotas_total: Math.max(1, Number(gCotas) || 1),
      imagem: gImagem
    });
    setGNome("");
    setGDesc("");
    setGValor("150");
    setGCotas("1");
    setGImagem("");
    await loadAll();
  }

  async function handleDeleteGift(id: string) {
    await dataService.deleteGift(id);
    setGifts((prev) => prev.filter((g) => g.id !== id));
  }

  async function handleToggleContribution(c: GiftContribution) {
    const next = c.status === "confirmado" ? "informado" : "confirmado";
    const updated = await dataService.updateContributionStatus(c.id, next);
    setContributions((prev) => prev.map((item) => (item.id === c.id ? updated : item)));
  }

  const pendingCount = contributions.filter((c) => c.status === "informado").length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif-display text-3xl font-semibold text-stone-900">
          Lista de Presentes &amp; PIX
        </h1>
        <p className="text-sm text-stone-600 mt-1">
          Configure sua chave PIX, importe listas prontas ou crie presentes e cotas personalizadas.
        </p>
      </div>

      {/* PIX Config */}
      <form
        onSubmit={handleSavePix}
        className="rounded-3xl bg-white border border-stone-200/80 p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <QrCode className="w-5 h-5 text-[#B08D57]" />
          <h2 className="font-serif-display text-xl font-semibold">Sua Chave PIX (taxa zero)</h2>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              Chave PIX (e-mail, CPF, telefone ou aleatória)
            </label>
            <input
              type="text"
              value={chavePix}
              onChange={(e) => setChavePix(e.target.value)}
              placeholder="ex.: casal@email.com"
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              Nome do recebedor (até 25 letras)
            </label>
            <input
              type="text"
              maxLength={25}
              value={nomeRecebedor}
              onChange={(e) => setNomeRecebedor(e.target.value)}
              placeholder="Ana Clara e Bruno"
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              Cidade (até 15 letras)
            </label>
            <input
              type="text"
              maxLength={15}
              value={cidadePix}
              onChange={(e) => setCidadePix(e.target.value)}
              placeholder="Fortaleza"
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="px-5 py-2 rounded-full bg-[#B08D57] hover:bg-[#997845] text-white text-sm font-medium cursor-pointer"
          >
            Salvar dados do PIX
          </button>
          {pixSaved && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="w-4 h-4" /> Chave PIX salva!
            </span>
          )}
        </div>
      </form>

      {/* Tabs */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab("lista")}
          className={`px-5 py-2 rounded-full text-sm font-medium cursor-pointer ${
            tab === "lista"
              ? "bg-stone-900 text-white"
              : "bg-white border border-stone-200 text-stone-700"
          }`}
        >
          Meus presentes ({gifts.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("contribuicoes")}
          className={`px-5 py-2 rounded-full text-sm font-medium cursor-pointer ${
            tab === "contribuicoes"
              ? "bg-stone-900 text-white"
              : "bg-white border border-stone-200 text-stone-700"
          }`}
        >
          Presentes recebidos ({contributions.length})
          {pendingCount > 0 && (
            <span className="ml-2 px-2 py-0.5 rounded-full bg-amber-500 text-white text-xs">
              {pendingCount}
            </span>
          )}
        </button>
      </div>

      {tab === "lista" ? (
        <div className="space-y-6">
          {/* Preset lists */}
          <div className="rounded-3xl bg-white border border-stone-200/80 p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#B08D57]" />
              <h2 className="font-serif-display text-lg font-semibold">
                Importar listas prontas com 1 clique
              </h2>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              {PRESET_GIFT_LISTS.map((preset) => (
                <div
                  key={preset.key}
                  className="rounded-2xl border border-stone-200 p-4 flex flex-col justify-between gap-3 bg-[#FAF8F5]"
                >
                  <div>
                    <p className="font-semibold text-sm text-stone-900">{preset.titulo}</p>
                    <p className="text-xs text-stone-600 mt-1">{preset.descricao}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleImportPreset(preset.key)}
                    className="w-full py-2 rounded-full bg-white border border-stone-300 hover:bg-stone-100 text-xs font-medium text-stone-800 cursor-pointer"
                  >
                    + Adicionar {preset.itens.length} itens
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Add custom gift */}
          <form
            onSubmit={handleAddGift}
            className="rounded-3xl bg-white border border-stone-200/80 p-6 space-y-4"
          >
            <h2 className="font-serif-display text-lg font-semibold">
              Adicionar presente ou cota personalizada
            </h2>
            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={gNome}
                onChange={(e) => setGNome(e.target.value)}
                placeholder="Nome do presente *"
                className="rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
              />
              <input
                type="text"
                value={gLista}
                onChange={(e) => setGLista(e.target.value)}
                placeholder="Categoria (ex.: Lua de Mel)"
                className="rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={1}
                  step="0.01"
                  required
                  value={gValor}
                  onChange={(e) => setGValor(e.target.value)}
                  placeholder="Valor (R$)"
                  className="rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  min={1}
                  value={gCotas}
                  onChange={(e) => setGCotas(e.target.value)}
                  placeholder="Cotas"
                  title="Quantidade de cotas (1 para presente inteiro)"
                  className="rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={gDesc}
                onChange={(e) => setGDesc(e.target.value)}
                placeholder="Descrição curta (opcional)"
                className="rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
              />
              <input
                type="url"
                value={gImagem}
                onChange={(e) => setGImagem(e.target.value)}
                placeholder="URL da foto (opcional)"
                className="rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-stone-900 text-white text-sm font-medium cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Adicionar presente
            </button>
          </form>

          {/* Gift list */}
          <div className="grid sm:grid-cols-2 gap-4">
            {gifts.map((g) => (
              <div
                key={g.id}
                className="rounded-2xl bg-white border border-stone-200 p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {g.imagem && (
                    <img
                      src={g.imagem}
                      alt={g.nome}
                      className="w-14 h-14 rounded-xl object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-wider text-stone-400">{g.lista}</p>
                    <p className="font-semibold text-sm text-stone-900 truncate">{g.nome}</p>
                    <p className="text-xs text-stone-600">
                      {formatCurrency(g.valor)} • {g.cotas_vendidas}/{g.cotas_total}{" "}
                      {g.cotas_total > 1 ? "cotas" : "unidade"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteGift(g.id)}
                  className="p-2 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                  aria-label="Excluir presente"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {contributions.length === 0 ? (
            <div className="rounded-3xl bg-white border border-stone-200 p-10 text-center text-sm text-stone-500">
              Nenhum presente informado ainda.
            </div>
          ) : (
            contributions.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl bg-white border border-stone-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-stone-900">{c.nome_convidado}</span>
                    <span className="text-xs text-stone-500">presenteou</span>
                    <span className="font-medium text-stone-800">{c.nome_presente}</span>
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                        c.status === "confirmado"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {c.status === "confirmado" ? "Recebido (confirmado)" : "PIX informado"}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#9A7843]">
                    {formatCurrency(c.valor)} ({c.cotas} {c.cotas > 1 ? "cotas" : "cota"})
                  </p>
                  {c.mensagem && (
                    <p className="text-xs text-stone-600 italic">“{c.mensagem}”</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleContribution(c)}
                  className={`px-4 py-2 rounded-full text-xs font-medium shrink-0 cursor-pointer transition ${
                    c.status === "confirmado"
                      ? "bg-stone-100 text-stone-700 hover:bg-stone-200"
                      : "bg-emerald-600 text-white hover:bg-emerald-700"
                  }`}
                >
                  {c.status === "confirmado" ? "Marcar como pendente" : "Confirmar recebimento"}
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

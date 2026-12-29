import { Link } from "react-router-dom";
import { EmptyState } from "../../components/EmptyState";
import { Download, PiggyBank, Plus, Trash2, Wallet } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { dataService } from "../../services";
import type { BudgetItem, BudgetStatus } from "../../types/wedding";
import { formatCurrency, formatWeddingDate } from "../../utils/format";
import {
  BUDGET_CATEGORIES,
  calculateBudgetSummary,
  exportBudgetToCsv
} from "../../utils/planning";
import { useDashboard } from "./DashboardLayout";

const STATUS_LABEL: Record<BudgetStatus, { label: string; cls: string }> = {
  orcando: { label: "Orçando", cls: "bg-stone-100 text-stone-700" },
  contratado: { label: "Contratado", cls: "bg-blue-100 text-blue-800" },
  parcial: { label: "Pago parcial", cls: "bg-amber-100 text-amber-800" },
  pago: { label: "Pago", cls: "bg-emerald-100 text-emerald-800" }
};

export function DashboardBudgetPage() {
  const { wedding, updateWeddingState } = useDashboard();
  const [items, setItems] = useState<BudgetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState(String(wedding.orcamento_meta || 0));
  const [reservaPct, setReservaPct] = useState(String(wedding.orcamento_reserva_pct ?? 10));
  const [savingMeta, setSavingMeta] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [categoria, setCategoria] = useState<string>(BUDGET_CATEGORIES[0]);
  const [descricao, setDescricao] = useState("");
  const [fornecedor, setFornecedor] = useState("");
  const [valorPrevisto, setValorPrevisto] = useState("0");
  const [valorContratado, setValorContratado] = useState("0");
  const [valorPago, setValorPago] = useState("0");
  const [vencimento, setVencimento] = useState("");
  const [status, setStatus] = useState<BudgetStatus>("orcando");
  const [notas, setNotas] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setItems(await dataService.getBudgetItems(wedding.id));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [wedding.id]);

  const summary = useMemo(
    () =>
      calculateBudgetSummary(
        items,
        Number(meta) || 0,
        Number(reservaPct) || 0,
        wedding.data
      ),
    [items, meta, reservaPct, wedding.data]
  );

  const handleSaveMeta = async () => {
    setSavingMeta(true);
    try {
      const updated = await dataService.updateWedding(wedding.id, {
        orcamento_meta: Math.max(0, Number(meta) || 0),
        orcamento_reserva_pct: Math.max(0, Math.min(50, Math.round(Number(reservaPct) || 0)))
      });
      updateWeddingState(updated);
    } finally {
      setSavingMeta(false);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setCategoria(BUDGET_CATEGORIES[0]);
    setDescricao("");
    setFornecedor("");
    setValorPrevisto("0");
    setValorContratado("0");
    setValorPago("0");
    setVencimento("");
    setStatus("orcando");
    setNotas("");
  };

  const openEdit = (item: BudgetItem) => {
    setEditingId(item.id);
    setCategoria(item.categoria);
    setDescricao(item.descricao);
    setFornecedor(item.fornecedor);
    setValorPrevisto(String(item.valor_previsto));
    setValorContratado(String(item.valor_contratado));
    setValorPago(String(item.valor_pago));
    setVencimento(item.vencimento ?? "");
    setStatus(item.status);
    setNotas(item.notas);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!descricao.trim()) return;
    setSaving(true);
    try {
      await dataService.saveBudgetItem(wedding.id, {
        id: editingId ?? undefined,
        categoria,
        descricao: descricao.trim(),
        fornecedor: fornecedor.trim(),
        valor_previsto: Math.max(0, Number(valorPrevisto) || 0),
        valor_contratado: Math.max(0, Number(valorContratado) || 0),
        valor_pago: Math.max(0, Number(valorPago) || 0),
        vencimento: vencimento || null,
        status,
        notas: notas.trim()
      });
      setShowForm(false);
      resetForm();
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await dataService.deleteBudgetItem(id);
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const handleExportCsv = () => {
    const csv = exportBudgetToCsv(items);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `orcamento-${wedding.slug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-stone-900">
            Planejador de Orçamento
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Acompanhe previsto, contratado, pago, reserva de emergência e quanto guardar por mês.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={items.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-stone-300 bg-white text-stone-700 text-sm hover:bg-stone-50 disabled:opacity-40"
          >
            <Download className="w-4 h-4" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#B08D57] text-white text-sm font-medium hover:bg-[#997845]"
          >
            <Plus className="w-4 h-4" />
            Novo lançamento
          </button>
        </div>
      </div>

      {/* Meta & Reserva */}
      <div className="rounded-3xl bg-white border border-stone-200 p-5 flex flex-wrap items-end gap-4">
        <div className="flex-1 min-w-[180px]">
          <label htmlFor="DashboardBudgetPage-1" className="block text-xs font-medium text-stone-600 mb-1">
            Meta de orçamento (R$)
          </label>
          <input id="DashboardBudgetPage-1"
            type="number"
            min={0}
            step="100"
            value={meta}
            onChange={(e) => setMeta(e.target.value)}
            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="w-44">
          <label htmlFor="DashboardBudgetPage-2" className="block text-xs font-medium text-stone-600 mb-1">
            Reserva de emergência (%)
          </label>
          <input id="DashboardBudgetPage-2"
            type="number"
            min={0}
            max={50}
            value={reservaPct}
            onChange={(e) => setReservaPct(e.target.value)}
            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={() => void handleSaveMeta()}
          disabled={savingMeta}
          className="px-4 py-2 rounded-full bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 disabled:opacity-50"
        >
          {savingMeta ? "Salvando..." : "Salvar meta"}
        </button>
      </div>

      {/* KPIs */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl bg-white border border-stone-200 p-5">
          <p className="text-xs text-stone-500">Previsto</p>
          <p className="text-2xl font-semibold text-stone-900 mt-1">{formatCurrency(summary.previsto)}</p>
          <p className="text-xs text-stone-500 mt-1">
            Contratado: {formatCurrency(summary.contratado)}
          </p>
        </div>
        <div className="rounded-3xl bg-white border border-stone-200 p-5">
          <p className="text-xs text-stone-500">Já pago</p>
          <p className="text-2xl font-semibold text-emerald-700 mt-1">{formatCurrency(summary.pago)}</p>
          <p className="text-xs text-stone-500 mt-1">
            Saldo a pagar: {formatCurrency(summary.saldoAPagar)}
          </p>
        </div>
        <div className="rounded-3xl bg-white border border-stone-200 p-5">
          <p className="text-xs text-stone-500 flex items-center gap-1">
            <Wallet className="w-3.5 h-3.5 text-[#B08D57]" />
            Total + reserva ({reservaPct}%)
          </p>
          <p className="text-2xl font-semibold text-stone-900 mt-1">
            {formatCurrency(summary.totalComReserva)}
          </p>
          <p className="text-xs text-stone-500 mt-1">
            Reserva: {formatCurrency(summary.reservaSugerida)}
          </p>
        </div>
        <div className="rounded-3xl bg-[#B08D57]/10 border border-[#B08D57]/30 p-5">
          <p className="text-xs text-[#8A6C3D] font-medium flex items-center gap-1">
            <PiggyBank className="w-3.5 h-3.5" />
            Guardar por mês
          </p>
          <p className="text-2xl font-semibold text-[#8A6C3D] mt-1">
            {formatCurrency(summary.guardarPorMes)}
          </p>
          <p className="text-xs text-stone-600 mt-1">
            Em {summary.mesesRestantes} {summary.mesesRestantes === 1 ? "mês" : "meses"} até o casamento
          </p>
        </div>
      </div>

      {/* Resumo por categoria */}
      {summary.porCategoria.length > 0 && (
        <div className="rounded-3xl bg-white border border-stone-200 p-6 space-y-3">
          <h2 className="font-semibold text-stone-900 text-sm">Distribuição por categoria</h2>
          <div className="space-y-2.5">
            {summary.porCategoria.map((cat) => (
              <div key={cat.categoria} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-stone-700">{cat.categoria}</span>
                  <span className="text-stone-600">
                    Pago {formatCurrency(cat.pago)} de {formatCurrency(cat.contratado > 0 ? cat.contratado : cat.previsto)} ({cat.percentualDoTotal}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#B08D57]"
                    style={{ width: `${Math.min(100, cat.percentualDoTotal)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Formulário */}
      {showForm && (
        <form
          onSubmit={handleSave}
          className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4"
        >
          <h2 className="font-semibold text-stone-900">
            {editingId ? "Editar item do orçamento" : "Novo item do orçamento"}
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label htmlFor="DashboardBudgetPage-b1" className="block text-xs font-medium text-stone-600 mb-1">Categoria</label>
              <select id="DashboardBudgetPage-b1"
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
              >
                {BUDGET_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="DashboardBudgetPage-b2" className="block text-xs font-medium text-stone-600 mb-1">Descrição *</label>
              <input id="DashboardBudgetPage-b2"
                type="text"
                required
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Ex.: Buffet jantar completo para 120 convidados"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="DashboardBudgetPage-b3" className="block text-xs font-medium text-stone-600 mb-1">Fornecedor</label>
              <input id="DashboardBudgetPage-b3"
                type="text"
                value={fornecedor}
                onChange={(e) => setFornecedor(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="DashboardBudgetPage-b4" className="block text-xs font-medium text-stone-600 mb-1">Valor previsto (R$)</label>
              <input id="DashboardBudgetPage-b4"
                type="number"
                min={0}
                step="0.01"
                value={valorPrevisto}
                onChange={(e) => setValorPrevisto(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="DashboardBudgetPage-b5" className="block text-xs font-medium text-stone-600 mb-1">Valor contratado (R$)</label>
              <input id="DashboardBudgetPage-b5"
                type="number"
                min={0}
                step="0.01"
                value={valorContratado}
                onChange={(e) => setValorContratado(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="DashboardBudgetPage-b6" className="block text-xs font-medium text-stone-600 mb-1">Valor pago (R$)</label>
              <input id="DashboardBudgetPage-b6"
                type="number"
                min={0}
                step="0.01"
                value={valorPago}
                onChange={(e) => setValorPago(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="DashboardBudgetPage-b7" className="block text-xs font-medium text-stone-600 mb-1">Próximo vencimento</label>
              <input id="DashboardBudgetPage-b7"
                type="date"
                value={vencimento}
                onChange={(e) => setVencimento(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="DashboardBudgetPage-b8" className="block text-xs font-medium text-stone-600 mb-1">Status</label>
              <select id="DashboardBudgetPage-b8"
                value={status}
                onChange={(e) => setStatus(e.target.value as BudgetStatus)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
              >
                <option value="orcando">Orçando</option>
                <option value="contratado">Contratado</option>
                <option value="parcial">Pago parcial</option>
                <option value="pago">Pago</option>
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="DashboardBudgetPage-b9" className="block text-xs font-medium text-stone-600 mb-1">Notas</label>
              <input id="DashboardBudgetPage-b9"
                type="text"
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                placeholder="Condições de pagamento, parcelas..."
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                resetForm();
              }}
              className="px-4 py-2 rounded-full border border-stone-300 text-sm text-stone-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-full bg-[#B08D57] text-white text-sm font-medium hover:bg-[#997845] disabled:opacity-50"
            >
              {saving ? "Salvando..." : "Salvar item"}
            </button>
          </div>
        </form>
      )}

      {/* Tabela de itens */}
      {loading ? (
        <div className="py-10 text-center text-sm text-stone-500">Carregando orçamento...</div>
      ) : items.length === 0 ? (
        <EmptyState
          title="Nenhum item de orçamento ainda"
          description={<>Adicione lançamentos ou comece com uma estimativa pronta nas <Link to="/painel/calculadoras" className="underline font-medium">Calculadoras</Link>.</>}
          actionLabel="Abrir calculadoras"
          actionTo="/painel/calculadoras"
        />
      ) : (
        <div className="rounded-3xl bg-white border border-stone-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-stone-50 border-b border-stone-200 text-xs text-stone-500 uppercase">
              <tr>
                <th className="px-4 py-3">Item / Fornecedor</th>
                <th className="px-4 py-3">Previsto</th>
                <th className="px-4 py-3">Contratado</th>
                <th className="px-4 py-3">Pago</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-stone-50/70">
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="text-left font-medium text-stone-900 hover:text-[#8A6C3D]"
                    >
                      {item.descricao}
                    </button>
                    <p className="text-xs text-stone-500">
                      {item.categoria}
                      {item.fornecedor ? ` • ${item.fornecedor}` : ""}
                      {item.vencimento ? ` • Venc.: ${formatWeddingDate(item.vencimento)}` : ""}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-stone-700">{formatCurrency(item.valor_previsto)}</td>
                  <td className="px-4 py-3 text-stone-700">{formatCurrency(item.valor_contratado)}</td>
                  <td className="px-4 py-3 text-emerald-700 font-medium">{formatCurrency(item.valor_pago)}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${STATUS_LABEL[item.status].cls}`}>
                      {STATUS_LABEL[item.status].label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => void handleDelete(item.id)}
                      className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg"
                      aria-label="Excluir item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

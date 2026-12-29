import {
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  ListChecks,
  Plus,
  Sparkles,
  Trash2
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { dataService } from "../../services";
import type { ChecklistStatus, ChecklistTask } from "../../types/wedding";
import { formatWeddingDate } from "../../utils/format";
import {
  CHECKLIST_CATEGORIES,
  computeDueDate,
  formatMonthsBeforeLabel
} from "../../utils/planning";
import { useDashboard } from "./DashboardLayout";

const STATUS_META: Record<ChecklistStatus, { label: string; badge: string }> = {
  pendente: { label: "Pendente", badge: "bg-stone-100 text-stone-700" },
  em_andamento: { label: "Em andamento", badge: "bg-amber-100 text-amber-800" },
  concluida: { label: "Concluída", badge: "bg-emerald-100 text-emerald-800" }
};

export function DashboardChecklistPage() {
  const { wedding } = useDashboard();
  const [tasks, setTasks] = useState<ChecklistTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [filterStatus, setFilterStatus] = useState<"todos" | ChecklistStatus>("todos");
  const [filterCategory, setFilterCategory] = useState<string>("Todas");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [titulo, setTitulo] = useState("");
  const [categoria, setCategoria] = useState<string>(CHECKLIST_CATEGORIES[0]);
  const [mesesAntes, setMesesAntes] = useState(6);
  const [prazo, setPrazo] = useState("");
  const [responsavel, setResponsavel] = useState("Casal");
  const [status, setStatus] = useState<ChecklistStatus>("pendente");
  const [notas, setNotas] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");

  const loadTasks = async () => {
    setLoading(true);
    try {
      const list = await dataService.getChecklist(wedding.id);
      setTasks(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadTasks();
  }, [wedding.id]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter((t) => t.status === "concluida").length;
    const inProgress = tasks.filter((t) => t.status === "em_andamento").length;
    const today = new Date().toISOString().slice(0, 10);
    const overdue = tasks.filter(
      (t) => t.status !== "concluida" && t.prazo && t.prazo < today
    ).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, done, inProgress, overdue, pct };
  }, [tasks]);

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (filterStatus !== "todos" && t.status !== filterStatus) return false;
      if (filterCategory !== "Todas" && t.categoria !== filterCategory) return false;
      return true;
    });
  }, [tasks, filterStatus, filterCategory]);

  const grouped = useMemo(() => {
    const map = new Map<number, ChecklistTask[]>();
    for (const t of filtered) {
      const arr = map.get(t.meses_antes) ?? [];
      arr.push(t);
      map.set(t.meses_antes, arr);
    }
    return Array.from(map.entries()).sort((a, b) => b[0] - a[0]);
  }, [filtered]);

  const resetForm = () => {
    setEditingId(null);
    setTitulo("");
    setCategoria(CHECKLIST_CATEGORIES[0]);
    setMesesAntes(6);
    setPrazo(computeDueDate(wedding.data, 6) ?? "");
    setResponsavel("Casal");
    setStatus("pendente");
    setNotas("");
  };

  const openNew = () => {
    resetForm();
    setShowForm(true);
  };

  const openEdit = (t: ChecklistTask) => {
    setEditingId(t.id);
    setTitulo(t.titulo);
    setCategoria(t.categoria);
    setMesesAntes(t.meses_antes);
    setPrazo(t.prazo ?? "");
    setResponsavel(t.responsavel);
    setStatus(t.status);
    setNotas(t.notas);
    setShowForm(true);
  };

  const handleSeed = async () => {
    setSeeding(true);
    setFeedback("");
    try {
      const added = await dataService.seedDefaultChecklist(wedding.id, wedding.data);
      await loadTasks();
      setFeedback(
        added.length > 0
          ? `${added.length} tarefas do cronograma foram adicionadas com prazos calculados para ${formatWeddingDate(wedding.data)}.`
          : "Todas as tarefas padrão já estavam no seu checklist."
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titulo.trim()) return;
    setSaving(true);
    try {
      await dataService.saveChecklistTask(wedding.id, {
        id: editingId ?? undefined,
        titulo: titulo.trim(),
        categoria,
        meses_antes: mesesAntes,
        prazo: prazo || computeDueDate(wedding.data, mesesAntes),
        responsavel: responsavel.trim() || "Casal",
        status,
        notas: notas.trim(),
        ordem: editingId
          ? tasks.find((t) => t.id === editingId)?.ordem ?? tasks.length + 1
          : tasks.length + 1
      });
      setShowForm(false);
      resetForm();
      await loadTasks();
    } finally {
      setSaving(false);
    }
  };

  const cycleStatus = async (task: ChecklistTask) => {
    const next: ChecklistStatus =
      task.status === "pendente"
        ? "em_andamento"
        : task.status === "em_andamento"
          ? "concluida"
          : "pendente";
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: next } : t)));
    await dataService.saveChecklistTask(wedding.id, { ...task, status: next });
  };

  const handleDelete = async (id: string) => {
    await dataService.deleteChecklistTask(id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-stone-900">
            Checklist do Casamento
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Cronograma interativo com prazos automáticos a partir da data do casamento ({formatWeddingDate(wedding.data)}).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleSeed}
            disabled={seeding}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#B08D57]/40 bg-[#B08D57]/10 text-[#8A6C3D] text-sm font-medium hover:bg-[#B08D57]/20 transition disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            {seeding ? "Gerando..." : "Gerar cronograma pronto"}
          </button>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#B08D57] text-white text-sm font-medium hover:bg-[#997845] transition"
          >
            <Plus className="w-4 h-4" />
            Nova tarefa
          </button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
          {feedback}
        </div>
      )}

      {/* Progresso */}
      <div className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ListChecks className="w-5 h-5 text-[#B08D57]" />
            <span className="font-semibold text-stone-900">
              Progresso geral: {stats.pct}%
            </span>
          </div>
          <div className="flex flex-wrap gap-4 text-xs text-stone-600">
            <span><strong>{stats.done}</strong> concluídas</span>
            <span><strong>{stats.inProgress}</strong> em andamento</span>
            <span><strong>{stats.total - stats.done - stats.inProgress}</strong> pendentes</span>
            {stats.overdue > 0 && (
              <span className="text-rose-700 font-semibold">{stats.overdue} atrasada(s)</span>
            )}
          </div>
        </div>
        <div className="h-3 rounded-full bg-stone-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#B08D57] transition-all duration-300"
            style={{ width: `${stats.pct}%` }}
          />
        </div>
      </div>

      {/* Formulário */}
      {showForm && (
        <form
          onSubmit={handleSave}
          className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4"
        >
          <h2 className="font-semibold text-stone-900">
            {editingId ? "Editar tarefa" : "Adicionar nova tarefa"}
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="DashboardChecklistPage-b1" className="block text-xs font-medium text-stone-600 mb-1">Título *</label>
              <input id="DashboardChecklistPage-b1"
                type="text"
                required
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ex.: Agendar degustação do buffet"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="DashboardChecklistPage-b2" className="block text-xs font-medium text-stone-600 mb-1">Categoria</label>
              <select id="DashboardChecklistPage-b2"
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
              >
                {CHECKLIST_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="DashboardChecklistPage-b3" className="block text-xs font-medium text-stone-600 mb-1">Etapa (meses antes)</label>
              <input id="DashboardChecklistPage-b3"
                type="number"
                min={0}
                max={24}
                value={mesesAntes}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  setMesesAntes(val);
                  if (!editingId) setPrazo(computeDueDate(wedding.data, val) ?? "");
                }}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="DashboardChecklistPage-b4" className="block text-xs font-medium text-stone-600 mb-1">Prazo</label>
              <input id="DashboardChecklistPage-b4"
                type="date"
                value={prazo}
                onChange={(e) => setPrazo(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="DashboardChecklistPage-b5" className="block text-xs font-medium text-stone-600 mb-1">Responsável</label>
              <input id="DashboardChecklistPage-b5"
                type="text"
                value={responsavel}
                onChange={(e) => setResponsavel(e.target.value)}
                placeholder="Ex.: Casal, Assessoria, Padrinhos"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="DashboardChecklistPage-b6" className="block text-xs font-medium text-stone-600 mb-1">Status</label>
              <select id="DashboardChecklistPage-b6"
                value={status}
                onChange={(e) => setStatus(e.target.value as ChecklistStatus)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
              >
                <option value="pendente">Pendente</option>
                <option value="em_andamento">Em andamento</option>
                <option value="concluida">Concluída</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="DashboardChecklistPage-b7" className="block text-xs font-medium text-stone-600 mb-1">Observações</label>
              <textarea id="DashboardChecklistPage-b7"
                rows={2}
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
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
              {saving ? "Salvando..." : "Salvar tarefa"}
            </button>
          </div>
        </form>
      )}

      {/* Filtros */}
      <div className="flex flex-wrap items-center gap-2">
        {(["todos", "pendente", "em_andamento", "concluida"] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilterStatus(st)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition ${
              filterStatus === st
                ? "bg-stone-900 text-white"
                : "bg-white border border-stone-200 text-stone-600 hover:bg-stone-50"
            }`}
          >
            {st === "todos" ? "Todas" : STATUS_META[st].label}
          </button>
        ))}
        <select
          aria-label="Filtrar tarefas por categoria"
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="ml-auto rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs text-stone-700"
        >
          <option value="Todas">Todas as categorias</option>
          {CHECKLIST_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* Lista agrupada por meses antes */}
      {loading ? (
        <div className="py-10 text-center text-sm text-stone-500">Carregando tarefas...</div>
      ) : grouped.length === 0 ? (
        <div className="rounded-3xl bg-white border border-dashed border-stone-300 p-10 text-center space-y-3">
          <p className="text-sm text-stone-600">
            Nenhuma tarefa encontrada. Clique em <strong>Gerar cronograma pronto</strong> para começar com 24 tarefas organizadas por mês.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {grouped.map(([months, list]) => (
            <section
              key={months}
              className="rounded-3xl bg-white border border-stone-200 overflow-hidden"
            >
              <div className="px-5 py-3 bg-stone-50 border-b border-stone-200 flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider font-semibold text-[#8A6C3D]">
                  {formatMonthsBeforeLabel(months)}
                </span>
                <span className="text-xs text-stone-500">
                  {list.filter((t) => t.status === "concluida").length}/{list.length} concluídas
                </span>
              </div>
              <div className="divide-y divide-stone-100">
                {list.map((task) => {
                  const today = new Date().toISOString().slice(0, 10);
                  const isOverdue =
                    task.status !== "concluida" && Boolean(task.prazo && task.prazo < today);
                  return (
                    <div
                      key={task.id}
                      className="p-4 flex items-start gap-3 hover:bg-stone-50/70 transition"
                    >
                      <button
                        type="button"
                        onClick={() => void cycleStatus(task)}
                        title="Alternar status"
                        className="mt-0.5 text-[#B08D57] hover:scale-105 transition"
                      >
                        {task.status === "concluida" ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                        ) : task.status === "em_andamento" ? (
                          <Clock className="w-5 h-5 text-amber-600" />
                        ) : (
                          <Circle className="w-5 h-5 text-stone-300" />
                        )}
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(task)}
                            className={`text-left text-sm font-medium ${
                              task.status === "concluida"
                                ? "line-through text-stone-400"
                                : "text-stone-900 hover:text-[#8A6C3D]"
                            }`}
                          >
                            {task.titulo}
                          </button>
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${STATUS_META[task.status].badge}`}>
                            {STATUS_META[task.status].label}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[11px] bg-stone-100 text-stone-600">
                            {task.categoria}
                          </span>
                        </div>
                        {task.notas && (
                          <p className="text-xs text-stone-500 mt-1">{task.notas}</p>
                        )}
                        <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-stone-500">
                          <span>Responsável: <strong>{task.responsavel}</strong></span>
                          {task.prazo && (
                            <span className={`inline-flex items-center gap-1 ${isOverdue ? "text-rose-700 font-semibold" : ""}`}>
                              <CalendarClock className="w-3.5 h-3.5" />
                              Prazo: {formatWeddingDate(task.prazo)}
                              {isOverdue ? " (atrasada)" : ""}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDelete(task.id)}
                        className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg"
                        aria-label="Excluir tarefa"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

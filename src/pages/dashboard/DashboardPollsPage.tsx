import { EmptyState } from "../../components/EmptyState";
import { BarChart3, Plus, Power, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { dataService } from "../../services";
import type { Poll, PollVote } from "../../types/wedding";
import { calculatePollResults } from "../../utils/planning";
import { useDashboard } from "./DashboardLayout";

export function DashboardPollsPage() {
  const { wedding } = useDashboard();
  const [polls, setPolls] = useState<Poll[]>([]);
  const [votes, setVotes] = useState<PollVote[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [pergunta, setPergunta] = useState("");
  const [opcoes, setOpcoes] = useState<string[]>(["", "", ""]);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [p, v] = await Promise.all([
        dataService.getPolls(wedding.id),
        dataService.getPollVotes(wedding.id)
      ]);
      setPolls(p);
      setVotes(v);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [wedding.id]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanOpts = opcoes
      .map((o) => o.trim())
      .filter(Boolean)
      .map((texto, idx) => ({ id: `opt-${Date.now()}-${idx}`, texto }));
    if (!pergunta.trim() || cleanOpts.length < 2) return;

    setSaving(true);
    try {
      await dataService.savePoll(wedding.id, {
        pergunta: pergunta.trim(),
        opcoes: cleanOpts,
        ativa: true,
        ordem: polls.length + 1
      });
      setPergunta("");
      setOpcoes(["", "", ""]);
      setShowForm(false);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (poll: Poll) => {
    await dataService.savePoll(wedding.id, { ...poll, ativa: !poll.ativa });
    await load();
  };

  const handleDelete = async (id: string) => {
    await dataService.deletePoll(id);
    setPolls((prev) => prev.filter((p) => p.id !== id));
    setVotes((prev) => prev.filter((v) => v.enquete_id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-stone-900">
            Enquetes para Convidados
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Crie perguntas divertidas sobre a playlist, lua de mel ou cardápio — elas aparecem automaticamente no site do casal.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#B08D57] text-white text-sm font-medium hover:bg-[#997845]"
        >
          <Plus className="w-4 h-4" />
          Nova enquete
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4"
        >
          <h2 className="font-semibold text-stone-900">Criar enquete</h2>
          <div>
            <label htmlFor="DashboardPollsPage-b1" className="block text-xs font-medium text-stone-600 mb-1">Pergunta *</label>
            <input id="DashboardPollsPage-b1"
              type="text"
              required
              value={pergunta}
              onChange={(e) => setPergunta(e.target.value)}
              placeholder="Ex.: Qual música não pode faltar na pista?"
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="space-y-2">
            <label className="block text-xs font-medium text-stone-600">
              Opções de resposta (mínimo 2)
            </label>
            {opcoes.map((opt, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  type="text"
                  value={opt}
                  onChange={(e) =>
                    setOpcoes((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                  }
                  placeholder={`Opção ${idx + 1}`}
                  className="flex-1 rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
                {opcoes.length > 2 && (
                  <button aria-label="Excluir"
                    type="button"
                    onClick={() => setOpcoes((prev) => prev.filter((_, i) => i !== idx))}
                    className="px-2.5 text-stone-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
            {opcoes.length < 6 && (
              <button
                type="button"
                onClick={() => setOpcoes((prev) => [...prev, ""])}
                className="text-xs text-[#8A6C3D] font-medium hover:underline"
              >
                + Adicionar opção
              </button>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-full border border-stone-300 text-sm text-stone-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-full bg-[#B08D57] text-white text-sm font-medium hover:bg-[#997845] disabled:opacity-50"
            >
              {saving ? "Salvando..." : "Publicar enquete"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="py-10 text-center text-sm text-stone-500">Carregando enquetes...</div>
      ) : polls.length === 0 ? (
        <EmptyState
          title="Nenhuma enquete criada ainda"
          description="Crie a primeira enquete para saber, por exemplo, o sabor de bolo preferido ou quem vai ao chá de panela."
          actionLabel="Criar enquete"
          onAction={() => document.querySelector<HTMLInputElement>('form input')?.focus()}
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {polls.map((poll) => {
            const res = calculatePollResults(poll, votes);
            return (
              <div
                key={poll.id}
                className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium mb-2 ${
                        poll.ativa
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-stone-100 text-stone-600"
                      }`}
                    >
                      {poll.ativa ? "Aberta para votos" : "Encerrada"}
                    </span>
                    <h3 className="font-semibold text-stone-900">{poll.pergunta}</h3>
                    <p className="text-xs text-stone-500 mt-0.5 flex items-center gap-1">
                      <BarChart3 className="w-3.5 h-3.5" />
                      {res.totalVotos} {res.totalVotos === 1 ? "voto" : "votos"}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => void toggleActive(poll)}
                      title={poll.ativa ? "Encerrar enquete" : "Reabrir enquete"}
                      className="p-2 rounded-lg text-stone-500 hover:bg-stone-100"
                    >
                      <Power className="w-4 h-4" />
                    </button>
                    <button aria-label="Excluir"
                      type="button"
                      onClick={() => void handleDelete(poll.id)}
                      title="Excluir enquete"
                      className="p-2 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {res.opcoes.map((opt) => (
                    <div key={opt.id} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-stone-700 font-medium">{opt.texto}</span>
                        <span className="text-stone-500">
                          {opt.votos} ({opt.percentual}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#B08D57]"
                          style={{ width: `${opt.percentual}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

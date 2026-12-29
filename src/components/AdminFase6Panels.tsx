import { Bug, MessageCircleHeart, RefreshCw, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { dataService } from "../services";
import type { BetaFeedback, BetaFeedbackStatus, ClientErrorLog } from "../types/wedding";

const fmt = (iso: string) => (iso ? new Date(iso).toLocaleString("pt-BR") : "");

export function AdminErrorsPanel() {
  const [items, setItems] = useState<ClientErrorLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showResolved, setShowResolved] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setItems(await dataService.adminListClientErrors());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível carregar os erros.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function update(id: string, resolvido: boolean, excluir = false) {
    try {
      await dataService.adminUpdateClientError(id, resolvido, excluir);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível atualizar.");
    }
  }

  const visible = items.filter((e) => showResolved || !e.resolvido);

  return (
    <section className="space-y-4" aria-labelledby="admin-erros-titulo">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="admin-erros-titulo" className="font-semibold text-stone-900 flex items-center gap-2">
          <Bug className="w-4 h-4" aria-hidden="true" /> Erros registrados no site
        </h2>
        <div className="flex items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-1.5 text-stone-700">
            <input type="checkbox" checked={showResolved} onChange={(e) => setShowResolved(e.target.checked)} /> Mostrar resolvidos
          </label>
          <button type="button" onClick={() => void load()} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-stone-300">
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" /> Atualizar
          </button>
        </div>
      </div>
      <p className="text-xs text-stone-600">
        Registro próprio e gratuito. Mensagens e pilhas são limpas de dados pessoais (e-mails, telefones, tokens) antes de salvar.
      </p>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {loading ? (
        <p className="text-sm text-stone-600">Carregando...</p>
      ) : visible.length === 0 ? (
        <p className="text-sm text-stone-600 rounded-2xl bg-white border border-stone-200 p-6 text-center">Nenhum erro registrado. 🎉</p>
      ) : (
        <ul className="space-y-3">
          {visible.map((e) => (
            <li key={e.id} className={`rounded-2xl bg-white border p-4 space-y-2 ${e.resolvido ? "border-emerald-200 opacity-75" : "border-stone-200"}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="text-sm font-medium text-stone-900 break-words">{e.mensagem}</p>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-stone-100 text-stone-700">{e.ocorrencias}x · {e.tipo}</span>
              </div>
              <p className="text-xs text-stone-600 break-all">
                Rota: <code>{e.rota || "/"}</code> · Última: {fmt(e.ultima_em)} · Versão: {e.versao || "-"}
              </p>
              {e.pilha && (
                <details className="text-xs text-stone-600">
                  <summary className="cursor-pointer">Ver pilha</summary>
                  <pre className="mt-1 whitespace-pre-wrap break-all bg-stone-50 rounded-lg p-2">{e.pilha}</pre>
                </details>
              )}
              <div className="flex gap-2">
                <button type="button" onClick={() => void update(e.id, !e.resolvido)} className="px-3 py-1 rounded-full border border-stone-300 text-xs">
                  {e.resolvido ? "Reabrir" : "Marcar como resolvido"}
                </button>
                <button type="button" onClick={() => void update(e.id, e.resolvido, true)} className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-rose-200 text-rose-700 text-xs">
                  <Trash2 className="w-3 h-3" aria-hidden="true" /> Excluir
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const STATUS_LABEL: Record<BetaFeedbackStatus, string> = {
  novo: "Novo",
  em_analise: "Em análise",
  resolvido: "Resolvido",
  descartado: "Descartado"
};

export function AdminFeedbackPanel() {
  const [items, setItems] = useState<BetaFeedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setItems(await dataService.adminListBetaFeedback());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível carregar o feedback.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function update(id: string, status: BetaFeedbackStatus, excluir = false) {
    try {
      await dataService.adminUpdateBetaFeedback(id, status, excluir);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível atualizar.");
    }
  }

  return (
    <section className="space-y-4" aria-labelledby="admin-feedback-titulo">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="admin-feedback-titulo" className="font-semibold text-stone-900 flex items-center gap-2">
          <MessageCircleHeart className="w-4 h-4" aria-hidden="true" /> Feedback do beta ({items.filter((f) => f.status === "novo").length} novos)
        </h2>
        <button type="button" onClick={() => void load()} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-stone-300 text-xs">
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" /> Atualizar
        </button>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {loading ? (
        <p className="text-sm text-stone-600">Carregando...</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-stone-600 rounded-2xl bg-white border border-stone-200 p-6 text-center">Nenhum feedback recebido ainda.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((f) => (
            <li key={f.id} className="rounded-2xl bg-white border border-stone-200 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600">
                <span className="font-semibold text-stone-800 capitalize">{f.tipo}{f.nota ? ` · nota ${f.nota}/5` : ""}</span>
                <span>{fmt(f.criado_em)} · {f.pagina || "/"}</span>
              </div>
              <p className="text-sm text-stone-900 whitespace-pre-wrap break-words">{f.mensagem}</p>
              {f.contato && <p className="text-xs text-stone-600">Contato: {f.contato}</p>}
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-xs text-stone-700">
                  Status{" "}
                  <select value={f.status} onChange={(e) => void update(f.id, e.target.value as BetaFeedbackStatus)} className="ml-1 rounded-lg border border-stone-300 px-2 py-1 text-xs">
                    {(Object.keys(STATUS_LABEL) as BetaFeedbackStatus[]).map((s) => (
                      <option key={s} value={s}>{STATUS_LABEL[s]}</option>
                    ))}
                  </select>
                </label>
                <button type="button" onClick={() => void update(f.id, f.status, true)} className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-rose-200 text-rose-700 text-xs">
                  <Trash2 className="w-3 h-3" aria-hidden="true" /> Excluir
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

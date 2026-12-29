import { Download, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { dataService } from "../../services";
import type { RsvpResponse } from "../../types/wedding";
import { useDashboard } from "./DashboardLayout";

export function DashboardRsvpPage() {
  const { wedding } = useDashboard();
  const [rsvps, setRsvps] = useState<RsvpResponse[]>([]);
  const [filter, setFilter] = useState<"todos" | "sim" | "nao">("todos");

  useEffect(() => {
    dataService.getRsvps(wedding.id).then(setRsvps);
  }, [wedding.id]);

  const confirmed = rsvps.filter((r) => r.vai_comparecer);
  const declined = rsvps.filter((r) => !r.vai_comparecer);
  const totalAdults = confirmed.reduce((acc, r) => acc + r.adultos, 0);
  const totalKids = confirmed.reduce((acc, r) => acc + r.criancas, 0);

  const visible = rsvps.filter((r) => {
    if (filter === "sim") return r.vai_comparecer;
    if (filter === "nao") return !r.vai_comparecer;
    return true;
  });

  async function handleDelete(id: string) {
    if (!window.confirm("Remover esta confirmação?")) return;
    await dataService.deleteRsvp(id);
    setRsvps((prev) => prev.filter((r) => r.id !== id));
  }

  function handleExportCsv() {
    const header = ["Nome", "Vai comparecer", "Adultos", "Crianças", "Contato", "Observações"];
    const rows = rsvps.map((r) => [
      r.nome,
      r.vai_comparecer ? "Sim" : "Não",
      String(r.adultos),
      String(r.criancas),
      r.contato,
      r.observacoes
    ]);
    const csv = [header, ...rows]
      .map((line) => line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `confirmacoes-${wedding.slug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif-display text-3xl font-semibold text-stone-900">
            Confirmações de Presença (RSVP)
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Acompanhe quem confirmou presença e exporte a lista quando precisar.
          </p>
        </div>
        {rsvps.length > 0 && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-stone-300 text-xs font-medium text-stone-800 hover:bg-stone-50 cursor-pointer self-start"
          >
            <Download className="w-3.5 h-3.5" /> Exportar CSV
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-stone-200 p-4">
          <p className="text-xs text-stone-500">Total de pessoas</p>
          <p className="font-serif-display text-2xl font-semibold text-emerald-700 mt-1">
            {totalAdults + totalKids}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-stone-200 p-4">
          <p className="text-xs text-stone-500">Adultos</p>
          <p className="font-serif-display text-2xl font-semibold text-stone-900 mt-1">
            {totalAdults}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-stone-200 p-4">
          <p className="text-xs text-stone-500">Crianças</p>
          <p className="font-serif-display text-2xl font-semibold text-stone-900 mt-1">
            {totalKids}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-stone-200 p-4">
          <p className="text-xs text-stone-500">Não poderão ir</p>
          <p className="font-serif-display text-2xl font-semibold text-stone-500 mt-1">
            {declined.length}
          </p>
        </div>
      </div>

      <div className="flex gap-2">
        {[
          { key: "todos", label: `Todos (${rsvps.length})` },
          { key: "sim", label: `Confirmados (${confirmed.length})` },
          { key: "nao", label: `Não vão (${declined.length})` }
        ].map((tab) => (
          <button
            type="button"
            key={tab.key}
            onClick={() => setFilter(tab.key as "todos" | "sim" | "nao")}
            className={`px-4 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
              filter === tab.key
                ? "bg-stone-900 text-white"
                : "bg-white border border-stone-200 text-stone-600"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="rounded-3xl bg-white border border-stone-200/80 overflow-hidden">
        {visible.length === 0 ? (
          <p className="p-8 text-center text-sm text-stone-500">Nenhuma confirmação encontrada.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 border-b border-stone-200 text-xs text-stone-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Convidado</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Adultos / Crianças</th>
                  <th className="px-4 py-3">Contato &amp; Observações</th>
                  <th className="px-4 py-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {visible.map((r) => (
                  <tr key={r.id} className="hover:bg-stone-50/50">
                    <td className="px-4 py-3 font-medium text-stone-900">{r.nome}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          r.vai_comparecer
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-stone-100 text-stone-600"
                        }`}
                      >
                        {r.vai_comparecer ? "Confirmado" : "Não vai"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-stone-700">
                      {r.vai_comparecer ? `${r.adultos} ad. / ${r.criancas} cr.` : "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-stone-600 max-w-xs">
                      {r.contato && <p className="font-medium text-stone-700">{r.contato}</p>}
                      {r.observacoes && <p className="mt-0.5">{r.observacoes}</p>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(r.id)}
                        className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        aria-label="Excluir resposta"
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
    </div>
  );
}

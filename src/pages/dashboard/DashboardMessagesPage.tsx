import { Check, EyeOff, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { dataService } from "../../services";
import type { GuestMessage, MessageStatus } from "../../types/wedding";
import { useDashboard } from "./DashboardLayout";

export function DashboardMessagesPage() {
  const { wedding } = useDashboard();
  const [messages, setMessages] = useState<GuestMessage[]>([]);
  const [filter, setFilter] = useState<"todos" | MessageStatus>("todos");
  const [replies, setReplies] = useState<Record<string, string>>({});

  useEffect(() => {
    dataService.getAllMessages(wedding.id).then((list) => {
      setMessages(list);
      const map: Record<string, string> = {};
      for (const m of list) {
        if (m.resposta) map[m.id] = m.resposta;
      }
      setReplies(map);
    });
  }, [wedding.id]);

  async function handleModerate(id: string, status: MessageStatus) {
    const updated = await dataService.moderateMessage(id, status, replies[id]);
    setMessages((prev) => prev.map((m) => (m.id === id ? updated : m)));
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Excluir este recado permanentemente?")) return;
    await dataService.deleteMessage(id);
    setMessages((prev) => prev.filter((m) => m.id !== id));
  }

  const visible = messages.filter((m) => (filter === "todos" ? true : m.status === filter));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif-display text-3xl font-semibold text-stone-900">
          Moderação do Mural de Recados
        </h1>
        <p className="text-sm text-stone-600 mt-1">
          Aprove, oculte ou responda as mensagens enviadas pelos convidados.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { key: "todos", label: `Todos (${messages.length})` },
          {
            key: "pendente",
            label: `Pendentes (${messages.filter((m) => m.status === "pendente").length})`
          },
          {
            key: "aprovado",
            label: `Aprovados (${messages.filter((m) => m.status === "aprovado").length})`
          },
          {
            key: "oculto",
            label: `Ocultos (${messages.filter((m) => m.status === "oculto").length})`
          }
        ].map((tab) => (
          <button
            type="button"
            key={tab.key}
            onClick={() => setFilter(tab.key as "todos" | MessageStatus)}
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

      {visible.length === 0 ? (
        <div className="rounded-3xl bg-white border border-stone-200 p-10 text-center text-sm text-stone-500">
          Nenhum recado nesta categoria.
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((msg) => (
            <div
              key={msg.id}
              className="rounded-2xl bg-white border border-stone-200 p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-stone-900">{msg.nome}</span>
                <span
                  className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                    msg.status === "aprovado"
                      ? "bg-emerald-50 text-emerald-700"
                      : msg.status === "pendente"
                      ? "bg-amber-50 text-amber-800"
                      : "bg-stone-100 text-stone-600"
                  }`}
                >
                  {msg.status === "aprovado"
                    ? "Publicado"
                    : msg.status === "pendente"
                    ? "Pendente"
                    : "Oculto"}
                </span>
              </div>

              <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-line">
                “{msg.mensagem}”
              </p>

              <div className="space-y-2">
                <input
                  type="text"
                  value={replies[msg.id] ?? ""}
                  onChange={(e) => setReplies((prev) => ({ ...prev, [msg.id]: e.target.value }))}
                  placeholder="Escreva uma resposta do casal (opcional)..."
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs"
                />
                <div className="flex flex-wrap items-center gap-2">
                    <button
                    type="button"
                    onClick={() => handleModerate(msg.id, "aprovado")}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {msg.status === "aprovado" ? "Salvar resposta" : "Aprovar e publicar"}
                  </button>
                  {msg.status !== "oculto" && (
                    <button
                      type="button"
                      onClick={() => handleModerate(msg.id, "oculto")}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-medium cursor-pointer"
                    >
                      <EyeOff className="w-3.5 h-3.5" /> Ocultar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(msg.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-stone-400 hover:text-red-600 hover:bg-red-50 text-xs cursor-pointer ml-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Excluir
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { EmptyState } from "../../components/EmptyState";
import { Plus, Trash2, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { dataService } from "../../services";
import type { Padrinho, PadrinhoRole, PadrinhoSide } from "../../types/wedding";
import { compressImageFile } from "../../utils/image";
import { useDashboard } from "./DashboardLayout";

export function DashboardPadrinhosPage() {
  const { wedding } = useDashboard();
  const [items, setItems] = useState<Padrinho[]>([]);
  const [nome, setNome] = useState("");
  const [papel, setPapel] = useState<PadrinhoRole>("padrinho");
  const [lado, setLado] = useState<PadrinhoSide>("ambos");
  const [fotoUrl, setFotoUrl] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    const list = await dataService.getPadrinhos(wedding.id);
    setItems(list);
  }

  useEffect(() => {
    load();
  }, [wedding.id]);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImageFile(file, 800, 0.8);
    setFotoUrl(dataUrl);
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return;
    setSaving(true);
    setError("");
    try {
      await dataService.savePadrinho(wedding.id, {
        nome: nome.trim(),
        papel,
        lado,
        foto_url: fotoUrl.trim(),
        mensagem: mensagem.trim(),
        ordem: items.length + 1
      });
      setNome("");
      setFotoUrl("");
      setMensagem("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível salvar. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Remover esta pessoa da página de padrinhos e homenagens?")) return;
    await dataService.deletePadrinho(id);
    await load();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif-display text-3xl font-semibold text-stone-900">
          Padrinhos &amp; Homenagens
        </h1>
        <p className="text-sm text-stone-600 mt-1">
          Cadastre padrinhos, madrinhas, daminhas, pajens e homenagens especiais para aparecerem no seu site.
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4"
      >
        <h2 className="font-semibold text-stone-900 text-base flex items-center gap-2">
          <Plus className="w-4 h-4 text-[#B08D57]" />
          Adicionar pessoa ou homenagem
        </h2>

        {error && (
          <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
            {error}
          </p>
        )}
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="DashboardPadrinhosPage-b1" className="block text-xs font-medium text-stone-700 mb-1">Nome *</label>
            <input id="DashboardPadrinhosPage-b1"
              type="text"
              required
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Mariana & Lucas"
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="DashboardPadrinhosPage-b2" className="block text-xs font-medium text-stone-700 mb-1">Papel</label>
            <select id="DashboardPadrinhosPage-b2"
              value={papel}
              onChange={(e) => setPapel(e.target.value as PadrinhoRole)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm bg-white"
            >
              <option value="padrinho">Padrinho</option>
              <option value="madrinha">Madrinha</option>
              <option value="daminha">Daminha</option>
              <option value="pajem">Pajem</option>
              <option value="homenagem">Homenagem Especial</option>
            </select>
          </div>
          <div>
            <label htmlFor="DashboardPadrinhosPage-b3" className="block text-xs font-medium text-stone-700 mb-1">Lado</label>
            <select id="DashboardPadrinhosPage-b3"
              value={lado}
              onChange={(e) => setLado(e.target.value as PadrinhoSide)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm bg-white"
            >
              <option value="ambos">Ambos</option>
              <option value="noiva">Lado de {wedding.nome_1}</option>
              <option value="noivo">Lado de {wedding.nome_2}</option>
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="DashboardPadrinhosPage-1" className="block text-xs font-medium text-stone-700 mb-1">
              URL da foto (opcional)
            </label>
            <input id="DashboardPadrinhosPage-1"
              type="url"
              value={fotoUrl.startsWith("data:") ? "" : fotoUrl}
              onChange={(e) => setFotoUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="DashboardPadrinhosPage-2" className="block text-xs font-medium text-stone-700 mb-1">
              Ou enviar foto do dispositivo
            </label>
            <input id="DashboardPadrinhosPage-2"
              type="file"
              accept="image/*"
              onChange={handleFile}
              className="w-full text-xs text-stone-600 file:mr-3 file:py-2 file:px-3 file:rounded-full file:border-0 file:bg-stone-100 file:text-stone-700"
            />
          </div>
        </div>

        <div>
          <label htmlFor="DashboardPadrinhosPage-3" className="block text-xs font-medium text-stone-700 mb-1">
            Mensagem / dedicatória
          </label>
          <textarea id="DashboardPadrinhosPage-3"
            rows={2}
            value={mensagem}
            onChange={(e) => setMensagem(e.target.value)}
            placeholder="Conte por que essa pessoa é tão especial para vocês..."
            className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-full bg-[#B08D57] text-white text-sm font-semibold hover:bg-[#997845] transition disabled:opacity-60"
        >
          {saving ? "Salvando..." : "Adicionar"}
        </button>
      </form>

      {items.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Nenhum padrinho ou homenagem cadastrado ainda"
          description="Apresente padrinhos, madrinhas, daminhas e homenagens no site do casal."
          actionLabel="Cadastrar o primeiro"
          onAction={() => document.querySelector<HTMLInputElement>('form input')?.focus()}
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-3xl bg-white border border-stone-200 overflow-hidden flex flex-col"
            >
              {item.foto_url && (
                <img loading="lazy" decoding="async" src={item.foto_url} alt={item.nome} className="h-40 w-full object-cover" />
              )}
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#B08D57]">
                    {item.papel}
                  </span>
                  <h3 className="font-semibold text-stone-900">{item.nome}</h3>
                  {item.mensagem && (
                    <p className="text-xs text-stone-600 mt-1 line-clamp-3">{item.mensagem}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline self-start"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remover
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

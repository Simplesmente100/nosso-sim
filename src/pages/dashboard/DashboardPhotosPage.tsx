import { EmptyState } from "../../components/EmptyState";
import { Camera, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { dataService } from "../../services";
import type { Photo } from "../../types/wedding";
import { compressImageFile } from "../../utils/image";
import { useDashboard } from "./DashboardLayout";

export function DashboardPhotosPage() {
  const { wedding } = useDashboard();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [url, setUrl] = useState("");
  const [legenda, setLegenda] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    dataService.getPhotos(wedding.id).then(setPhotos);
  }, [wedding.id]);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setLoading(true);
    try {
      const compressed = await compressImageFile(file, 1000, 0.78);
      const added = await dataService.addPhoto(wedding.id, {
        url: compressed,
        legenda: legenda || file.name.replace(/\.[^.]+$/, "")
      });
      setPhotos((prev) => [...prev, added]);
      setLegenda("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao enviar foto.");
    } finally {
      setLoading(false);
      e.target.value = "";
    }
  }

  async function handleAddByUrl(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    setError("");
    setLoading(true);
    try {
      const added = await dataService.addPhoto(wedding.id, { url: url.trim(), legenda });
      setPhotos((prev) => [...prev, added]);
      setUrl("");
      setLegenda("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao adicionar foto.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    await dataService.deletePhoto(id);
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif-display text-3xl font-semibold text-stone-900">
          Galeria de Fotos
        </h1>
        <p className="text-sm text-stone-600 mt-1">
          Envie fotos do seu computador/celular (comprimidas automaticamente) ou adicione por link.
        </p>
      </div>

      <div className="rounded-3xl bg-white border border-stone-200/80 p-6 space-y-4">
        <form onSubmit={handleAddByUrl} className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="DashboardPhotosPage-1" className="block text-xs font-medium text-stone-600 mb-1">
                Legenda (opcional)
              </label>
              <input id="DashboardPhotosPage-1"
                type="text"
                value={legenda}
                onChange={(e) => setLegenda(e.target.value)}
                placeholder="Ex.: Nosso ensaio na praia"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="DashboardPhotosPage-2" className="block text-xs font-medium text-stone-600 mb-1">
                Enviar foto do dispositivo
              </label>
              <input id="DashboardPhotosPage-2"
                type="file"
                accept="image/*"
                disabled={loading}
                onChange={handleFileUpload}
                className="w-full text-xs text-stone-600 file:mr-3 file:py-2 file:px-3 file:rounded-full file:border-0 file:bg-[#B08D57]/15 file:text-[#7A5D30] file:font-medium cursor-pointer"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-stone-200">
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Ou cole o link de uma imagem (https://...)"
              className="flex-1 rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={loading || !url.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-full bg-[#B08D57] text-white text-sm font-medium cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" /> Adicionar por link
            </button>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </form>
      </div>

      {photos.length === 0 ? (
        <EmptyState
          icon={Camera}
          title="Nenhuma foto adicionada ainda"
          description="Envie fotos do casal para montar a galeria do site. A primeira impressão dos convidados começa por elas."
          actionLabel="Adicionar fotos"
          onAction={() => document.querySelector<HTMLInputElement>('input[type="file"]')?.click()}
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="rounded-2xl bg-white border border-stone-200 overflow-hidden shadow-xs flex flex-col"
            >
              <div className="aspect-[4/3] bg-stone-100">
                <img loading="lazy" decoding="async"
                  src={photo.url}
                  alt={photo.legenda || "Foto"}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-3 flex items-center justify-between gap-2">
                <span className="text-xs text-stone-700 truncate">
                  {photo.legenda || "Sem legenda"}
                </span>
                <button
                  type="button"
                  onClick={() => handleDelete(photo.id)}
                  className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                  aria-label="Excluir foto"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

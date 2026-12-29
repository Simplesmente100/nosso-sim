import { Camera, X } from "lucide-react";
import { useEffect, useState } from "react";
import { dataService } from "../../services";
import type { Photo } from "../../types/wedding";
import { useCouple } from "./CoupleLayout";

export function CoupleGalleryPage() {
  const { wedding } = useCouple();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Photo | null>(null);

  useEffect(() => {
    dataService
      .getPhotos(wedding.id)
      .then(setPhotos)
      .finally(() => setLoading(false));
  }, [wedding.id]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 space-y-10">
      <div className="text-center space-y-2">
        <p
          className="text-xs uppercase tracking-[0.24em] font-semibold"
          style={{ color: wedding.cores.primaria }}
        >
          Álbum do Casal
        </p>
        <h1 className="wedding-heading text-4xl sm:text-5xl font-semibold">Galeria de Fotos</h1>
      </div>

      {loading ? (
        <p className="text-center text-sm opacity-60">Carregando fotos...</p>
      ) : photos.length === 0 ? (
        <div className="rounded-3xl bg-white/90 border border-stone-200 p-12 text-center space-y-3">
          <Camera className="w-8 h-8 mx-auto opacity-40" />
          <p className="text-sm opacity-75">As fotos do casal serão publicadas em breve.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {photos.map((photo) => (
            <button
              type="button"
              key={photo.id}
              onClick={() => setSelected(photo)}
              className="group text-left rounded-3xl overflow-hidden bg-white border border-stone-200/80 shadow-xs hover:shadow-md transition cursor-pointer"
            >
              <div className="aspect-[4/3] overflow-hidden bg-stone-100">
                <img
                  src={photo.url}
                  alt={photo.legenda || "Foto do casal"}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
              </div>
              {photo.legenda && (
                <p className="p-4 text-sm opacity-85">{photo.legenda}</p>
              )}
            </button>
          ))}
        </div>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="max-w-4xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-black flex items-center justify-center max-h-[75vh]">
              <img
                src={selected.url}
                alt={selected.legenda || "Foto ampliada"}
                className="max-h-[75vh] w-auto object-contain"
              />
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="absolute top-3 right-3 p-2 rounded-full bg-black/60 text-white hover:bg-black cursor-pointer"
                aria-label="Fechar foto"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {selected.legenda && (
              <p className="px-6 py-4 text-sm text-stone-700 text-center">{selected.legenda}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

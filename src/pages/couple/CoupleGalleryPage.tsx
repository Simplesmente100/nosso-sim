import { Camera, ChevronLeft, ChevronRight, Film, Pause, Play, X } from "lucide-react";
import { useEffect, useState } from "react";
import { parseVideoEmbed } from "../../utils/media";
import { useCouple } from "./CoupleLayout";

export function CoupleGalleryPage() {
  const { wedding, bundle } = useCouple();
  const photos = bundle.fotos;
  const videos = wedding.videos ?? [];

  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [autoPlay, setAutoPlay] = useState(false);

  useEffect(() => {
    if (selectedIdx === null || !autoPlay || photos.length <= 1) return;
    const t = window.setInterval(() => {
      setSelectedIdx((i) => (i === null ? null : (i + 1) % photos.length));
    }, 4000);
    return () => window.clearInterval(t);
  }, [selectedIdx, autoPlay, photos.length]);

  const selected = selectedIdx !== null ? photos[selectedIdx] : null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 space-y-14">
      <div className="text-center space-y-2">
        <p
          className="text-xs uppercase tracking-[0.24em] font-semibold"
          style={{ color: wedding.cores.primaria }}
        >
          Álbum do Casal
        </p>
        <h1 className="wedding-heading text-4xl sm:text-5xl font-semibold">Fotos &amp; Vídeos</h1>
        {photos.length > 1 && (
          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                setSelectedIdx(0);
                setAutoPlay(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-white text-xs font-medium hover:opacity-95 transition"
              style={{ backgroundColor: wedding.cores.primaria }}
            >
              <Play className="w-3.5 h-3.5" />
              Iniciar slideshow ({photos.length} fotos)
            </button>
          </div>
        )}
      </div>

      {photos.length === 0 ? (
        <div className="rounded-3xl bg-white/90 text-stone-700 border border-stone-200 p-12 text-center space-y-2">
          <Camera className="w-8 h-8 mx-auto opacity-40" />
          <p className="text-sm opacity-70">O casal ainda não publicou fotos na galeria.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {photos.map((photo, idx) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => {
                setSelectedIdx(idx);
                setAutoPlay(false);
              }}
              className="group text-left rounded-3xl overflow-hidden bg-white text-stone-900 border border-stone-200/80 shadow-xs hover:shadow-md transition"
            >
              <div className="aspect-[4/3] overflow-hidden bg-stone-100">
                <img loading="lazy" decoding="async"
                  src={photo.url}
                  alt={photo.legenda || "Foto do casal"}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
              </div>
              {photo.legenda && (
                <p className="px-4 py-3 text-xs text-stone-600">{photo.legenda}</p>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Vídeos do Casal */}
      {videos.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-center justify-center gap-2">
            <Film className="w-5 h-5" style={{ color: wedding.cores.primaria }} />
            <h2 className="wedding-heading text-3xl font-semibold">Vídeos</h2>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            {videos.map((vid) => {
              const parsed = parseVideoEmbed(vid.url);
              return (
                <article
                  key={vid.id}
                  className="rounded-3xl bg-white/95 text-stone-900 border border-stone-200/80 overflow-hidden shadow-xs"
                >
                  <div className="aspect-video bg-black">
                    {parsed?.kind === "direct-video" ? (
                      <video src={parsed.embedUrl} controls className="w-full h-full object-cover" />
                    ) : parsed && (parsed.kind === "youtube" || parsed.kind === "vimeo") ? (
                      <iframe
                        src={parsed.embedUrl}
                        title={vid.titulo}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white text-xs p-4">
                        <a href={vid.url} target="_blank" rel="noopener noreferrer" className="underline">
                          Abrir vídeo externo
                        </a>
                      </div>
                    )}
                  </div>
                  <div className="p-5 space-y-1">
                    <h3 className="font-semibold text-base">{vid.titulo}</h3>
                    {vid.descricao && <p className="text-xs text-stone-600">{vid.descricao}</p>}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Lightbox & Slideshow */}
      {selected && selectedIdx !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            setSelectedIdx(null);
            setAutoPlay(false);
          }}
        >
          <div
            className="max-w-4xl w-full space-y-3 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between text-white text-xs">
              <span>
                {selectedIdx + 1} / {photos.length}
              </span>
              <div className="flex items-center gap-2">
                {photos.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setAutoPlay((v) => !v)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25"
                  >
                    {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {autoPlay ? "Pausar" : "Slideshow"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedIdx(null);
                    setAutoPlay(false);
                  }}
                  className="p-2 rounded-full bg-white/15 hover:bg-white/25"
                  aria-label="Fechar foto"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="relative flex items-center justify-center">
              {photos.length > 1 && (
                <button
                  type="button"
                  onClick={() => setSelectedIdx((selectedIdx - 1 + photos.length) % photos.length)}
                  className="absolute left-2 p-2 rounded-full bg-black/50 text-white hover:bg-black/75"
                  aria-label="Foto anterior"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}
              <img loading="lazy" decoding="async"
                src={selected.url}
                alt={selected.legenda || "Foto ampliada"}
                className="max-h-[76vh] mx-auto rounded-2xl object-contain"
              />
              {photos.length > 1 && (
                <button
                  type="button"
                  onClick={() => setSelectedIdx((selectedIdx + 1) % photos.length)}
                  className="absolute right-2 p-2 rounded-full bg-black/50 text-white hover:bg-black/75"
                  aria-label="Próxima foto"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>

            {selected.legenda && <p className="text-sm text-white/90">{selected.legenda}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

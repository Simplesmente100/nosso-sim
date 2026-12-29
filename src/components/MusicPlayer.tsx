import { Music, Pause, Play, Volume2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { parseMusicEmbed } from "../utils/media";

interface MusicPlayerProps {
  url: string;
  title?: string;
  primaryColor: string;
}

export function MusicPlayer({ url, title, primaryColor }: MusicPlayerProps) {
  const parsed = parseMusicEmbed(url);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setPlaying(false);
    setExpanded(false);
  }, [url]);

  if (!parsed) return null;

  if (parsed.kind === "direct-audio") {
    const toggle = async () => {
      const el = audioRef.current;
      if (!el) return;
      if (playing) {
        el.pause();
        setPlaying(false);
      } else {
        try {
          await el.play();
          setPlaying(true);
        } catch {
          setPlaying(false);
        }
      }
    };

    return (
      <div className="fixed bottom-4 right-4 z-40">
        <audio ref={audioRef} src={parsed.embedUrl} loop preload="none" />
        <button
          type="button"
          onClick={toggle}
          className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full shadow-lg bg-white/95 backdrop-blur border border-stone-200 text-stone-800 text-xs font-medium hover:shadow-xl transition"
          aria-label={playing ? "Pausar música de fundo" : "Tocar música de fundo"}
        >
          <span
            className="w-7 h-7 rounded-full flex items-center justify-center text-white"
            style={{ backgroundColor: primaryColor }}
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
          </span>
          <span className="max-w-[160px] truncate">{title || "Música do casal"}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2">
      {expanded && (
        <div className="w-80 max-w-[90vw] rounded-2xl overflow-hidden shadow-xl bg-white border border-stone-200">
          <div className="px-3 py-2 flex items-center justify-between border-b border-stone-100 text-xs text-stone-600">
            <span className="inline-flex items-center gap-1.5 font-medium truncate">
              <Volume2 className="w-3.5 h-3.5" style={{ color: primaryColor }} />
              {title || "Trilha sonora do casal"}
            </span>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="p-1 rounded hover:bg-stone-100"
              aria-label="Fechar player"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {parsed.kind === "spotify" ? (
            <iframe
              src={parsed.embedUrl}
              width="100%"
              height="152"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              title="Trilha sonora do casal"
              className="border-0 block"
            />
          ) : parsed.kind === "youtube" ? (
            <iframe
              src={parsed.embedUrl}
              width="100%"
              height="180"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              loading="lazy"
              title="Trilha sonora do casal"
              className="border-0 block"
            />
          ) : (
            <div className="p-4 text-xs text-stone-600">
              <a
                href={parsed.originalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-medium"
                style={{ color: primaryColor }}
              >
                Abrir trilha sonora em nova aba
              </a>
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full shadow-lg bg-white/95 backdrop-blur border border-stone-200 text-stone-800 text-xs font-medium hover:shadow-xl transition"
      >
        <span
          className="w-7 h-7 rounded-full flex items-center justify-center text-white"
          style={{ backgroundColor: primaryColor }}
        >
          <Music className="w-3.5 h-3.5" />
        </span>
        <span className="max-w-[160px] truncate">{title || "Ouvir música"}</span>
      </button>
    </div>
  );
}

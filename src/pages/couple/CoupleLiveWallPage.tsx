import {
  ArrowLeft,
  Camera,
  Maximize2,
  MessageCircleHeart,
  Minimize2,
  Pause,
  Play,
  RefreshCw,
  Scissors,
} from "lucide-react";
import QRCode from "qrcode";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MonogramBadge } from "../../components/MonogramBadge";
import { tCouple } from "../../utils/coupleI18n";
import { formatCurrency, getPublicCoupleUrl } from "../../utils/format";
import { useCouple } from "./CoupleLayout";
import { dataService } from "../../services";
import { startVisiblePolling } from "../../utils/polling";
import type { LiveWallUpdates } from "../../types/wedding";

type WallSlide =
  | { kind: "photo"; id: string; url: string; caption: string; author: string }
  | { kind: "message"; id: string; author: string; text: string }
  | { kind: "gravata"; id: string; author: string; valor: number; text: string };

export function CoupleLiveWallPage() {
  const { wedding, bundle, sitePassword, reloadWedding, lang } = useCouple();
  const primary = wedding.cores.primaria || "#B08D57";

  const [paused, setPaused] = useState(false);
  const [intervalSec, setIntervalSec] = useState(7);
  const [index, setIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [albumQr, setAlbumQr] = useState("");
  const [gravataQr, setGravataQr] = useState("");

  // Conteúdo do telão: começa com o pacote carregado e depois recebe só o que mudou.
  const [wall, setWall] = useState<LiveWallUpdates | null>(null);
  const sinceRef = useRef<string | null>(null);
  const wallRef = useRef<LiveWallUpdates | null>(null);
  wallRef.current = wall;

  const refreshWall = useCallback(async () => {
    const previous = wallRef.current;
    const since = previous ? sinceRef.current : null;
    const updates = await dataService.getLiveWallUpdates(wedding.slug, sitePassword, since);
    if (!updates) throw new Error("Telão não encontrado ou acesso negado.");
    sinceRef.current = updates.servidor_em;
    if (!previous || updates.completo) {
      setWall(updates);
      return;
    }
    const merge = <T extends { id: string }>(prev: T[], changed: T[], ids: string[]): T[] => {
      const visible = new Set(ids);
      const byId = new Map<string, T>();
      for (const item of prev) if (visible.has(item.id)) byId.set(item.id, item);
      for (const item of changed) if (visible.has(item.id)) byId.set(item.id, item);
      // Mantém a ordem da lista de ids devolvida pelo servidor.
      return ids.map((id) => byId.get(id)).filter((x): x is T => Boolean(x));
    };
    setWall({
      ...updates,
      fotos: merge(previous.fotos, updates.fotos, updates.fotos_ids),
      fotos_convidados: merge(previous.fotos_convidados, updates.fotos_convidados, updates.fotos_convidados_ids),
      recados: merge(previous.recados, updates.recados, updates.recados_ids),
      gravata_contribuicoes: merge(previous.gravata_contribuicoes, updates.gravata_contribuicoes, updates.gravata_ids)
    });
  }, [wedding.slug, sitePassword]);

  const content = useMemo(() => {
    if (wall) return wall;
    return {
      fotos_convidados: bundle.fotos_convidados ?? [],
      fotos: bundle.fotos ?? [],
      recados: bundle.recados ?? [],
      gravata_contribuicoes: bundle.gravata_contribuicoes ?? []
    };
  }, [wall, bundle]);

  const slides = useMemo<WallSlide[]>(() => {
    const list: WallSlide[] = [];
    for (const gp of content.fotos_convidados ?? []) {
      list.push({
        kind: "photo",
        id: `gp-${gp.id}`,
        url: gp.url,
        caption: gp.legenda,
        author: `Foto de ${gp.nome_convidado}`,
      });
    }
    for (const p of content.fotos ?? []) {
      list.push({
        kind: "photo",
        id: `p-${p.id}`,
        url: p.url,
        caption: p.legenda,
        author: `${wedding.nome_1} & ${wedding.nome_2}`,
      });
    }
    for (const m of content.recados ?? []) {
      list.push({
        kind: "message",
        id: `m-${m.id}`,
        author: m.nome,
        text: m.mensagem,
      });
    }
    for (const g of (content.gravata_contribuicoes ?? []).slice(0, 8)) {
      list.push({
        kind: "gravata",
        id: `g-${g.id}`,
        author: g.nome_convidado,
        valor: g.valor,
        text: g.mensagem,
      });
    }
    return list;
  }, [content, wedding.nome_1, wedding.nome_2]);

  useEffect(() => {
    const base = getPublicCoupleUrl(wedding.slug);
    void QRCode.toDataURL(`${base}/album`, { width: 180, margin: 1 }).then(setAlbumQr).catch(() => {});
    void QRCode.toDataURL(`${base}/gravata`, { width: 180, margin: 1 }).then(setGravataQr).catch(() => {});
  }, [wedding.slug]);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % slides.length);
    }, intervalSec * 1000);
    return () => window.clearInterval(timer);
  }, [paused, slides.length, intervalSec]);

  useEffect(() => {
    // A cada 30 s, só com a aba visível, busca apenas o que mudou (com espera progressiva em falhas).
    return startVisiblePolling({ intervalMs: 30_000, task: refreshWall, immediate: true });
  }, [refreshWall]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  async function toggleFullscreen() {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen?.();
    } else {
      await document.exitFullscreen?.();
    }
  }

  const current = slides.length > 0 ? slides[index % slides.length] : null;

  return (
    <div className="min-h-[82vh] bg-stone-950 text-white px-4 sm:px-8 py-6 flex flex-col">
      {/* Barra superior */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <MonogramBadge
            nome1={wedding.nome_1}
            nome2={wedding.nome_2}
            customInitials={wedding.monograma_iniciais}
            style={wedding.monograma_estilo ?? "classico"}
            primaryColor={primary}
            size={48}
          />
          <div>
            <p className="text-[11px] uppercase tracking-[0.25em] text-stone-400">
              {tCouple(lang, "telao_title")}
            </p>
            <h1 className="text-xl sm:text-2xl font-semibold" style={{ fontFamily: wedding.fontes.titulo }}>
              {wedding.nome_1} &amp; {wedding.nome_2}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="px-3 py-2 rounded-full bg-stone-800 hover:bg-stone-700 flex items-center gap-1.5 cursor-pointer"
          >
            {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            {paused ? tCouple(lang, "telao_play") : tCouple(lang, "telao_pause")}
          </button>
          <select
            value={intervalSec}
            onChange={(e) => setIntervalSec(Number(e.target.value))}
            className="px-3 py-2 rounded-full bg-stone-800 text-white border border-stone-700"
            aria-label="Intervalo"
          >
            <option value={5}>5s</option>
            <option value={7}>7s</option>
            <option value={12}>12s</option>
          </select>
          <button
            type="button"
            onClick={() => {
              sinceRef.current = null;
              wallRef.current = null;
              void refreshWall().catch(() => undefined);
              void reloadWedding();
            }}
            className="px-3 py-2 rounded-full bg-stone-800 hover:bg-stone-700 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {tCouple(lang, "telao_refresh")}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="px-3 py-2 rounded-full text-white flex items-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: primary }}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            {isFullscreen ? tCouple(lang, "telao_exit_fullscreen") : tCouple(lang, "telao_fullscreen")}
          </button>
          <Link
            to={`/casal/${wedding.slug}`}
            className="px-3 py-2 rounded-full bg-stone-800 hover:bg-stone-700 flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {tCouple(lang, "telao_back")}
          </Link>
        </div>
      </div>

      {/* Área principal */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-6 items-stretch">
        <div className="lg:col-span-3 rounded-3xl bg-stone-900 border border-stone-800 overflow-hidden flex items-center justify-center p-4 sm:p-8 min-h-[420px]">
          {!current ? (
            <p className="text-stone-400 text-center">{tCouple(lang, "telao_waiting")}</p>
          ) : current.kind === "photo" ? (
            <div className="w-full h-full flex flex-col items-center justify-center">
              <img loading="lazy" decoding="async"
                src={current.url}
                alt={current.caption || current.author}
                className="max-h-[60vh] w-auto rounded-2xl object-contain shadow-2xl"
              />
              <div className="mt-4 text-center">
                <p className="text-sm font-semibold" style={{ color: primary }}>
                  {current.author}
                </p>
                {current.caption && <p className="text-base text-stone-200 mt-1">{current.caption}</p>}
              </div>
            </div>
          ) : current.kind === "message" ? (
            <div className="max-w-2xl text-center space-y-5">
              <MessageCircleHeart className="w-12 h-12 mx-auto" style={{ color: primary }} />
              <blockquote
                className="text-2xl sm:text-4xl font-medium leading-snug text-stone-100"
                style={{ fontFamily: wedding.fontes.titulo }}
              >
                "{current.text}"
              </blockquote>
              <p className="text-lg font-semibold" style={{ color: primary }}>
                — {current.author}
              </p>
            </div>
          ) : (
            <div className="max-w-2xl text-center space-y-5">
              <Scissors className="w-12 h-12 mx-auto" style={{ color: primary }} />
              <p className="text-xs uppercase tracking-[0.25em] text-stone-400">Gravata Digital</p>
              <p className="text-3xl sm:text-5xl font-bold" style={{ color: primary }}>
                {formatCurrency(current.valor)}
              </p>
              <p className="text-xl sm:text-2xl font-semibold text-white">
                Obrigado, {current.author}! 🎉
              </p>
              {current.text && <p className="text-lg text-stone-300 italic">"{current.text}"</p>}
            </div>
          )}
        </div>

        {/* Barra lateral QR Codes */}
        <div className="flex flex-col gap-4 justify-center">
          {wedding.album_colaborativo_ativo !== false && albumQr && (
            <div className="rounded-3xl bg-stone-900 border border-stone-800 p-5 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider mb-3 flex items-center justify-center gap-1.5" style={{ color: primary }}>
                <Camera className="w-4 h-4" />
                {tCouple(lang, "telao_scan_album")}
              </p>
              <img loading="lazy" decoding="async" src={albumQr} alt="QR Code Álbum" className="w-36 h-36 mx-auto rounded-xl bg-white p-1.5" />
            </div>
          )}

          {wedding.gravata_ativa !== false && gravataQr && (
            <div className="rounded-3xl bg-stone-900 border border-stone-800 p-5 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider mb-3 flex items-center justify-center gap-1.5" style={{ color: primary }}>
                <Scissors className="w-4 h-4" />
                {tCouple(lang, "telao_scan_gravata")}
              </p>
              <img loading="lazy" decoding="async" src={gravataQr} alt="QR Code Gravata" className="w-36 h-36 mx-auto rounded-xl bg-white p-1.5" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

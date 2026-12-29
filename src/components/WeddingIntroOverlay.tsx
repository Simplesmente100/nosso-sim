import { MailOpen, Sparkles } from "lucide-react";
import { useState } from "react";
import type { SiteLanguage, Wedding } from "../types/wedding";
import { tCouple } from "../utils/coupleI18n";
import { formatWeddingDate } from "../utils/format";
import { MonogramBadge } from "./MonogramBadge";

interface WeddingIntroOverlayProps {
  wedding: Wedding;
  lang: SiteLanguage;
  onFinish: () => void;
}

export function WeddingIntroOverlay({ wedding, lang, onFinish }: WeddingIntroOverlayProps) {
  const [closing, setClosing] = useState(false);
  const primary = wedding.cores.primaria || "#B08D57";
  const style = wedding.intro_estilo ?? "envelope";

  function handleEnter() {
    setClosing(true);
    setTimeout(() => onFinish(), 550);
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center px-4 transition-all duration-500 ${
        closing
          ? style === "cortina"
            ? "-translate-y-full opacity-0"
            : style === "envelope"
              ? "scale-110 opacity-0"
              : "opacity-0"
          : "opacity-100"
      }`}
      style={{ backgroundColor: wedding.cores.fundo || "#FAF8F5", color: wedding.cores.texto }}
    >
      <div className="max-w-md w-full text-center p-8 sm:p-10 rounded-3xl bg-white/90 border border-stone-200/80 shadow-2xl backdrop-blur">
        <div className="flex justify-center mb-4">
          {wedding.monograma_ativo !== false ? (
            <MonogramBadge
              nome1={wedding.nome_1}
              nome2={wedding.nome_2}
              customInitials={wedding.monograma_iniciais}
              style={wedding.monograma_estilo ?? "classico"}
              primaryColor={primary}
              size={112}
            />
          ) : (
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center text-white"
              style={{ backgroundColor: primary }}
            >
              {style === "envelope" ? <MailOpen className="w-7 h-7" /> : <Sparkles className="w-7 h-7" />}
            </div>
          )}
        </div>

        <p className="text-xs uppercase tracking-[0.25em] text-stone-500 mb-2">
          {tCouple(lang, "intro_invite_label")}
        </p>
        <h1
          className="text-3xl sm:text-4xl font-semibold mb-2"
          style={{ fontFamily: wedding.fontes.titulo }}
        >
          {wedding.nome_1} &amp; {wedding.nome_2}
        </h1>
        <p className="text-sm text-stone-500 mb-8">{formatWeddingDate(wedding.data)}</p>

        <button
          type="button"
          onClick={handleEnter}
          className="w-full py-3.5 px-6 rounded-full text-white font-medium shadow-md hover:opacity-90 transition cursor-pointer"
          style={{ backgroundColor: primary }}
        >
          {tCouple(lang, "intro_open")}
        </button>

        <button
          type="button"
          onClick={onFinish}
          className="mt-3 text-xs text-stone-400 hover:text-stone-600 transition cursor-pointer"
        >
          {tCouple(lang, "intro_skip")}
        </button>
      </div>
    </div>
  );
}

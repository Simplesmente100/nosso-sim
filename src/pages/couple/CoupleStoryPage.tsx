import { Heart } from "lucide-react";
import { Link } from "react-router-dom";
import { useCouple } from "./CoupleLayout";

export function CoupleStoryPage() {
  const { wedding } = useCouple();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-8">
      <div className="text-center space-y-3">
        <p
          className="text-xs uppercase tracking-[0.24em] font-semibold"
          style={{ color: wedding.cores.primaria }}
        >
          Nossa História
        </p>
        <h1 className="wedding-heading text-4xl sm:text-5xl font-semibold">
          {wedding.historia_titulo}
        </h1>
      </div>

      {wedding.capa_url && (
        <div className="rounded-3xl overflow-hidden shadow-md border border-stone-200/80 aspect-[16/9]">
          <img loading="lazy" decoding="async"
            src={wedding.capa_url}
            alt={`${wedding.nome_1} e ${wedding.nome_2}`}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      <article className="rounded-3xl bg-white/90 border border-stone-200/80 p-8 sm:p-10 space-y-4 leading-relaxed text-base sm:text-lg opacity-90 whitespace-pre-line shadow-xs">
        {wedding.historia_texto}
      </article>

      <div className="text-center pt-2 flex flex-wrap justify-center gap-3">
        <Link
          to={`/casal/${wedding.slug}/fotos`}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-white text-sm font-medium shadow-sm"
          style={{ backgroundColor: wedding.cores.primaria }}
        >
          <Heart className="w-4 h-4" /> Ver nossas fotos
        </Link>
        <Link
          to={`/casal/${wedding.slug}/recados`}
          className="px-6 py-3 rounded-full bg-white border border-stone-300 text-stone-800 text-sm font-medium"
        >
          Deixar um recado
        </Link>
      </div>
    </div>
  );
}

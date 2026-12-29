import { FileText } from "lucide-react";
import { useParams } from "react-router-dom";
import { useCouple } from "./CoupleLayout";

export function CoupleExtraPage() {
  const { pageSlug } = useParams<{ pageSlug: string }>();
  const { wedding, bundle } = useCouple();
  const page = bundle.paginas_extras.find((p) => p.slug === pageSlug && p.visivel);

  if (!page) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-3">
        <FileText className="w-8 h-8 mx-auto opacity-40" />
        <h1 className="wedding-heading text-3xl font-semibold">Página não encontrada</h1>
        <p className="text-sm opacity-70">Esta página não está disponível no momento.</p>
      </div>
    );
  }

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-8">
      <div className="text-center space-y-2">
        <p
          className="text-xs uppercase tracking-[0.24em] font-semibold"
          style={{ color: wedding.cores.primaria }}
        >
          Informações Especiais
        </p>
        <h1 className="wedding-heading text-4xl sm:text-5xl font-semibold">{page.titulo}</h1>
      </div>

      {page.imagem_url && (
        <div className="rounded-3xl overflow-hidden border border-stone-200 shadow-xs">
          <img loading="lazy" decoding="async" src={page.imagem_url} alt={page.titulo} className="w-full max-h-[420px] object-cover" />
        </div>
      )}

      <div className="rounded-3xl bg-white/95 text-stone-800 border border-stone-200/80 p-6 sm:p-10 shadow-xs">
        <p className="text-base leading-relaxed whitespace-pre-line">{page.conteudo}</p>
      </div>
    </article>
  );
}

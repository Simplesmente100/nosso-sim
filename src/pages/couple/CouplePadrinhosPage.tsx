import { Heart, Sparkles, Users } from "lucide-react";
import type { Padrinho, PadrinhoRole } from "../../types/wedding";
import { useCouple } from "./CoupleLayout";

const ROLE_LABELS: Record<PadrinhoRole, string> = {
  padrinho: "Padrinho",
  madrinha: "Madrinha",
  daminha: "Daminha",
  pajem: "Pajem",
  homenagem: "Homenagem Especial"
};

export function CouplePadrinhosPage() {
  const { wedding, bundle } = useCouple();
  const list = bundle.padrinhos;

  const padrinhos = list.filter((p) => p.papel === "padrinho" || p.papel === "madrinha");
  const cortejo = list.filter((p) => p.papel === "daminha" || p.papel === "pajem");
  const homenagens = list.filter((p) => p.papel === "homenagem");

  const renderCard = (item: Padrinho) => (
    <article
      key={item.id}
      className="rounded-3xl bg-white/95 text-stone-900 border border-stone-200/80 overflow-hidden shadow-xs flex flex-col"
    >
      {item.foto_url ? (
        <div className="h-56 overflow-hidden bg-stone-100">
          <img loading="lazy" decoding="async" src={item.foto_url} alt={item.nome} className="w-full h-full object-cover" />
        </div>
      ) : (
        <div
          className="h-32 flex items-center justify-center"
          style={{ backgroundColor: `${wedding.cores.primaria}18` }}
        >
          <Heart className="w-8 h-8" style={{ color: wedding.cores.primaria }} />
        </div>
      )}
      <div className="p-5 space-y-2 flex-1">
        <span
          className="inline-block text-[11px] uppercase tracking-wider font-semibold"
          style={{ color: wedding.cores.primaria }}
        >
          {ROLE_LABELS[item.papel]}
        </span>
        <h3 className="wedding-heading text-2xl font-semibold">{item.nome}</h3>
        {item.mensagem && (
          <p className="text-sm text-stone-600 leading-relaxed whitespace-pre-line">{item.mensagem}</p>
        )}
      </div>
    </article>
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 space-y-12">
      <div className="text-center space-y-2 max-w-2xl mx-auto">
        <p
          className="text-xs uppercase tracking-[0.24em] font-semibold"
          style={{ color: wedding.cores.primaria }}
        >
          Pessoas Especiais
        </p>
        <h1 className="wedding-heading text-4xl sm:text-5xl font-semibold">
          Padrinhos &amp; Homenagens
        </h1>
        <p className="text-sm opacity-75">
          Nosso carinho a quem caminha ao nosso lado e torna este dia ainda mais inesquecível.
        </p>
      </div>

      {list.length === 0 ? (
        <div className="rounded-3xl bg-white/95 text-stone-700 border border-stone-200 p-12 text-center space-y-2">
          <Users className="w-8 h-8 mx-auto opacity-40" />
          <p className="text-sm opacity-70">Os noivos ainda estão preparando esta seção.</p>
        </div>
      ) : (
        <>
          {padrinhos.length > 0 && (
            <section className="space-y-5">
              <h2 className="wedding-heading text-3xl font-semibold text-center">
                Padrinhos &amp; Madrinhas
              </h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {padrinhos.map(renderCard)}
              </div>
            </section>
          )}

          {cortejo.length > 0 && (
            <section className="space-y-5">
              <h2 className="wedding-heading text-3xl font-semibold text-center">
                Daminhas &amp; Pajens
              </h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {cortejo.map(renderCard)}
              </div>
            </section>
          )}

          {homenagens.length > 0 && (
            <section className="space-y-5">
              <div className="flex items-center justify-center gap-2">
                <Sparkles className="w-5 h-5" style={{ color: wedding.cores.primaria }} />
                <h2 className="wedding-heading text-3xl font-semibold">Homenagens Especiais</h2>
              </div>
              <div className="grid sm:grid-cols-2 gap-6">{homenagens.map(renderCard)}</div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

import { CheckCircle2, ExternalLink, Gift, QrCode, ShoppingBag } from "lucide-react";
import { useMemo, useState } from "react";
import { PixModal } from "../../components/PixModal";
import type { GiftItem } from "../../types/wedding";
import { formatCurrency } from "../../utils/format";
import { useCouple } from "./CoupleLayout";

export function CoupleGiftsPage() {
  const { wedding, bundle, sitePassword, reloadWedding } = useCouple();
  const gifts = bundle.presentes;
  const externalStores = bundle.lojas_externas;
  const [activeList, setActiveList] = useState<string>("Todas");
  const [selectedGift, setSelectedGift] = useState<GiftItem | null>(null);

  const lists = useMemo(() => {
    const names = Array.from(new Set(gifts.map((g) => g.lista)));
    return ["Todas", ...names];
  }, [gifts]);

  const visibleGifts = useMemo(() => {
    if (activeList === "Todas") return gifts;
    return gifts.filter((g) => g.lista === activeList);
  }, [gifts, activeList]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-12">
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <p
          className="text-xs uppercase tracking-[0.24em] font-semibold"
          style={{ color: wedding.cores.primaria }}
        >
          Lista de Presentes
        </p>
        <h1 className="wedding-heading text-4xl sm:text-5xl font-semibold">Presenteie os Noivos</h1>
        <p className="text-sm opacity-80 leading-relaxed">
          Escolha um presente ou cota abaixo para presentear via{" "}
          <strong>PIX direto para o casal, sem nenhuma taxa</strong>.
        </p>
      </div>

      {/* Lojas externas */}
      {externalStores.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-center gap-2">
            <ShoppingBag className="w-5 h-5" style={{ color: wedding.cores.primaria }} />
            <h2 className="wedding-heading text-2xl sm:text-3xl font-semibold">
              Listas em Lojas Externas
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {externalStores.map((store) => (
              <a
                key={store.id}
                href={store.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-3xl bg-white/95 text-stone-900 border border-stone-200/80 p-5 hover:shadow-md transition flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <h3 className="font-semibold text-base">{store.nome_loja}</h3>
                  {store.descricao && (
                    <p className="text-xs text-stone-600 leading-relaxed">{store.descricao}</p>
                  )}
                </div>
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-semibold"
                  style={{ color: wedding.cores.primaria }}
                >
                  Acessar lista na loja
                  <ExternalLink className="w-3.5 h-3.5" />
                </span>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Filtro de listas */}
      {lists.length > 2 && (
        <div className="flex flex-wrap justify-center gap-2">
          {lists.map((name) => {
            const active = activeList === name;
            return (
              <button
                key={name}
                type="button"
                onClick={() => setActiveList(name)}
                className={`px-4 py-2 rounded-full text-xs font-medium transition border ${
                  active
                    ? "text-white border-transparent"
                    : "bg-white text-stone-700 border-stone-200 hover:border-stone-300"
                }`}
                style={active ? { backgroundColor: wedding.cores.primaria } : undefined}
              >
                {name}
              </button>
            );
          })}
        </div>
      )}

      {visibleGifts.length === 0 ? (
        <div className="rounded-3xl bg-white/95 text-stone-700 border border-stone-200 p-12 text-center space-y-2">
          <Gift className="w-8 h-8 mx-auto opacity-40" />
          <p className="text-sm opacity-70">O casal ainda está montando a lista de presentes em PIX.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleGifts.map((gift) => {
            const remaining = Math.max(0, gift.cotas_total - gift.cotas_vendidas);
            const soldOut = remaining === 0;
            const progress = Math.min(100, Math.round((gift.cotas_vendidas / Math.max(1, gift.cotas_total)) * 100));

            return (
              <article
                key={gift.id}
                className="rounded-3xl bg-white/95 text-stone-900 border border-stone-200/80 overflow-hidden shadow-xs flex flex-col"
              >
                <div className="h-48 bg-stone-100 overflow-hidden relative">
                  {gift.imagem ? (
                    <img loading="lazy" decoding="async" src={gift.imagem} alt={gift.nome} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-stone-300">
                      <Gift className="w-10 h-10" />
                    </div>
                  )}
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur text-[11px] font-medium text-stone-700">
                    {gift.lista}
                  </span>
                  {gift.tipo_presente === "doacao" && (
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-semibold">
                      Doação solidária
                    </span>
                  )}
                  {gift.tipo_presente === "livre" && (
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-amber-600 text-white text-[11px] font-semibold">
                      Valor livre
                    </span>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <h3 className="font-semibold text-base leading-snug">{gift.nome}</h3>
                    {gift.descricao && (
                      <p className="text-xs text-stone-600 leading-relaxed">{gift.descricao}</p>
                    )}
                  </div>

                  <div className="space-y-3">
                    {gift.cotas_total > 1 && (
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] text-stone-500">
                          <span>
                            {gift.cotas_vendidas} de {gift.cotas_total} cotas
                          </span>
                          <span>{progress}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-stone-100 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${progress}%`, backgroundColor: wedding.cores.primaria }}
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-3 pt-1">
                      <div>
                        <p className="text-[11px] text-stone-500">
                          {gift.cotas_total > 1 ? "Valor por cota" : "Valor"}
                        </p>
                        <p className="text-lg font-bold text-stone-900">{formatCurrency(gift.valor)}</p>
                      </div>

                      {soldOut ? (
                        <span className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Presenteado
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelectedGift(gift)}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-white text-xs font-semibold hover:opacity-95 transition"
                          style={{ backgroundColor: wedding.cores.primaria }}
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          Presentear
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selectedGift && (
        <PixModal
          wedding={wedding}
          gift={selectedGift}
          sitePassword={sitePassword}
          onClose={() => setSelectedGift(null)}
          onSubmitted={reloadWedding}
        />
      )}
    </div>
  );
}

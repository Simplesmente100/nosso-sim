import { CheckCircle2, Gift, QrCode } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { PixModal } from "../../components/PixModal";
import { dataService } from "../../services";
import type { GiftItem } from "../../types/wedding";
import { formatCurrency } from "../../utils/format";
import { useCouple } from "./CoupleLayout";

export function CoupleGiftsPage() {
  const { wedding } = useCouple();
  const [gifts, setGifts] = useState<GiftItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeList, setActiveList] = useState<string>("Todas");
  const [selectedGift, setSelectedGift] = useState<GiftItem | null>(null);

  async function load() {
    setLoading(true);
    try {
      const data = await dataService.getGifts(wedding.id);
      setGifts(data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [wedding.id]);

  const lists = useMemo(() => {
    const names = Array.from(new Set(gifts.map((g) => g.lista)));
    return ["Todas", ...names];
  }, [gifts]);

  const visibleGifts = useMemo(() => {
    if (activeList === "Todas") return gifts;
    return gifts.filter((g) => g.lista === activeList);
  }, [gifts, activeList]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-10">
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <p
          className="text-xs uppercase tracking-[0.24em] font-semibold"
          style={{ color: wedding.cores.primaria }}
        >
          Presentes em dinheiro • PIX sem taxa
        </p>
        <h1 className="wedding-heading text-4xl sm:text-5xl font-semibold">Lista de Presentes</h1>
        <p className="text-sm sm:text-base opacity-80 leading-relaxed">
          Escolha um presente ou cota abaixo. O pagamento é feito via PIX direto para a conta de{" "}
          {wedding.nome_1} &amp; {wedding.nome_2}, sem intermediários e sem taxas, e você ainda pode
          deixar um recado especial.
        </p>
      </div>

      {lists.length > 2 && (
        <div className="flex flex-wrap justify-center gap-2">
          {lists.map((name) => {
            const active = name === activeList;
            return (
              <button
                type="button"
                key={name}
                onClick={() => setActiveList(name)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition cursor-pointer ${
                  active
                    ? "text-white shadow-xs"
                    : "bg-white border border-stone-200 text-stone-700 hover:bg-stone-50"
                }`}
                style={active ? { backgroundColor: wedding.cores.primaria } : undefined}
              >
                {name}
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <p className="text-center text-sm opacity-60">Carregando presentes...</p>
      ) : visibleGifts.length === 0 ? (
        <div className="rounded-3xl bg-white/90 border border-stone-200 p-12 text-center space-y-3">
          <Gift className="w-8 h-8 mx-auto opacity-40" />
          <p className="text-sm opacity-75">A lista de presentes ainda está sendo montada pelo casal.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleGifts.map((gift) => {
            const remaining = Math.max(0, gift.cotas_total - gift.cotas_vendidas);
            const isSoldOut = remaining === 0;
            const progress = Math.min(100, Math.round((gift.cotas_vendidas / gift.cotas_total) * 100));

            return (
              <div
                key={gift.id}
                className="rounded-3xl bg-white/95 border border-stone-200/80 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col"
              >
                <div className="aspect-[16/10] bg-stone-100 relative overflow-hidden">
                  {gift.imagem ? (
                    <img
                      src={gift.imagem}
                      alt={gift.nome}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-stone-300">
                      <Gift className="w-10 h-10" />
                    </div>
                  )}
                  <span className="absolute top-3 left-3 text-[11px] font-medium px-2.5 py-1 rounded-full bg-white/90 text-stone-800 backdrop-blur">
                    {gift.lista}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <h2 className="wedding-heading text-xl font-semibold text-stone-900">
                      {gift.nome}
                    </h2>
                    {gift.descricao && (
                      <p className="text-xs sm:text-sm opacity-75 leading-relaxed">
                        {gift.descricao}
                      </p>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-baseline justify-between">
                      <span
                        className="text-xl font-semibold"
                        style={{ color: wedding.cores.primaria }}
                      >
                        {formatCurrency(gift.valor)}
                      </span>
                      {gift.cotas_total > 1 && (
                        <span className="text-xs opacity-70">
                          {remaining} de {gift.cotas_total} cotas disponíveis
                        </span>
                      )}
                    </div>

                    {gift.cotas_total > 1 && (
                      <div className="h-1.5 rounded-full bg-stone-200 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${progress}%`,
                            backgroundColor: wedding.cores.primaria
                          }}
                        />
                      </div>
                    )}

                    {isSoldOut ? (
                      <div className="w-full py-2.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        Já presenteado!
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setSelectedGift(gift)}
                        className="w-full py-2.5 rounded-full text-white text-sm font-medium inline-flex items-center justify-center gap-2 shadow-xs hover:opacity-95 transition cursor-pointer"
                        style={{ backgroundColor: wedding.cores.primaria }}
                      >
                        <QrCode className="w-4 h-4" />
                        Presentear via PIX
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedGift && (
        <PixModal
          wedding={wedding}
          gift={selectedGift}
          onClose={() => setSelectedGift(null)}
          onSubmitted={load}
        />
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import { HardDrive } from "lucide-react";
import { dataService } from "../services";
import { formatBytes } from "../utils/fase5";
import { quotaLevel, quotaMessage, quotaPercent, type WeddingUsage } from "../utils/quotas";

function Bar({ label, used, limit }: { label: string; used: number; limit: number }) {
  const pct = quotaPercent(used, limit);
  const level = quotaLevel(used, limit);
  const color =
    level === "ok" ? "bg-emerald-500" : level === "aviso" ? "bg-amber-500" : level === "critico" ? "bg-orange-500" : "bg-red-600";
  return (
    <div>
      <div className="flex justify-between text-xs text-stone-600 mb-1">
        <span>{label}</span>
        <span>
          {formatBytes(used)} de {formatBytes(limit)} ({pct}%)
        </span>
      </div>
      <div
        className="h-2.5 rounded-full bg-stone-100 overflow-hidden"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div className={"h-full " + color} style={{ width: pct + "%" }} />
      </div>
    </div>
  );
}

/** Mostra quanto espaço o casamento usa (fotos e dados) em relação às cotas por casamento. */
export function WeddingUsageMeter({ weddingId }: { weddingId: string }) {
  const [usage, setUsage] = useState<WeddingUsage | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    dataService
      .getWeddingUsage(weddingId)
      .then((u) => {
        if (!cancelled) setUsage(u);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Não foi possível medir o uso.");
      });
    return () => {
      cancelled = true;
    };
  }, [weddingId]);

  const messages = usage && !usage.isento
    ? [
        quotaMessage("arquivos", Number(usage.arquivos_bytes), Number(usage.arquivos_limite_bytes)),
        quotaMessage("dados", Number(usage.dados_bytes), Number(usage.dados_limite_bytes))
      ].filter(Boolean)
    : [];

  return (
    <section className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4" data-testid="wedding-usage">
      <h2 className="font-semibold text-stone-900 flex items-center gap-2">
        <HardDrive className="w-4 h-4 text-[#B08D57]" />
        Espaço usado pelo casamento
      </h2>
      {error && <p className="text-xs text-stone-500">{error}</p>}
      {!usage && !error && <p className="text-xs text-stone-500">Calculando...</p>}
      {usage && (
        <>
          <Bar label="Fotos e arquivos" used={Number(usage.arquivos_bytes)} limit={Number(usage.arquivos_limite_bytes)} />
          <Bar label="Dados (listas, recados, confirmações...)" used={Number(usage.dados_bytes)} limit={Number(usage.dados_limite_bytes)} />
          {usage.isento && <p className="text-xs text-stone-500">O site de exemplo não entra nas cotas.</p>}
          {messages.map((m) => (
            <p key={m} role="status" className="text-xs rounded-xl bg-amber-50 border border-amber-200 text-amber-900 px-3 py-2">
              {m}
            </p>
          ))}
          <p className="text-xs text-stone-500">
            Cada casamento pode usar até 30 MB de fotos e 5 MB de dados. As fotos são comprimidas antes do envio.
            Vídeos e álbuns grandes podem ficar em links externos, como Google Fotos ou YouTube.
          </p>
        </>
      )}
    </section>
  );
}

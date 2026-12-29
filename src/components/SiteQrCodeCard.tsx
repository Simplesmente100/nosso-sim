import { Check, Copy, Download, QrCode } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { getPublicCoupleUrl } from "../utils/format";

interface SiteQrCodeCardProps {
  slug: string;
  coupleNames: string;
}

export function SiteQrCodeCard({ slug, coupleNames }: SiteQrCodeCardProps) {
  const url = getPublicCoupleUrl(slug);
  const [dataUrl, setDataUrl] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    QRCode.toDataURL(url, {
      width: 512,
      margin: 2,
      color: { dark: "#1C1917", light: "#FFFFFF" }
    })
      .then(setDataUrl)
      .catch(() => setDataUrl(""));
  }, [url]);

  function handleDownload() {
    if (!dataUrl) return;
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `qrcode-${slug}.png`;
    a.click();
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <div className="rounded-3xl bg-white border border-stone-200 p-6 flex flex-col sm:flex-row items-center gap-6">
      <div className="w-36 h-36 rounded-2xl bg-stone-50 border border-stone-200 flex items-center justify-center p-2 shrink-0">
        {dataUrl ? (
          <img loading="lazy" decoding="async"
            src={dataUrl}
            alt={`QR Code do site de ${coupleNames}`}
            className="w-full h-full object-contain rounded-lg"
          />
        ) : (
          <QrCode className="w-10 h-10 text-stone-300" />
        )}
      </div>

      <div className="space-y-2 text-center sm:text-left flex-1 min-w-0">
        <h3 className="font-serif-display text-xl font-semibold text-stone-900">
          QR Code do seu site
        </h3>
        <p className="text-xs text-stone-600 leading-relaxed">
          Imprima no convite físico, nos cartões de mesa ou envie para os convidados acessarem o site
          apontando a câmera do celular.
        </p>
        <p className="text-xs font-mono text-stone-500 truncate">{url}</p>
        <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-2">
          <button
            type="button"
            onClick={handleDownload}
            disabled={!dataUrl}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#B08D57] text-white text-xs font-medium hover:bg-[#997845] transition disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            Baixar PNG
          </button>
            <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-stone-300 text-stone-700 text-xs font-medium hover:bg-stone-50 transition"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Link copiado!" : "Copiar endereço"}
          </button>
        </div>
      </div>
    </div>
  );
}

import { Check, CheckCircle2, Copy, Gift, QrCode, X } from "lucide-react";
import { GuestDataNotice } from "./GuestDataNotice";
import { HoneypotField } from "./HoneypotField";
import QRCode from "qrcode";
import { useEffect, useMemo, useState } from "react";
import { dataService } from "../services";
import type { GiftItem, Wedding } from "../types/wedding";
import { formatCurrency } from "../utils/format";
import { generatePixPayload } from "../utils/pix";
import { isReadOnlySample } from "../utils/sampleSite";

interface PixModalProps {
  wedding: Wedding;
  gift: GiftItem;
  sitePassword?: string;
  onClose: () => void;
  onSubmitted: () => void;
}

export function PixModal({ wedding, gift, sitePassword, onClose, onSubmitted }: PixModalProps) {
  const remaining = Math.max(0, gift.cotas_total - gift.cotas_vendidas);
  const isFree = gift.tipo_presente === "livre";
  const allowExtra = gift.permite_valor_extra !== false && !isFree;
  const [cotas, setCotas] = useState(1);
  const [customValue, setCustomValue] = useState(String(gift.valor || 100));
  const [extraValue, setExtraValue] = useState("0");
  const [guestName, setGuestName] = useState("");
  const [guestContact, setGuestContact] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const baseValue = isFree ? Math.max(1, Number(customValue) || 0) : gift.valor * cotas;
  const extraAmount = allowExtra ? Math.max(0, Number(extraValue) || 0) : 0;
  const totalValue = baseValue + extraAmount;
  const hasPixKey = Boolean(wedding.chave_pix && wedding.chave_pix.trim());

  const pixPayload = useMemo(() => {
    if (!hasPixKey) return "";
    try {
      return generatePixPayload({
        chave: wedding.chave_pix,
        nomeRecebedor: wedding.nome_recebedor_pix || `${wedding.nome_1} e ${wedding.nome_2}`,
        cidade: wedding.cidade_pix || "Brasil",
        valor: totalValue,
        descricao: gift.nome
      });
    } catch {
      return "";
    }
  }, [hasPixKey, wedding, totalValue, gift.nome]);

  useEffect(() => {
    if (!pixPayload) {
      setQrDataUrl("");
      return;
    }
    QRCode.toDataURL(pixPayload, { width: 240, margin: 2 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [pixPayload]);

  async function handleCopy() {
    if (!pixPayload) return;
    try {
      await navigator.clipboard.writeText(pixPayload);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  async function handleConfirmGift(e: React.FormEvent) {
    e.preventDefault();
    if (website.trim()) return;
    if (!guestName.trim()) {
      setError("Informe seu nome para que os noivos saibam quem presenteou.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await dataService.submitContribution(
        {
          casamento_id: wedding.id,
          presente_id: gift.id,
          nome_presente: gift.nome,
          nome_convidado: guestName,
          valor: baseValue,
          valor_extra: extraAmount,
          cotas: isFree ? 1 : cotas,
          mensagem: message,
          contato_convidado: guestContact
        },
        sitePassword
      );
      setSubmitted(true);
      onSubmitted();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível registrar seu presente.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Presentear: ${gift.nome}`}
    >
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-stone-200">
        <div className="sticky top-0 bg-white/95 backdrop-blur px-6 py-4 border-b border-stone-100 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <Gift className="w-5 h-5 shrink-0" style={{ color: wedding.cores.primaria }} />
            <h2 className="font-semibold text-stone-900 truncate">{gift.nome}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-stone-100 text-stone-500"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {submitted ? (
            <div className="text-center py-6 space-y-4">
              <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
              <h3 className="font-serif-display text-2xl font-semibold text-stone-900">
                Muito obrigado pelo carinho!
              </h3>
              <p className="text-sm text-stone-600">
                Registramos o seu presente de <strong>{formatCurrency(totalValue)}</strong> para{" "}
                <strong>
                  {wedding.nome_1} &amp; {wedding.nome_2}
                </strong>
                . Assim que eles conferirem o PIX no banco, o presente será marcado como confirmado.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 rounded-full text-white text-sm font-medium"
                style={{ backgroundColor: wedding.cores.primaria }}
              >
                Voltar para a lista
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-4 bg-stone-50 rounded-2xl p-4">
                <div>
                  <p className="text-xs text-stone-500 uppercase tracking-wide">Valor do presente</p>
                  <p className="text-2xl font-bold text-stone-900">{formatCurrency(totalValue)}</p>
                </div>

                {isFree && (
              <div className="space-y-1">
                <label htmlFor="PixModal-1" className="block text-xs font-medium text-stone-700">
                  Escolha o valor da sua contribuição (R$)
                </label>
                <input id="PixModal-1"
                  type="number"
                  min={1}
                  step="1"
                  value={customValue}
                  onChange={(e) => setCustomValue(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
            )}

            {allowExtra && (
              <div className="space-y-1">
                <label htmlFor="PixModal-2" className="block text-xs font-medium text-stone-700">
                  Quer acrescentar um valor extra opcional? (R$)
                </label>
                <input id="PixModal-2"
                  type="number"
                  min={0}
                  step="5"
                  value={extraValue}
                  onChange={(e) => setExtraValue(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
            )}

            {!isFree && gift.cotas_total > 1 && remaining > 1 && (
                  <div className="flex items-center gap-2">
                    <label htmlFor="pix-cotas" className="text-xs text-stone-600">
                      Cotas:
                    </label>
                    <select
                      id="pix-cotas"
                      value={cotas}
                      onChange={(e) => setCotas(Number(e.target.value))}
                      className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-sm"
                    >
                      {Array.from({ length: Math.min(remaining, 10) }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>
                          {n}x ({formatCurrency(gift.valor * n)})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {!hasPixKey ? (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">
                  Os noivos ainda não cadastraram a chave PIX no painel. Você ainda pode registrar sua
                  intenção de presente abaixo.
                </div>
              ) : (
                <div className="rounded-2xl border border-stone-200 p-4 space-y-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-stone-800">
                    <QrCode className="w-4 h-4" style={{ color: wedding.cores.primaria }} />
                    1. Pague direto para os noivos via PIX (sem taxas)
                  </div>

                  {qrDataUrl && (
                    <div className="flex justify-center">
                      <img loading="lazy" decoding="async"
                        src={qrDataUrl}
                        alt="QR Code PIX"
                        className="w-48 h-48 rounded-xl border border-stone-200"
                      />
                    </div>
                  )}

                  <div className="space-y-2">
                    <p className="text-xs text-stone-500">
                      Recebedor: <strong>{wedding.nome_recebedor_pix || `${wedding.nome_1} e ${wedding.nome_2}`}</strong> •
                      Chave: <code className="bg-stone-100 px-1.5 py-0.5 rounded">{wedding.chave_pix}</code>
                    </p>
                      <button
                      type="button"
                      onClick={handleCopy}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 text-sm font-medium text-stone-800 transition"
                    >
                      {copied ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-600" />
                          Código PIX Copia e Cola copiado!
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          Copiar PIX Copia e Cola
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {isReadOnlySample(wedding) ? (
                <div role="note" data-testid="sample-site-notice" className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">
                  Este é um site de exemplo: nenhum pagamento é necessário e o presente não é registrado. No site do seu casamento, o convidado paga por PIX direto para os noivos, sem taxa.
                </div>
              ) : (
              <form onSubmit={handleConfirmGift} className="space-y-3">
                <p className="text-sm font-medium text-stone-800">
                  2. Deixe seu nome e recado para os noivos
                </p>
                <div>
                  <label htmlFor="gift-guest-name" className="block text-xs text-stone-600 mb-1">
                    Seu nome *
                  </label>
                  <input
                    id="gift-guest-name"
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Ex.: Tia Helena e Tio Carlos"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#B08D57]/40"
                  />
                </div>
                <div>
                  <label htmlFor="gift-guest-contact" className="block text-xs text-stone-600 mb-1">
                    WhatsApp ou e-mail (opcional, para os noivos agradecerem)
                  </label>
                  <input
                    id="gift-guest-contact"
                    type="text"
                    value={guestContact}
                    onChange={(e) => setGuestContact(e.target.value)}
                    placeholder="Ex.: (85) 99999-0000 ou seu@email.com"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#B08D57]/40"
                  />
                </div>
                <div>
                  <label htmlFor="gift-guest-msg" className="block text-xs text-stone-600 mb-1">
                    Mensagem especial (opcional)
                  </label>
                  <textarea
                    id="gift-guest-msg"
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Desejamos toda a felicidade do mundo nessa nova etapa!"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#B08D57]/40"
                  />
                </div>

                <HoneypotField value={website} onChange={setWebsite} />
                <GuestDataNotice finalidade="Seu nome, contato e recado serão enviados aos noivos" />

                {error && <p className="text-xs text-red-600">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-full text-white text-sm font-semibold hover:opacity-95 transition disabled:opacity-60"
                  style={{ backgroundColor: wedding.cores.primaria }}
                >
                  {submitting ? "Registrando presente..." : "Já fiz o PIX — avisar os noivos"}
                </button>
              </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

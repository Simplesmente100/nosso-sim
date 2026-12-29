import { Check, CheckCircle2, Copy, Gift, QrCode, X } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useMemo, useState } from "react";
import { dataService } from "../services";
import type { GiftItem, Wedding } from "../types/wedding";
import { formatCurrency } from "../utils/format";
import { generatePixPayload } from "../utils/pix";

interface PixModalProps {
  wedding: Wedding;
  gift: GiftItem;
  onClose: () => void;
  onSubmitted: () => void;
}

export function PixModal({ wedding, gift, onClose, onSubmitted }: PixModalProps) {
  const remaining = Math.max(0, gift.cotas_total - gift.cotas_vendidas);
  const [cotas, setCotas] = useState(1);
  const [guestName, setGuestName] = useState("");
  const [message, setMessage] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const totalValue = gift.valor * cotas;
  const hasPixKey = Boolean(wedding.chave_pix && wedding.chave_pix.trim());

  const pixPayload = useMemo(() => {
    if (!hasPixKey) return "";
    try {
      return generatePixPayload({
        chave: wedding.chave_pix,
        nomeRecebedor: wedding.nome_recebedor_pix || `${wedding.nome_1} e ${wedding.nome_2}`,
        cidade: wedding.cidade_pix || "Brasil",
        valor: totalValue,
        txid: `NS${gift.id.replace(/[^A-Za-z0-9]/g, "").slice(-12)}`,
        descricao: gift.nome
      });
    } catch {
      return "";
    }
  }, [hasPixKey, wedding, gift.id, gift.nome, totalValue]);

  useEffect(() => {
    if (!pixPayload) {
      setQrDataUrl("");
      return;
    }
    QRCode.toDataURL(pixPayload, { width: 240, margin: 1 })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(""));
  }, [pixPayload]);

  async function handleCopy() {
    if (!pixPayload) return;
    try {
      await navigator.clipboard.writeText(pixPayload);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError("Não foi possível copiar automaticamente. Selecione o código abaixo manualmente.");
    }
  }

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!guestName.trim()) {
      setError("Informe seu nome para que os noivos saibam quem enviou o presente.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await dataService.submitContribution({
        casamento_id: wedding.id,
        presente_id: gift.id,
        nome_presente: gift.nome,
        nome_convidado: guestName,
        valor: totalValue,
        cotas,
        mensagem: message
      });
      setSubmitted(true);
      onSubmitted();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao registrar presente.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pix-modal-title"
    >
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200">
          <div className="flex items-center gap-2">
            <Gift className="w-5 h-5" style={{ color: wedding.cores.primaria }} aria-hidden="true" />
            <h2 id="pix-modal-title" className="font-serif-display text-lg font-semibold text-stone-900">
              Presentear os noivos via PIX
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-stone-100 text-stone-500 cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 max-h-[82vh] overflow-y-auto">
          {submitted ? (
            <div className="text-center py-6 space-y-4">
              <CheckCircle2 className="w-14 h-14 mx-auto text-emerald-600" />
              <h3 className="font-serif-display text-2xl font-semibold text-stone-900">
                Muito obrigado, {guestName}!
              </h3>
              <p className="text-stone-600 text-sm leading-relaxed">
                Seu presente (<strong>{gift.nome}</strong> — {formatCurrency(totalValue)}) e sua mensagem foram
                registrados para {wedding.nome_1} &amp; {wedding.nome_2}. O valor cai direto na conta do casal, sem taxas.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 px-6 py-2.5 rounded-full text-white font-medium text-sm cursor-pointer"
                style={{ backgroundColor: wedding.cores.primaria }}
              >
                Voltar à lista
              </button>
            </div>
          ) : (
            <form onSubmit={handleConfirm} className="space-y-5">
              <div className="flex gap-4 items-center bg-stone-50 rounded-2xl p-3.5 border border-stone-200/70">
                {gift.imagem && (
                  <img
                    src={gift.imagem}
                    alt={gift.nome}
                    className="w-16 h-16 rounded-xl object-cover shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-wider text-stone-500">{gift.lista}</p>
                  <p className="font-semibold text-stone-900 truncate">{gift.nome}</p>
                  <p className="text-sm font-medium mt-0.5" style={{ color: wedding.cores.primaria }}>
                    {formatCurrency(gift.valor)} {gift.cotas_total > 1 ? "por cota" : ""}
                  </p>
                </div>
              </div>

              {gift.cotas_total > 1 && remaining > 1 && (
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">
                    Quantas cotas deseja presentear? (disponíveis: {remaining})
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      min={1}
                      max={remaining}
                      value={cotas}
                      onChange={(e) =>
                        setCotas(Math.max(1, Math.min(remaining, Number(e.target.value) || 1)))
                      }
                      className="w-24 rounded-xl border border-stone-300 px-3 py-2 text-sm"
                    />
                    <span className="text-sm text-stone-600">
                      Total: <strong className="text-stone-900">{formatCurrency(totalValue)}</strong>
                    </span>
                  </div>
                </div>
              )}

              {!hasPixKey ? (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">
                  Os noivos ainda não cadastraram a chave PIX no painel. Você pode deixar sua mensagem
                  abaixo ou avisar o casal!
                </div>
              ) : (
                <div className="rounded-2xl border border-stone-200 p-4 bg-stone-50/70 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-800">
                      <QrCode className="w-4 h-4" />
                      1. Pague via PIX ({formatCurrency(totalValue)})
                    </span>
                    <span className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                      Sem taxa • Direto ao casal
                    </span>
                  </div>

                  {qrDataUrl && (
                    <div className="flex justify-center py-2">
                      <img
                        src={qrDataUrl}
                        alt="QR Code PIX"
                        className="w-48 h-48 rounded-xl border border-stone-200 bg-white p-2"
                      />
                    </div>
                  )}

                  <div className="text-xs text-stone-600 space-y-0.5 text-center">
                    <p>
                      Recebedor: <strong>{wedding.nome_recebedor_pix || `${wedding.nome_1} e ${wedding.nome_2}`}</strong>
                    </p>
                    <p>
                      Chave PIX: <code className="bg-white px-1.5 py-0.5 rounded border border-stone-200">{wedding.chave_pix}</code>
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">
                      PIX Copia e Cola (BR Code):
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        readOnly
                        value={pixPayload}
                        className="flex-1 text-xs font-mono bg-white border border-stone-300 rounded-xl px-3 py-2 text-stone-700"
                      />
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-white shrink-0 cursor-pointer transition"
                        style={{ backgroundColor: wedding.cores.primaria }}
                      >
                        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copied ? "Copiado!" : "Copiar"}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <p className="text-sm font-semibold text-stone-800">
                  2. Deixe seu nome e um recado para os noivos
                </p>
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">Seu nome *</label>
                  <input
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Ex.: Tia Márcia e Tio Carlos"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-stone-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Mensagem junto ao presente
                  </label>
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Deseje felicidades ao casal..."
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-stone-400"
                  />
                </div>
              </div>

              {error && <p className="text-sm text-red-600">{error}</p>}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-full text-sm text-stone-600 hover:bg-stone-100 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-full text-sm font-medium text-white shadow-sm cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: wedding.cores.primaria }}
                >
                  {submitting ? "Registrando..." : "Já fiz o PIX — enviar presente"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

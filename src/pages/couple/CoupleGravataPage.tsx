import { Check, Copy, HeartHandshake, QrCode, Scissors } from "lucide-react";
import { HoneypotField } from "../../components/HoneypotField";
import { GuestDataNotice } from "../../components/GuestDataNotice";
import QRCode from "qrcode";
import { useState } from "react";
import { dataService } from "../../services";
import { tCouple } from "../../utils/coupleI18n";
import { formatCurrency } from "../../utils/format";
import { generatePixPayload } from "../../utils/pix";
import { useCouple } from "./CoupleLayout";
import { SampleSiteNotice } from "../../components/SampleSiteNotice";
import { isReadOnlySample } from "../../utils/sampleSite";

export function CoupleGravataPage() {
  const { wedding, bundle, sitePassword, reloadWedding, lang } = useCouple();
  const primary = wedding.cores.primaria;
  const contributions = bundle.gravata_contribuicoes ?? [];
  const suggestedValues =
    wedding.gravata_valores_sugeridos && wedding.gravata_valores_sugeridos.length > 0
      ? wedding.gravata_valores_sugeridos
      : [25, 50, 100, 150, 200];

  const [selectedValue, setSelectedValue] = useState<number>(suggestedValues[1] ?? 50);
  const [customValue, setCustomValue] = useState("");
  const [guestName, setGuestName] = useState("");
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [pixPayload, setPixPayload] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [website, setWebsite] = useState("");
  const [savedAmount, setSavedAmount] = useState<number | null>(null);

  if (wedding.gravata_ativa === false) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <Scissors className="w-10 h-10 mx-auto mb-3 text-stone-400" />
        <p className="text-stone-600">{tCouple(lang, "gravata_disabled")}</p>
      </div>
    );
  }

  const totalRaised = contributions.reduce((acc, c) => acc + Number(c.valor || 0), 0);
  const goal = Number(wedding.gravata_meta || 0);
  const progressPct = goal > 0 ? Math.min(100, Math.round((totalRaised / goal) * 100)) : 0;

  const activeAmount = customValue.trim() ? Number(customValue.replace(",", ".")) : selectedValue;

  async function handleGeneratePix(e: React.FormEvent) {
    e.preventDefault();
    if (website.trim()) return;
    setError("");
    if (!wedding.chave_pix?.trim()) {
      setError(tCouple(lang, "gravata_no_pix"));
      return;
    }
    if (!guestName.trim()) {
      setError("Informe seu nome.");
      return;
    }
    if (!Number.isFinite(activeAmount) || activeAmount <= 0 || activeAmount > 50000) {
      setError("Informe um valor válido.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = generatePixPayload({
        chave: wedding.chave_pix.trim(),
        nomeRecebedor: wedding.nome_recebedor_pix || `${wedding.nome_1} e ${wedding.nome_2}`,
        cidade: wedding.cidade_pix || "Brasil",
        valor: activeAmount,
        txid: `GRAVATA${Date.now().toString().slice(-6)}`,
        descricao: `Gravata ${guestName.trim().slice(0, 20)}`,
      });
      const qr = await QRCode.toDataURL(payload, { width: 260, margin: 1 });
      await dataService.submitGravataContribution(
        wedding.id,
        {
          nome_convidado: guestName.trim(),
          valor: activeAmount,
          mensagem: message.trim(),
          contato_convidado: contact.trim(),
        },
        sitePassword
      );
      setPixPayload(payload);
      setQrDataUrl(qr);
      setSavedAmount(activeAmount);
      await reloadWedding();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao gerar PIX da gravata.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopy() {
    if (!pixPayload) return;
    await navigator.clipboard.writeText(pixPayload);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="text-center mb-10">
        <span
          className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-widest px-3 py-1 rounded-full mb-3"
          style={{ backgroundColor: `${primary}18`, color: primary }}
        >
          <Scissors className="w-3.5 h-3.5" />
          {tCouple(lang, "nav_gravata")}
        </span>
        <h1 className="text-3xl sm:text-4xl font-semibold mb-3" style={{ fontFamily: wedding.fontes.titulo }}>
          {wedding.gravata_titulo || "Operação Lua de Mel — Gravata Digital"}
        </h1>
        <p className="text-sm sm:text-base text-stone-600 max-w-2xl mx-auto">
          {wedding.gravata_descricao}
        </p>
      </div>

      {/* Placar */}
      <div className="bg-white/90 border border-stone-200 rounded-3xl p-6 mb-8 shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-stone-500">{tCouple(lang, "gravata_raised")}</p>
            <p className="text-3xl font-bold" style={{ color: primary }}>
              {formatCurrency(totalRaised)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm font-medium text-stone-700">
              {contributions.length} {tCouple(lang, "gravata_supporters")}
            </p>
            {goal > 0 && (
              <p className="text-xs text-stone-500">
                {tCouple(lang, "gravata_goal")}: {formatCurrency(goal)} ({progressPct}%)
              </p>
            )}
          </div>
        </div>
        {goal > 0 && (
          <div className="mt-4 h-3 rounded-full bg-stone-100 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${progressPct}%`, backgroundColor: primary }}
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Formulário PIX */}
        <div className="bg-white/90 border border-stone-200 rounded-3xl p-6 shadow-sm">
          {isReadOnlySample(wedding) ? (
            <SampleSiteNotice action="Na gravata digital, os convidados presenteiam o casal por PIX." />
          ) : !qrDataUrl ? (
            <form onSubmit={handleGeneratePix} className="space-y-4">
              <HoneypotField value={website} onChange={setWebsite} />
              <h2 className="text-lg font-semibold text-stone-800 flex items-center gap-2">
                <QrCode className="w-5 h-5" style={{ color: primary }} />
                {tCouple(lang, "gravata_cta")}
              </h2>

              <div>
                <p className="text-xs font-medium text-stone-600 mb-2">{tCouple(lang, "gravata_choose_value")}</p>
                <div className="flex flex-wrap gap-2">
                  {suggestedValues.map((val) => {
                    const active = !customValue.trim() && selectedValue === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => {
                          setSelectedValue(val);
                          setCustomValue("");
                        }}
                        className="px-4 py-2 rounded-full text-sm font-semibold border transition cursor-pointer"
                        style={
                          active
                            ? { backgroundColor: primary, color: "#fff", borderColor: primary }
                            : { backgroundColor: "#fff", color: "#44403c", borderColor: "#d6d3d1" }
                        }
                      >
                        {formatCurrency(val)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="CoupleGravataPage-1" className="block text-xs font-medium text-stone-600 mb-1">
                  {tCouple(lang, "gravata_custom_value")}
                </label>
                <input id="CoupleGravataPage-1"
                  type="number"
                  min={1}
                  max={50000}
                  step="0.01"
                  value={customValue}
                  onChange={(e) => setCustomValue(e.target.value)}
                  placeholder="Ex.: 75"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
                />
              </div>

              <div>
                <label htmlFor="CoupleGravataPage-2" className="block text-xs font-medium text-stone-600 mb-1">
                  {tCouple(lang, "gravata_your_name")} *
                </label>
                <input id="CoupleGravataPage-2"
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  maxLength={120}
                  placeholder="Seu nome ou apelido"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
                />
              </div>

              <div>
                <label htmlFor="CoupleGravataPage-3" className="block text-xs font-medium text-stone-600 mb-1">
                  {tCouple(lang, "gravata_message")}
                </label>
                <textarea id="CoupleGravataPage-3"
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={280}
                  placeholder="Ex.: Vale um brinde na lua de mel!"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
                />
              </div>

              <div>
                <label htmlFor="CoupleGravataPage-b1" className="block text-xs font-medium text-stone-600 mb-1">WhatsApp / E-mail (opcional)</label>
                <input id="CoupleGravataPage-b1"
                  type="text"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  maxLength={120}
                  placeholder="Para os noivos agradecerem"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
                />
              </div>

              <GuestDataNotice finalidade="Seu nome, contato e recado serão enviados aos noivos" />

              {error && <p className="text-xs text-rose-600 bg-rose-50 px-3 py-2 rounded-xl">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-full text-white text-sm font-medium disabled:opacity-50 cursor-pointer"
                style={{ backgroundColor: primary }}
              >
                {submitting ? "Gerando PIX..." : `${tCouple(lang, "gravata_generate_pix")} (${formatCurrency(activeAmount || 0)})`}
              </button>
            </form>
          ) : (
            <div className="text-center space-y-4">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                <Check className="w-4 h-4" />
                Participação registrada! Finalize o PIX no app do seu banco
              </div>
              <p className="text-2xl font-bold" style={{ color: primary }}>
                {formatCurrency(savedAmount ?? activeAmount)}
              </p>
              <img loading="lazy" decoding="async" src={qrDataUrl} alt="QR Code PIX Gravata" className="w-56 h-56 mx-auto rounded-xl border border-stone-200 p-2 bg-white" />
              <div className="text-left">
                <p className="text-[11px] text-stone-500 mb-1">PIX Copia e Cola:</p>
                <textarea
                  readOnly
                  rows={3}
                  value={pixPayload}
                  className="w-full text-[11px] font-mono p-2.5 rounded-xl border border-stone-200 bg-stone-50 text-stone-700"
                />
              </div>
              <div className="flex gap-2">
                  <button
                  type="button"
                  onClick={handleCopy}
                  className="flex-1 py-2.5 px-4 rounded-full text-white text-sm font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                  style={{ backgroundColor: primary }}
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? "Copiado!" : "Copiar código PIX"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQrDataUrl("");
                    setPixPayload("");
                    setMessage("");
                  }}
                  className="py-2.5 px-4 rounded-full border border-stone-300 text-sm text-stone-700 cursor-pointer"
                >
                  Novo valor
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Ranking / Feed */}
        <div className="bg-white/90 border border-stone-200 rounded-3xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-stone-800 flex items-center gap-2 mb-4">
            <HeartHandshake className="w-5 h-5" style={{ color: primary }} />
            {tCouple(lang, "gravata_feed_title")}
          </h2>

          {contributions.length === 0 ? (
            <p className="text-sm text-stone-500 py-8 text-center">{tCouple(lang, "gravata_empty")}</p>
          ) : (
            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
              {contributions.map((item) => (
                <div key={item.id} className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/70">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-stone-800">{item.nome_convidado}</span>
                    <span
                      className="text-xs font-bold px-2.5 py-0.5 rounded-full text-white"
                      style={{ backgroundColor: primary }}
                    >
                      {formatCurrency(item.valor)}
                    </span>
                  </div>
                  {item.mensagem && <p className="text-xs text-stone-600 mt-1.5">"{item.mensagem}"</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { ReportButton } from "../../components/ReportButton";
import { Camera, CheckCircle2, ImagePlus, Loader2, X } from "lucide-react";
import { HoneypotField } from "../../components/HoneypotField";
import { GuestDataNotice } from "../../components/GuestDataNotice";
import { useState } from "react";
import { dataService } from "../../services";
import type { GuestPhoto } from "../../types/wedding";
import { tCouple } from "../../utils/coupleI18n";
import { compressImageInBrowser, formatFileSize } from "../../utils/imageCompress";
import { useCouple } from "./CoupleLayout";
import { SampleSiteNotice } from "../../components/SampleSiteNotice";
import { isReadOnlySample } from "../../utils/sampleSite";

export function CoupleAlbumPage() {
  const { wedding, bundle, sitePassword, lang } = useCouple();
  const primary = wedding.cores.primaria;
  const approvedPhotos = bundle.fotos_convidados ?? [];

  const [guestName, setGuestName] = useState("");
  const [caption, setCaption] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewInfo, setPreviewInfo] = useState<{ dataUrl: string; blob: Blob; sizeBytes: number; origBytes: number } | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [lightbox, setLightbox] = useState<GuestPhoto | null>(null);
  const [website, setWebsite] = useState("");

  if (wedding.album_colaborativo_ativo === false) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <Camera className="w-10 h-10 mx-auto mb-3 text-stone-400" />
        <p className="text-stone-600">{tCouple(lang, "album_disabled")}</p>
      </div>
    );
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setError("");
    setSuccess(false);
    setSelectedFile(file ?? null);
    setPreviewInfo(null);
    if (!file) return;

    setCompressing(true);
    try {
      const compressed = await compressImageInBrowser(file, { maxDimension: 1280, quality: 0.78 });
      setPreviewInfo({
        dataUrl: compressed.dataUrl,
        blob: compressed.blob,
        sizeBytes: compressed.sizeBytes,
        origBytes: file.size,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao processar imagem.");
      setSelectedFile(null);
    } finally {
      setCompressing(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess(false);
    if (website.trim()) return;
    if (!guestName.trim()) {
      setError("Informe seu nome.");
      return;
    }
    if (!previewInfo) {
      setError("Escolha uma foto para enviar.");
      return;
    }
    setSubmitting(true);
    try {
      await dataService.submitGuestPhoto(
        wedding.id,
        {
          nome_convidado: guestName.trim(),
          legenda: caption.trim(),
          file: previewInfo.blob,
          dataUrl: previewInfo.dataUrl,
          sizeBytes: previewInfo.sizeBytes,
        },
        sitePassword
      );
      setSuccess(true);
      setCaption("");
      setSelectedFile(null);
      setPreviewInfo(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível enviar sua foto.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <div className="text-center mb-10">
        <span
          className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-widest px-3 py-1 rounded-full mb-3"
          style={{ backgroundColor: `${primary}18`, color: primary }}
        >
          <Camera className="w-3.5 h-3.5" />
          {tCouple(lang, "nav_album")}
        </span>
        <h1 className="text-3xl sm:text-4xl font-semibold mb-3" style={{ fontFamily: wedding.fontes.titulo }}>
          {tCouple(lang, "album_title")}
        </h1>
        <p className="text-sm sm:text-base text-stone-600 max-w-2xl mx-auto">
          {tCouple(lang, "album_subtitle")}
        </p>
      </div>

      {/* Formulário de envio */}
      {isReadOnlySample(wedding) ? (
        <div className="max-w-xl mx-auto mb-12">
          <SampleSiteNotice action="No álbum, os convidados enviam fotos da festa." />
        </div>
      ) : (
      <form
        onSubmit={handleSubmit}
        className="max-w-xl mx-auto mb-12 bg-white/90 border border-stone-200 rounded-3xl p-6 shadow-sm space-y-4"
      >
        <HoneypotField value={website} onChange={setWebsite} />
        <h2 className="text-lg font-semibold text-stone-800 flex items-center gap-2">
          <ImagePlus className="w-5 h-5" style={{ color: primary }} />
          {tCouple(lang, "album_upload_cta")}
        </h2>

        <div>
          <label htmlFor="CoupleAlbumPage-1" className="block text-xs font-medium text-stone-600 mb-1">
            {tCouple(lang, "album_guest_name")} *
          </label>
          <input id="CoupleAlbumPage-1"
            type="text"
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            maxLength={120}
            required
            placeholder="Ex.: Mariana (Amiga da Noiva)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
          />
        </div>

        <div>
          <label htmlFor="CoupleAlbumPage-2" className="block text-xs font-medium text-stone-600 mb-1">
            {tCouple(lang, "album_caption")}
          </label>
          <input id="CoupleAlbumPage-2"
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={280}
            placeholder="Ex.: Melhor pista de dança!"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
          />
        </div>

        <div>
          <label htmlFor="CoupleAlbumPage-3" className="block text-xs font-medium text-stone-600 mb-1">
            {tCouple(lang, "album_choose_file")} *
          </label>
          <input id="CoupleAlbumPage-3"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="w-full text-xs text-stone-600 file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-medium file:bg-stone-100 file:text-stone-700 hover:file:bg-stone-200"
          />
          {compressing && (
            <p className="text-xs text-stone-500 mt-2 flex items-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              {tCouple(lang, "album_compressing")}
            </p>
          )}
          {previewInfo && (
            <div className="mt-3 flex items-center gap-3 p-2.5 rounded-xl bg-stone-50 border border-stone-200">
              <img loading="lazy" decoding="async"
                src={previewInfo.dataUrl}
                alt="Prévia"
                className="w-16 h-16 rounded-lg object-cover shrink-0"
              />
              <div className="text-xs text-stone-600">
                <p className="font-medium text-stone-800 truncate max-w-[220px]">{selectedFile?.name}</p>
                <p>
                  Otimizada: {formatFileSize(previewInfo.origBytes)} →{" "}
                  <strong className="text-emerald-700">{formatFileSize(previewInfo.sizeBytes)}</strong>
                </p>
              </div>
            </div>
          )}
        </div>

        {error && <p className="text-xs text-rose-600 bg-rose-50 px-3 py-2 rounded-xl">{error}</p>}
        {success && (
          <p className="text-xs text-emerald-700 bg-emerald-50 px-3 py-2.5 rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {tCouple(lang, "album_sent_success")}
          </p>
        )}

        <GuestDataNotice finalidade="Seu nome e a foto serão enviados aos noivos e, se aprovados, aparecerão no álbum" />

        <button
          type="submit"
          disabled={submitting || compressing || !previewInfo}
          className="w-full py-3 rounded-full text-white text-sm font-medium disabled:opacity-50 transition cursor-pointer"
          style={{ backgroundColor: primary }}
        >
          {submitting ? tCouple(lang, "album_sending") : tCouple(lang, "album_upload_cta")}
        </button>
      </form>
      )}

      {/* Galeria aprovada */}
      {approvedPhotos.length === 0 ? (
        <div className="text-center py-12 bg-white/70 rounded-3xl border border-stone-200/80">
          <Camera className="w-8 h-8 mx-auto mb-2 text-stone-400" />
          <p className="text-sm text-stone-500">{tCouple(lang, "album_empty")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
          {approvedPhotos.map((photo) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setLightbox(photo)}
              className="group text-left bg-white rounded-2xl overflow-hidden border border-stone-200/80 shadow-sm hover:shadow-md transition cursor-pointer"
            >
              <div className="aspect-[4/3] overflow-hidden bg-stone-100">
                <img
                  src={photo.url}
                  alt={photo.legenda || photo.nome_convidado}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
              </div>
              <div className="p-3.5">
                <p className="text-xs font-semibold text-stone-800">{photo.nome_convidado}</p>
                {photo.legenda && <p className="text-xs text-stone-600 mt-0.5 line-clamp-2">{photo.legenda}</p>}
              </div>
            </button>
          ))}
        </div>
      )}

      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div className="max-w-3xl w-full bg-stone-900 rounded-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="relative">
              <img loading="lazy" decoding="async" src={lightbox.url} alt={lightbox.legenda} className="w-full max-h-[75vh] object-contain bg-black" />
              <button
                type="button"
                onClick={() => setLightbox(null)}
                className="absolute top-3 right-3 p-2 rounded-full bg-black/60 text-white hover:bg-black"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 text-white">
              <p className="text-sm font-semibold">{lightbox.nome_convidado}</p>
              {lightbox.legenda && <p className="text-xs text-stone-300 mt-1">{lightbox.legenda}</p>}
              <div className="mt-2">
                <ReportButton
                  tipo="foto_convidado"
                  alvoId={lightbox.id}
                  casamentoId={lightbox.casamento_id}
                  label="Denunciar foto"
                  className="inline-flex items-center gap-1 text-xs text-stone-300 hover:text-white underline cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

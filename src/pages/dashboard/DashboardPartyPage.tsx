import {
  Camera,
  Check,
  Clock,
  Download,
  ExternalLink,
  Globe,
  Plus,
  Scissors,
  Sparkles,
  Trash2,
  Tv,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MonogramBadge } from "../../components/MonogramBadge";
import { dataService } from "../../services";
import type {
  GravataContribution,
  GuestPhoto,
  IntroStyle,
  MonogramStyle,
  SiteLanguage,
  TimelineIcon,
  TimelineItem,
} from "../../types/wedding";
import { SITE_LANGUAGES } from "../../utils/coupleI18n";
import { triggerTextDownload } from "../../utils/exportData";
import { formatCurrency } from "../../utils/format";
import { formatFileSize } from "../../utils/imageCompress";
import { buildMonogramSvg, deriveMonogramInitials, MONOGRAM_STYLES } from "../../utils/monogram";
import { useDashboard } from "./DashboardLayout";

type TabId = "timeline" | "album" | "gravata" | "identidade";

export function DashboardPartyPage() {
  const { wedding, refreshWedding } = useDashboard();
  const [tab, setTab] = useState<TabId>("timeline");
  const [feedback, setFeedback] = useState("");

  // Timeline state
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [tlHora, setTlHora] = useState("18:00");
  const [tlTitulo, setTlTitulo] = useState("");
  const [tlLocal, setTlLocal] = useState("");
  const [tlDesc, setTlDesc] = useState("");
  const [tlIcon, setTlIcon] = useState<TimelineIcon>("sparkles");

  // Album state
  const [guestPhotos, setGuestPhotos] = useState<GuestPhoto[]>([]);

  // Gravata state
  const [gravataList, setGravataList] = useState<GravataContribution[]>([]);
  const [gravataAtiva, setGravataAtiva] = useState(wedding.gravata_ativa !== false);
  const [gravataTitulo, setGravataTitulo] = useState(wedding.gravata_titulo || "Operação Lua de Mel — Gravata Digital");
  const [gravataDesc, setGravataDesc] = useState(wedding.gravata_descricao || "");
  const [gravataMeta, setGravataMeta] = useState(String(wedding.gravata_meta ?? 0));
  const [gravataValores, setGravataValores] = useState((wedding.gravata_valores_sugeridos ?? [25, 50, 100, 150, 200]).join(", "));
  const [albumAtivo, setAlbumAtivo] = useState(wedding.album_colaborativo_ativo !== false);
  const [telaoAtivo, setTelaoAtivo] = useState(wedding.telao_ativo !== false);

  // Monogram / Intro / Languages
  const [monoAtivo, setMonoAtivo] = useState(wedding.monograma_ativo !== false);
  const [monoIniciais, setMonoIniciais] = useState(wedding.monograma_iniciais || "");
  const [monoEstilo, setMonoEstilo] = useState<MonogramStyle>(wedding.monograma_estilo ?? "classico");
  const [introAtiva, setIntroAtiva] = useState(Boolean(wedding.intro_animada_ativa));
  const [introEstilo, setIntroEstilo] = useState<IntroStyle>(wedding.intro_estilo ?? "envelope");
  const [idiomaPadrao, setIdiomaPadrao] = useState<SiteLanguage>(wedding.idioma_padrao ?? "pt-BR");
  const [idiomasAtivos, setIdiomasAtivos] = useState<SiteLanguage[]>(
    wedding.idiomas_ativos?.length ? wedding.idiomas_ativos : ["pt-BR", "en", "es"]
  );

  async function loadAll() {
    const [tl, gp, gv] = await Promise.all([
      dataService.getTimelineItems(wedding.id),
      dataService.getGuestPhotos(wedding.id, true),
      dataService.getGravataContributions(wedding.id),
    ]);
    setTimeline(tl);
    setGuestPhotos(gp);
    setGravataList(gv);
  }

  useEffect(() => {
    void loadAll();
  }, [wedding.id]);

  function showMsg(msg: string) {
    setFeedback(msg);
    setTimeout(() => setFeedback(""), 3500);
  }

  // Timeline handlers
  async function handleAddTimeline(e: React.FormEvent) {
    e.preventDefault();
    if (!tlTitulo.trim()) return;
    await dataService.saveTimelineItem(wedding.id, {
      hora: tlHora.trim(),
      titulo: tlTitulo.trim(),
      local: tlLocal.trim(),
      descricao: tlDesc.trim(),
      icone: tlIcon,
      ordem: timeline.length + 1,
    });
    setTlTitulo("");
    setTlLocal("");
    setTlDesc("");
    await loadAll();
    showMsg("Momento adicionado à linha do tempo!");
  }

  async function handlePresetTimeline() {
    await dataService.applyPresetTimeline(wedding.id);
    await loadAll();
    showMsg("Roteiro padrão adicionado à linha do tempo!");
  }

  async function handleDeleteTimeline(id: string) {
    await dataService.deleteTimelineItem(id);
    await loadAll();
  }

  // Album handlers
  async function handlePhotoStatus(id: string, status: "aprovado" | "rejeitado") {
    await dataService.updateGuestPhotoStatus(id, status);
    await loadAll();
    showMsg(status === "aprovado" ? "Foto aprovada para o álbum e telão!" : "Foto rejeitada.");
  }

  async function handleDeletePhoto(photo: GuestPhoto) {
    await dataService.deleteGuestPhoto(photo);
    await loadAll();
    showMsg("Foto removida.");
  }

  async function handleToggleAlbum(active: boolean) {
    setAlbumAtivo(active);
    await dataService.updateWedding(wedding.id, { album_colaborativo_ativo: active });
    await refreshWedding();
    showMsg(active ? "Álbum colaborativo ativado." : "Álbum colaborativo desativado.");
  }

  // Gravata & Telão settings
  async function handleSaveGravataSettings(e: React.FormEvent) {
    e.preventDefault();
    const parsedVals = gravataValores
      .split(/[,;\s]+/)
      .map((s) => Number(s.replace(",", ".")))
      .filter((n) => Number.isFinite(n) && n > 0 && n <= 50000);
    await dataService.updateWedding(wedding.id, {
      gravata_ativa: gravataAtiva,
      gravata_titulo: gravataTitulo.trim() || "Operação Lua de Mel — Gravata Digital",
      gravata_descricao: gravataDesc.trim(),
      gravata_meta: Math.max(0, Number(gravataMeta) || 0),
      gravata_valores_sugeridos: parsedVals.length > 0 ? parsedVals : [25, 50, 100, 150, 200],
      telao_ativo: telaoAtivo,
    });
    await refreshWedding();
    showMsg("Configurações da Gravata Digital e Telão salvas!");
  }

  async function handleSaveIdentity(e: React.FormEvent) {
    e.preventDefault();
    const langs = idiomasAtivos.includes(idiomaPadrao) ? idiomasAtivos : [...idiomasAtivos, idiomaPadrao];
    await dataService.updateWedding(wedding.id, {
      monograma_ativo: monoAtivo,
      monograma_iniciais: monoIniciais.trim(),
      monograma_estilo: monoEstilo,
      intro_animada_ativa: introAtiva,
      intro_estilo: introEstilo,
      idioma_padrao: idiomaPadrao,
      idiomas_ativos: langs,
    });
    await refreshWedding();
    showMsg("Monograma, introdução animada e idiomas salvos!");
  }

  function handleDownloadMonogramSvg() {
    const svg = buildMonogramSvg({
      initials: deriveMonogramInitials(wedding.nome_1, wedding.nome_2, monoIniciais),
      style: monoEstilo,
      primaryColor: wedding.cores.primaria,
      bgColor: "#FAF8F5",
    });
    triggerTextDownload(`monograma-${wedding.slug}.svg`, svg, "image/svg+xml;charset=utf-8");
  }

  function toggleLang(code: SiteLanguage) {
    setIdiomasAtivos((prev) => {
      if (prev.includes(code)) {
        if (prev.length === 1) return prev;
        return prev.filter((c) => c !== code);
      }
      return [...prev, code];
    });
  }

  const totalStorageBytes = guestPhotos.reduce((acc, p) => acc + (p.tamanho_bytes || 0), 0);
  const pendingPhotos = guestPhotos.filter((p) => p.status === "pendente").length;
  const totalGravata = gravataList.reduce((acc, g) => acc + Number(g.valor || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-stone-900">Festa, Telão &amp; Personalização</h1>
          <p className="text-sm text-stone-500">
            Linha do tempo, álbum colaborativo, gravata digital via PIX, telão ao vivo, monograma e idiomas.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/casal/${wedding.slug}/telao`}
            target="_blank"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-stone-900 text-white text-xs font-medium hover:bg-stone-800"
          >
            <Tv className="w-3.5 h-3.5" />
            Abrir Telão ao Vivo
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {feedback && (
        <div className="px-4 py-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          {feedback}
        </div>
      )}

      {/* Abas */}
      <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-3">
        {(
          [
            { id: "timeline", label: "Linha do Tempo", icon: Clock },
            { id: "album", label: `Álbum Colaborativo${pendingPhotos > 0 ? ` (${pendingPhotos})` : ""}`, icon: Camera },
            { id: "gravata", label: "Gravata & Telão", icon: Scissors },
            { id: "identidade", label: "Monograma, Intro & Idiomas", icon: Sparkles },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium transition cursor-pointer ${
              tab === t.id
                ? "bg-[#B08D57] text-white"
                : "bg-white border border-stone-200 text-stone-600 hover:bg-stone-50"
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: LINHA DO TEMPO */}
      {tab === "timeline" && (
        <div className="space-y-6">
          <form onSubmit={handleAddTimeline} className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-stone-800">Adicionar momento ao cronograma</h2>
              <button
                type="button"
                onClick={handlePresetTimeline}
                className="text-xs font-medium text-[#B08D57] hover:underline cursor-pointer"
              >
                + Carregar roteiro pronto de casamento
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="time"
                value={tlHora}
                onChange={(e) => setTlHora(e.target.value)}
                className="px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Título (ex.: Cerimônia)"
                value={tlTitulo}
                onChange={(e) => setTlTitulo(e.target.value)}
                className="sm:col-span-2 px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
              <select
                value={tlIcon}
                onChange={(e) => setTlIcon(e.target.value as TimelineIcon)}
                className="px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
              >
                <option value="sparkles">Recepção / Brilho</option>
                <option value="heart">Cerimônia / Votos</option>
                <option value="camera">Fotos</option>
                <option value="wine">Coquetel / Brinde</option>
                <option value="utensils">Jantar / Buffet</option>
                <option value="cake">Bolo &amp; Doces</option>
                <option value="music">Pista / Música</option>
                <option value="clock">Horário Geral</option>
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Local (ex.: Pergolado Principal)"
                value={tlLocal}
                onChange={(e) => setTlLocal(e.target.value)}
                className="px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
              <input
                type="text"
                placeholder="Descrição curta (opcional)"
                value={tlDesc}
                onChange={(e) => setTlDesc(e.target.value)}
                className="px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#B08D57] text-white text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Adicionar momento
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <h3 className="text-sm font-semibold text-stone-700 mb-4">
              Momentos cadastrados ({timeline.length})
            </h3>
            {timeline.length === 0 ? (
              <p className="text-sm text-stone-500">Nenhum item ainda. Adicione acima ou carregue o roteiro pronto.</p>
            ) : (
              <div className="space-y-2.5">
                {timeline.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-stone-50 border border-stone-200/70">
                    <div>
                      <p className="text-sm font-semibold text-stone-800">
                        <span className="text-[#B08D57] mr-2">{item.hora}</span>
                        {item.titulo}
                      </p>
                      {(item.local || item.descricao) && (
                        <p className="text-xs text-stone-500 mt-0.5">
                          {[item.local, item.descricao].filter(Boolean).join(" • ")}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteTimeline(item.id)}
                      className="p-2 text-stone-400 hover:text-rose-600 cursor-pointer"
                      aria-label="Remover"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: ÁLBUM COLABORATIVO */}
      {tab === "album" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-stone-800">Álbum Colaborativo dos Convidados</h2>
              <p className="text-xs text-stone-500">
                {guestPhotos.length} fotos enviadas • Uso estimado: {formatFileSize(totalStorageBytes)} (compressão automática ativa).
              </p>
            </div>
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={albumAtivo}
                  onChange={(e) => void handleToggleAlbum(e.target.checked)}
                />
                Permitir envios
              </label>
              <Link
                to={`/casal/${wedding.slug}/album`}
                target="_blank"
                className="text-xs font-medium text-[#B08D57] hover:underline inline-flex items-center gap-1"
              >
                Ver página pública <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {guestPhotos.length === 0 ? (
            <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-sm text-stone-500">
              Nenhuma foto enviada pelos convidados ainda. Compartilhe o link do álbum ou exiba o QR Code no Telão!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {guestPhotos.map((photo) => (
                <div key={photo.id} className="bg-white rounded-2xl border border-stone-200 overflow-hidden flex flex-col">
                  <div className="aspect-[4/3] bg-stone-100 relative">
                    <img loading="lazy" decoding="async" src={photo.url} alt={photo.legenda} className="w-full h-full object-cover" />
                    <span
                      className={`absolute top-2 left-2 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                        photo.status === "aprovado"
                          ? "bg-emerald-100 text-emerald-800"
                          : photo.status === "rejeitado"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {photo.status}
                    </span>
                  </div>
                  <div className="p-3.5 flex-1 flex flex-col">
                    <p className="text-xs font-semibold text-stone-800">{photo.nome_convidado}</p>
                    {photo.legenda && <p className="text-xs text-stone-600 mt-0.5 flex-1">{photo.legenda}</p>}
                    <div className="flex gap-1.5 mt-3 pt-2 border-t border-stone-100">
                      {photo.status !== "aprovado" && (
                        <button
                          type="button"
                          onClick={() => handlePhotoStatus(photo.id, "aprovado")}
                          className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Aprovar
                        </button>
                      )}
                      {photo.status !== "rejeitado" && (
                        <button
                          type="button"
                          onClick={() => handlePhotoStatus(photo.id, "rejeitado")}
                          className="flex-1 py-1.5 rounded-lg bg-stone-100 text-stone-700 text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" /> Ocultar
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeletePhoto(photo)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                        aria-label="Excluir foto"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: GRAVATA & TELÃO */}
      {tab === "gravata" && (
        <div className="space-y-6">
          <form onSubmit={handleSaveGravataSettings} className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
            <h2 className="text-base font-semibold text-stone-800">Configurar Gravata Digital &amp; Telão</h2>
            <div className="flex flex-wrap gap-6">
              <label className="inline-flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
                <input type="checkbox" checked={gravataAtiva} onChange={(e) => setGravataAtiva(e.target.checked)} />
                Ativar página da Gravata Digital via PIX
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
                <input type="checkbox" checked={telaoAtivo} onChange={(e) => setTelaoAtivo(e.target.checked)} />
                Ativar Telão Interativo da Festa
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="DashboardPartyPage-b1" className="block text-xs font-medium text-stone-600 mb-1">Título da Gravata</label>
                <input id="DashboardPartyPage-b1"
                  type="text"
                  value={gravataTitulo}
                  onChange={(e) => setGravataTitulo(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
                />
              </div>
              <div>
                <label htmlFor="DashboardPartyPage-b2" className="block text-xs font-medium text-stone-600 mb-1">Meta (R$, opcional — 0 para ocultar)</label>
                <input id="DashboardPartyPage-b2"
                  type="number"
                  min={0}
                  value={gravataMeta}
                  onChange={(e) => setGravataMeta(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
                />
              </div>
            </div>
            <div>
              <label htmlFor="DashboardPartyPage-b3" className="block text-xs font-medium text-stone-600 mb-1">Descrição</label>
              <textarea id="DashboardPartyPage-b3"
                rows={2}
                value={gravataDesc}
                onChange={(e) => setGravataDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="DashboardPartyPage-b4" className="block text-xs font-medium text-stone-600 mb-1">Valores sugeridos (separados por vírgula)</label>
              <input id="DashboardPartyPage-b4"
                type="text"
                value={gravataValores}
                onChange={(e) => setGravataValores(e.target.value)}
                placeholder="25, 50, 100, 150, 200"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" className="px-5 py-2 rounded-full bg-[#B08D57] text-white text-xs font-medium cursor-pointer">
                Salvar configurações
              </button>
              <Link
                to={`/casal/${wedding.slug}/gravata`}
                target="_blank"
                className="text-xs font-medium text-[#B08D57] hover:underline inline-flex items-center gap-1"
              >
                Ver página da Gravata <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-stone-700">
                Participações na Gravata ({gravataList.length})
              </h3>
              <span className="text-sm font-bold text-[#B08D57]">{formatCurrency(totalGravata)}</span>
            </div>
            {gravataList.length === 0 ? (
              <p className="text-sm text-stone-500">Nenhuma contribuição registrada na gravata ainda.</p>
            ) : (
              <div className="space-y-2.5">
                {gravataList.map((g) => (
                  <div key={g.id} className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-stone-50 border border-stone-200/70">
                    <div>
                      <p className="text-sm font-semibold text-stone-800">
                        {g.nome_convidado} — <span className="text-[#B08D57]">{formatCurrency(g.valor)}</span>
                      </p>
                      {g.mensagem && <p className="text-xs text-stone-600">"{g.mensagem}"</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await dataService.updateGravataStatus(g.id, g.status === "confirmado" ? "informado" : "confirmado");
                          await loadAll();
                        }}
                        className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer ${
                          g.status === "confirmado"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {g.status === "confirmado" ? "Confirmado ✓" : "Marcar confirmado"}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await dataService.deleteGravataContribution(g.id);
                          await loadAll();
                        }}
                        className="p-1.5 text-stone-400 hover:text-rose-600 cursor-pointer"
                        aria-label="Excluir"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: MONOGRAMA, INTRO & IDIOMAS */}
      {tab === "identidade" && (
        <form onSubmit={handleSaveIdentity} className="space-y-6">
          <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-stone-800">Gerador de Monograma do Casal</h2>
                <p className="text-xs text-stone-500">Aparece no topo do site, na introdução animada, no telão e na recordação em PDF.</p>
              </div>
              <button
                type="button"
                onClick={handleDownloadMonogramSvg}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-stone-300 text-xs font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Baixar SVG
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-stone-200">
                <MonogramBadge
                  nome1={wedding.nome_1}
                  nome2={wedding.nome_2}
                  customInitials={monoIniciais}
                  style={monoEstilo}
                  primaryColor={wedding.cores.primaria}
                  size={120}
                />
              </div>
              <div className="flex-1 w-full space-y-3">
                <label className="inline-flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
                  <input type="checkbox" checked={monoAtivo} onChange={(e) => setMonoAtivo(e.target.checked)} />
                  Exibir monograma no site do casal
                </label>
                <div>
                  <label htmlFor="DashboardPartyPage-b5" className="block text-xs font-medium text-stone-600 mb-1">Iniciais personalizadas (opcional)</label>
                  <input id="DashboardPartyPage-b5"
                    type="text"
                    maxLength={9}
                    value={monoIniciais}
                    onChange={(e) => setMonoIniciais(e.target.value)}
                    placeholder={deriveMonogramInitials(wedding.nome_1, wedding.nome_2)}
                    className="w-full max-w-xs px-3 py-2 rounded-xl border border-stone-300 text-sm"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  {MONOGRAM_STYLES.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setMonoEstilo(st.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer ${
                        monoEstilo === st.id
                          ? "bg-[#B08D57] text-white border-[#B08D57]"
                          : "bg-white text-stone-700 border-stone-200"
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
            <h2 className="text-base font-semibold text-stone-800">Introdução Animada (Abertura do Convite)</h2>
            <label className="inline-flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
              <input type="checkbox" checked={introAtiva} onChange={(e) => setIntroAtiva(e.target.checked)} />
              Mostrar tela de abertura animada na primeira visita do convidado
            </label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "envelope", label: "Envelope / Zoom suave" },
                  { id: "cortina", label: "Cortina elegante" },
                  { id: "fade", label: "Fade romântico" },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setIntroEstilo(st.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer ${
                    introEstilo === st.id
                      ? "bg-[#B08D57] text-white border-[#B08D57]"
                      : "bg-white text-stone-700 border-stone-200"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
            <h2 className="text-base font-semibold text-stone-800 flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#B08D57]" />
              Tradução do Site do Casal (PT / EN / ES)
            </h2>
            <p className="text-xs text-stone-500">
              Traduz toda a navegação, botões, contagem, álbum, gravata e formulários do site do casal. Os textos livres escritos por vocês permanecem no idioma original.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="DashboardPartyPage-b6" className="block text-xs font-medium text-stone-600 mb-1">Idioma padrão</label>
                <select id="DashboardPartyPage-b6"
                  value={idiomaPadrao}
                  onChange={(e) => setIdiomaPadrao(e.target.value as SiteLanguage)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
                >
                  {SITE_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.flag} {l.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">Idiomas disponíveis no seletor</label>
                <div className="flex flex-wrap gap-3 pt-1.5">
                  {SITE_LANGUAGES.map((l) => (
                    <label key={l.code} className="inline-flex items-center gap-1.5 text-sm text-stone-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={idiomasAtivos.includes(l.code)}
                        onChange={() => toggleLang(l.code)}
                      />
                      {l.flag} {l.short}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="px-6 py-2.5 rounded-full bg-[#B08D57] text-white text-sm font-medium hover:opacity-90 cursor-pointer"
          >
            Salvar identidade e idiomas
          </button>
        </form>
      )}
    </div>
  );
}

import { READY_TEXTS } from "../../data/readyTexts";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  Film,
  Lock,
  Music,
  Plus,
  ShieldCheck,
  Trash2
} from "lucide-react";
import { useEffect, useState } from "react";
import { FONT_PAIRS, getThemePreset, THEMES } from "../../data/themes";
import { dataService } from "../../services";
import type {
  BuiltInPageKey,
  EventType,
  ExtraPage,
  FontPairId,
  PageNavConfig,
  ThemeId,
  WeddingEvent,
  WeddingVideo
} from "../../types/wedding";
import { compressImageFile } from "../../utils/image";
import { getNormalizedPagesConfig, movePageInConfig } from "../../utils/pagesConfig";
import { EVENT_TYPE_LABELS } from "../couple/CoupleEventsPage";
import { useDashboard } from "./DashboardLayout";

type SiteTab = "aparencia" | "textos" | "eventos" | "paginas" | "privacidade";

export function DashboardSitePage() {
  const { wedding, refreshWedding } = useDashboard();
  const [tab, setTab] = useState<SiteTab>("aparencia");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [error, setError] = useState("");

  // Basic & texts
  const [nome1, setNome1] = useState(wedding.nome_1);
  const [nome2, setNome2] = useState(wedding.nome_2);
  const [slug, setSlug] = useState(wedding.slug);
  const [data, setData] = useState(wedding.data);
  const [hora, setHora] = useState(wedding.hora);
  const [publicado, setPublicado] = useState(wedding.publicado);
  const [boasVindas, setBoasVindas] = useState(wedding.mensagem_boas_vindas);
  const [historiaTitulo, setHistoriaTitulo] = useState(wedding.historia_titulo);
  const [historiaTexto, setHistoriaTexto] = useState(wedding.historia_texto);
  const [dressTitulo, setDressTitulo] = useState(wedding.dress_code_titulo);
  const [dressTexto, setDressTexto] = useState(wedding.dress_code_texto);
  const [dicasTexto, setDicasTexto] = useState(wedding.dicas_texto);
  const [hospTexto, setHospTexto] = useState(wedding.hospedagem_texto);
  const [transmissaoAtiva, setTransmissaoAtiva] = useState(Boolean(wedding.transmissao_ativa));
  const [transmissaoTitulo, setTransmissaoTitulo] = useState(wedding.transmissao_titulo || "");
  const [transmissaoUrl, setTransmissaoUrl] = useState(wedding.transmissao_url || "");
  const [climaAtivo, setClimaAtivo] = useState(wedding.clima_ativo ?? true);
  const [climaCidade, setClimaCidade] = useState(wedding.clima_cidade || "");

  // Theme & media
  const [tema, setTema] = useState<ThemeId>(wedding.tema);
  const [primaria, setPrimaria] = useState(wedding.cores.primaria);
  const [fundo, setFundo] = useState(wedding.cores.fundo);
  const [textoCor, setTextoCor] = useState(wedding.cores.texto);
  const [fontPair, setFontPair] = useState<FontPairId>(wedding.fontes.par);
  const [capaUrl, setCapaUrl] = useState(wedding.capa_url);
  const [capaTipo, setCapaTipo] = useState<"foto" | "video">(wedding.capa_tipo);
  const [capaVideoUrl, setCapaVideoUrl] = useState(wedding.capa_video_url);
  const [slideshowAtivo, setSlideshowAtivo] = useState(wedding.slideshow_ativo);
  const [musicaUrl, setMusicaUrl] = useState(wedding.musica_url);
  const [musicaTitulo, setMusicaTitulo] = useState(wedding.musica_titulo);
  const [videos, setVideos] = useState<WeddingVideo[]>(wedding.videos ?? []);
  const [newVidTitulo, setNewVidTitulo] = useState("");
  const [newVidUrl, setNewVidUrl] = useState("");
  const [newVidDesc, setNewVidDesc] = useState("");

  // Events
  const [events, setEvents] = useState<WeddingEvent[]>([]);
  const [evTipo, setEvTipo] = useState<EventType>("cerimonia");
  const [evNome, setEvNome] = useState("");
  const [evData, setEvData] = useState(wedding.data);
  const [evHora, setEvHora] = useState(wedding.hora);
  const [evLocal, setEvLocal] = useState("");
  const [evEndereco, setEvEndereco] = useState("");
  const [evMapa, setEvMapa] = useState("");
  const [evDress, setEvDress] = useState("");

  // Pages config & extra pages
  const [pagesConfig, setPagesConfig] = useState<PageNavConfig[]>(() =>
    getNormalizedPagesConfig(wedding.paginas_config)
  );
  const [extraPages, setExtraPages] = useState<ExtraPage[]>([]);
  const [epTitulo, setEpTitulo] = useState("");
  const [epConteudo, setEpConteudo] = useState("");
  const [epImagem, setEpImagem] = useState("");

  // Password protection
  const [newPassword, setNewPassword] = useState("");
  const [pwStatus, setPwStatus] = useState("");

  useEffect(() => {
    Promise.all([
      dataService.getEvents(wedding.id),
      dataService.getExtraPages(wedding.id, false)
    ]).then(([evs, eps]) => {
      setEvents(evs);
      setExtraPages(eps);
    });
  }, [wedding.id]);

  function flashSaved(msg = "Alterações salvas!") {
    setSavedMsg(msg);
    setTimeout(() => setSavedMsg(""), 2500);
  }

  function handleSelectTheme(id: ThemeId) {
    const preset = getThemePreset(id);
    setTema(id);
    setPrimaria(preset.cores.primaria);
    setFundo(preset.cores.fundo);
    setTextoCor(preset.cores.texto);
    setFontPair(preset.fontes.par);
  }

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImageFile(file, 1600, 0.82);
    setCapaUrl(dataUrl);
  }

  async function handleSaveWedding(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const fonts = FONT_PAIRS[fontPair];
      await dataService.updateWedding(wedding.id, {
        nome_1: nome1.trim(),
        nome_2: nome2.trim(),
        slug: slug.trim(),
        data,
        hora,
        publicado,
        tema,
        cores: { primaria, fundo, texto: textoCor },
        fontes: { par: fontPair, titulo: fonts.titulo, corpo: fonts.corpo },
        capa_url: capaUrl.trim(),
        capa_tipo: capaTipo,
        capa_video_url: capaVideoUrl.trim(),
        slideshow_ativo: slideshowAtivo,
        musica_url: musicaUrl.trim(),
        musica_titulo: musicaTitulo.trim(),
        videos,
        paginas_config: pagesConfig,
        mensagem_boas_vindas: boasVindas,
        historia_titulo: historiaTitulo,
        historia_texto: historiaTexto,
        dress_code_titulo: dressTitulo,
        dress_code_texto: dressTexto,
        dicas_texto: dicasTexto,
        hospedagem_texto: hospTexto,
        transmissao_ativa: transmissaoAtiva,
        transmissao_titulo: transmissaoTitulo.trim(),
        transmissao_url: transmissaoUrl.trim(),
        clima_ativo: climaAtivo,
        clima_cidade: climaCidade.trim()
      });
      await refreshWedding();
      flashSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  function handleAddVideo(e: React.FormEvent) {
    e.preventDefault();
    if (!newVidTitulo.trim() || !newVidUrl.trim()) return;
    const item: WeddingVideo = {
      id: `vid-${Date.now()}`,
      titulo: newVidTitulo.trim(),
      url: newVidUrl.trim(),
      descricao: newVidDesc.trim()
    };
    setVideos((prev) => [...prev, item]);
    setNewVidTitulo("");
    setNewVidUrl("");
    setNewVidDesc("");
  }

  async function handleAddEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!evNome.trim() || !evLocal.trim()) return;
    await dataService.saveEvent(wedding.id, {
      tipo: evTipo,
      nome: evNome.trim(),
      data: evData || wedding.data,
      hora: evHora.trim(),
      local: evLocal.trim(),
      endereco: evEndereco.trim(),
      mapa_url: evMapa.trim(),
      dress_code: evDress.trim()
    });
    setEvNome("");
    setEvLocal("");
    setEvEndereco("");
    setEvMapa("");
    setEvDress("");
    setEvents(await dataService.getEvents(wedding.id));
    flashSaved("Evento adicionado!");
  }

  async function handleDeleteEvent(id: string) {
    if (!window.confirm("Remover este evento?")) return;
    await dataService.deleteEvent(id);
    setEvents(await dataService.getEvents(wedding.id));
  }

  function handleRenamePage(key: BuiltInPageKey, label: string) {
    setPagesConfig((prev) => prev.map((p) => (p.key === key ? { ...p, label } : p)));
  }

  function handleTogglePage(key: BuiltInPageKey) {
    if (key === "inicio") return;
    setPagesConfig((prev) => prev.map((p) => (p.key === key ? { ...p, visivel: !p.visivel } : p)));
  }

  async function handleAddExtraPage(e: React.FormEvent) {
    e.preventDefault();
    if (!epTitulo.trim()) return;
    setError("");
    try {
      await dataService.saveExtraPage(wedding.id, {
        slug: epTitulo.trim(),
        titulo: epTitulo.trim(),
        conteudo: epConteudo.trim(),
        imagem_url: epImagem.trim(),
        visivel: true,
        ordem: extraPages.length + 1
      });
      setEpTitulo("");
      setEpConteudo("");
      setEpImagem("");
      setExtraPages(await dataService.getExtraPages(wedding.id, false));
      flashSaved("Página extra criada!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao criar página.");
    }
  }

  async function handleToggleExtraPage(page: ExtraPage) {
    await dataService.saveExtraPage(wedding.id, { ...page, visivel: !page.visivel });
    setExtraPages(await dataService.getExtraPages(wedding.id, false));
  }

  async function handleDeleteExtraPage(id: string) {
    if (!window.confirm("Excluir esta página extra?")) return;
    await dataService.deleteExtraPage(id);
    setExtraPages(await dataService.getExtraPages(wedding.id, false));
  }

  async function handleSetPassword(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setPwStatus("");
    try {
      await dataService.setWeddingPassword(wedding.id, newPassword.trim());
      setNewPassword("");
      await refreshWedding();
      setPwStatus("Senha ativada com sucesso! O conteúdo agora exige senha no banco de dados.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao definir senha.");
    }
  }

  async function handleRemovePassword() {
    if (!window.confirm("Remover a senha e deixar o site aberto ao público?")) return;
    setError("");
    setPwStatus("");
    try {
      await dataService.setWeddingPassword(wedding.id, null);
      await refreshWedding();
      setPwStatus("Senha removida. O site agora está aberto para todos os visitantes.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao remover senha.");
    }
  }

  const tabs: { id: SiteTab; label: string }[] = [
    { id: "aparencia", label: "Aparência & Mídia" },
    { id: "textos", label: "Textos & História" },
    { id: "eventos", label: "Eventos & Pré-Casamento" },
    { id: "paginas", label: "Páginas & Menu" },
    { id: "privacidade", label: "Privacidade & Senha" }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif-display text-3xl font-semibold text-stone-900">
            Site, Temas &amp; Páginas
          </h1>
          <p className="text-sm text-stone-600">
            Personalize visual, capa, música, eventos, ordem do menu e senha do seu site.
          </p>
        </div>
        {savedMsg && (
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
            <Check className="w-3.5 h-3.5" />
            {savedMsg}
          </span>
        )}
      </div>

      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-full text-xs font-semibold transition ${
              tab === t.id
                ? "bg-[#B08D57] text-white"
                : "bg-white border border-stone-200 text-stone-700 hover:bg-stone-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: APARÊNCIA & MÍDIA */}
      {tab === "aparencia" && (
        <form onSubmit={handleSaveWedding} className="space-y-6">
          <div className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4">
            <h2 className="font-semibold text-stone-900">Escolha um dos 12 temas</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectTheme(t.id)}
                  className={`text-left rounded-2xl border p-3.5 transition ${
                    tema === t.id
                      ? "border-[#B08D57] ring-2 ring-[#B08D57]/30 bg-stone-50/50"
                      : "border-stone-200 hover:border-stone-300"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="w-4 h-4 rounded-full border border-stone-200" style={{ backgroundColor: t.cores.primaria }} />
                    <span className="w-4 h-4 rounded-full border border-stone-200" style={{ backgroundColor: t.cores.fundo }} />
                    <span className="w-4 h-4 rounded-full border border-stone-200" style={{ backgroundColor: t.cores.texto }} />
                    <span className="font-semibold text-xs text-stone-900 ml-1">{t.nome}</span>
                  </div>
                  <p className="text-[11px] text-stone-500 leading-snug">{t.descricao}</p>
                </button>
              ))}
            </div>

            <div className="grid sm:grid-cols-4 gap-4 pt-2">
              <div>
                <label htmlFor="DashboardSitePage-b1" className="block text-xs font-medium text-stone-700 mb-1">Cor principal</label>
                <input id="DashboardSitePage-b1" type="color" value={primaria} onChange={(e) => setPrimaria(e.target.value)} className="w-full h-10 rounded-lg border border-stone-300 cursor-pointer" />
              </div>
              <div>
                <label htmlFor="DashboardSitePage-b2" className="block text-xs font-medium text-stone-700 mb-1">Cor de fundo</label>
                <input id="DashboardSitePage-b2" type="color" value={fundo} onChange={(e) => setFundo(e.target.value)} className="w-full h-10 rounded-lg border border-stone-300 cursor-pointer" />
              </div>
              <div>
                <label htmlFor="DashboardSitePage-b3" className="block text-xs font-medium text-stone-700 mb-1">Cor do texto</label>
                <input id="DashboardSitePage-b3" type="color" value={textoCor} onChange={(e) => setTextoCor(e.target.value)} className="w-full h-10 rounded-lg border border-stone-300 cursor-pointer" />
              </div>
              <div>
                <label htmlFor="DashboardSitePage-b4" className="block text-xs font-medium text-stone-700 mb-1">Tipografia</label>
                <select id="DashboardSitePage-b4"
                  value={fontPair}
                  onChange={(e) => setFontPair(e.target.value as FontPairId)}
                  className="w-full h-10 rounded-xl border border-stone-300 px-2.5 text-xs bg-white"
                >
                  {Object.entries(FONT_PAIRS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Capa & Slideshow */}
          <div className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4">
            <h2 className="font-semibold text-stone-900">Capa (Foto ou Vídeo) &amp; Slideshow</h2>
            <div className="flex gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input type="radio" checked={capaTipo === "foto"} onChange={() => setCapaTipo("foto")} />
                Capa com Foto / Slideshow
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input type="radio" checked={capaTipo === "video"} onChange={() => setCapaTipo("video")} />
                Capa com Vídeo (YouTube, Vimeo ou MP4)
              </label>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="DashboardSitePage-b5" className="block text-xs font-medium text-stone-700 mb-1">URL da foto de capa</label>
                <input id="DashboardSitePage-b5"
                  type="url"
                  value={capaUrl.startsWith("data:") ? "" : capaUrl}
                  onChange={(e) => setCapaUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="DashboardSitePage-b6" className="block text-xs font-medium text-stone-700 mb-1">Ou enviar foto de capa</label>
                <input id="DashboardSitePage-b6"
                  type="file"
                  accept="image/*"
                  onChange={handleCoverUpload}
                  className="w-full text-xs text-stone-600 file:mr-3 file:py-2 file:px-3 file:rounded-full file:border-0 file:bg-stone-100"
                />
              </div>
            </div>

            {capaTipo === "video" && (
              <div>
                <label htmlFor="DashboardSitePage-1" className="block text-xs font-medium text-stone-700 mb-1">
                  Link do vídeo de capa (YouTube, Vimeo ou .mp4)
                </label>
                <input id="DashboardSitePage-1"
                  type="url"
                  value={capaVideoUrl}
                  onChange={(e) => setCapaVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                />
              </div>
            )}

            <label className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={slideshowAtivo}
                onChange={(e) => setSlideshowAtivo(e.target.checked)}
                className="rounded border-stone-300"
              />
              Ativar slideshow automático na capa usando as fotos da galeria
            </label>
          </div>

          {/* Música de fundo */}
          <div className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4">
            <h2 className="font-semibold text-stone-900 flex items-center gap-2">
              <Music className="w-4 h-4 text-[#B08D57]" />
              Música de fundo
            </h2>
            <p className="text-xs text-stone-500">
              Cole um link do Spotify (faixa ou playlist), YouTube ou um arquivo de áudio (.mp3). Um
              mini-player discreto aparecerá no site do casal.
            </p>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="DashboardSitePage-b7" className="block text-xs font-medium text-stone-700 mb-1">Título da música</label>
                <input id="DashboardSitePage-b7"
                  type="text"
                  value={musicaTitulo}
                  onChange={(e) => setMusicaTitulo(e.target.value)}
                  placeholder="Ex.: Nossa Música — Ed Sheeran"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="DashboardSitePage-b8" className="block text-xs font-medium text-stone-700 mb-1">URL da música</label>
                <input id="DashboardSitePage-b8"
                  type="url"
                  value={musicaUrl}
                  onChange={(e) => setMusicaUrl(e.target.value)}
                  placeholder="https://open.spotify.com/track/..."
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Vídeos do casal */}
          <div className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4">
            <h2 className="font-semibold text-stone-900 flex items-center gap-2">
              <Film className="w-4 h-4 text-[#B08D57]" />
              Vídeos na Galeria ({videos.length})
            </h2>
            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={newVidTitulo}
                onChange={(e) => setNewVidTitulo(e.target.value)}
                placeholder="Título do vídeo"
                className="rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
              <input
                type="url"
                value={newVidUrl}
                onChange={(e) => setNewVidUrl(e.target.value)}
                placeholder="Link YouTube, Vimeo ou MP4"
                className="rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newVidDesc}
                  onChange={(e) => setNewVidDesc(e.target.value)}
                  placeholder="Descrição (opcional)"
                  className="flex-1 rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
                <button aria-label="Adicionar"
                  type="button"
                  onClick={handleAddVideo}
                  className="px-3.5 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {videos.length > 0 && (
              <div className="space-y-2">
                {videos.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-stone-50 px-4 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-stone-900 truncate">{v.titulo}</p>
                      <p className="text-stone-500 truncate">{v.url}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setVideos((prev) => prev.filter((x) => x.id !== v.id))}
                      className="text-red-600 p-1"
                      aria-label="Remover vídeo"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 rounded-full bg-[#B08D57] text-white text-sm font-semibold hover:bg-[#997845] transition disabled:opacity-60"
          >
            {saving ? "Salvando..." : "Salvar aparência e mídia"}
          </button>
        </form>
      )}

      {/* TAB 2: TEXTOS & HISTÓRIA */}
      {tab === "textos" && (
        <form onSubmit={handleSaveWedding} className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="DashboardSitePage-b9" className="block text-xs font-medium text-stone-700 mb-1">Nome 1</label>
              <input id="DashboardSitePage-b9" type="text" required value={nome1} onChange={(e) => setNome1(e.target.value)} className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="DashboardSitePage-b10" className="block text-xs font-medium text-stone-700 mb-1">Nome 2</label>
              <input id="DashboardSitePage-b10" type="text" required value={nome2} onChange={(e) => setNome2(e.target.value)} className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="DashboardSitePage-b11" className="block text-xs font-medium text-stone-700 mb-1">Endereço (slug)</label>
              <input id="DashboardSitePage-b11" type="text" required value={slug} onChange={(e) => setSlug(e.target.value)} className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="DashboardSitePage-b12" className="block text-xs font-medium text-stone-700 mb-1">Data</label>
                <input id="DashboardSitePage-b12" type="date" required value={data} onChange={(e) => setData(e.target.value)} className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label htmlFor="DashboardSitePage-b13" className="block text-xs font-medium text-stone-700 mb-1">Horário</label>
                <input id="DashboardSitePage-b13" type="time" value={hora} onChange={(e) => setHora(e.target.value)} className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              </div>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
            <input type="checkbox" checked={publicado} onChange={(e) => setPublicado(e.target.checked)} />
            Site publicado (visível para convidados)
          </label>

          <div>
            <label htmlFor="boas-vindas" className="block text-xs font-medium text-stone-700 mb-1">Mensagem de boas-vindas</label>
            <textarea id="boas-vindas" rows={3} value={boasVindas} onChange={(e) => setBoasVindas(e.target.value)} className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm" />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {READY_TEXTS.filter((t) => t.categoria === "boas_vindas").map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setBoasVindas(tpl.texto)}
                  className="px-2.5 py-1 rounded-full bg-stone-100 hover:bg-[#B08D57]/15 text-[11px] text-stone-700"
                >
                  Modelo: {tpl.titulo}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="DashboardSitePage-b14" className="block text-xs font-medium text-stone-700 mb-1">Título da História</label>
            <input id="DashboardSitePage-b14" type="text" value={historiaTitulo} onChange={(e) => setHistoriaTitulo(e.target.value)} className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm" />
          </div>

          <div>
            <label htmlFor="DashboardSitePage-b15" className="block text-xs font-medium text-stone-700 mb-1">Texto da História</label>
            <textarea id="DashboardSitePage-b15" rows={5} value={historiaTexto} onChange={(e) => setHistoriaTexto(e.target.value)} className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm" />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {READY_TEXTS.filter((t) => t.categoria === "historia").map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setHistoriaTexto(tpl.texto)}
                  className="px-2.5 py-1 rounded-full bg-stone-100 hover:bg-[#B08D57]/15 text-[11px] text-stone-700"
                >
                  Modelo: {tpl.titulo}
                </button>
              ))}
            </div>

            {/* Transmissão ao vivo & Previsão do tempo */}
            <div className="mt-6 pt-6 border-t border-stone-200 grid sm:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-stone-50 border border-stone-200 p-4 space-y-3">
                <label className="flex items-center gap-2 text-xs font-semibold text-stone-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={transmissaoAtiva}
                    onChange={(e) => setTransmissaoAtiva(e.target.checked)}
                    className="rounded accent-[#B08D57]"
                  />
                  Ativar Transmissão ao Vivo (YouTube)
                </label>
                <input
                  type="text"
                  value={transmissaoTitulo}
                  onChange={(e) => setTransmissaoTitulo(e.target.value)}
                  placeholder="Título (ex.: Assista nossa cerimônia ao vivo)"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs"
                />
                <input
                  type="url"
                  value={transmissaoUrl}
                  onChange={(e) => setTransmissaoUrl(e.target.value)}
                  placeholder="Link da live no YouTube ou Vimeo"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs"
                />
              </div>

              <div className="rounded-2xl bg-stone-50 border border-stone-200 p-4 space-y-3">
                <label className="flex items-center gap-2 text-xs font-semibold text-stone-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={climaAtivo}
                    onChange={(e) => setClimaAtivo(e.target.checked)}
                    className="rounded accent-[#B08D57]"
                  />
                  Exibir Previsão do Tempo (Open-Meteo grátis)
                </label>
                <input
                  type="text"
                  value={climaCidade}
                  onChange={(e) => setClimaCidade(e.target.value)}
                  placeholder="Cidade do casamento (ex.: Fortaleza, São Paulo)"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs"
                />
                <p className="text-[11px] text-stone-500">
                  Mostra previsão exata até 15 dias antes e média climática histórica para datas mais distantes.
                </p>
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="DashboardSitePage-b16" className="block text-xs font-medium text-stone-700 mb-1">Dress Code (título)</label>
              <input id="DashboardSitePage-b16" type="text" value={dressTitulo} onChange={(e) => setDressTitulo(e.target.value)} className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="DashboardSitePage-b17" className="block text-xs font-medium text-stone-700 mb-1">Dress Code (descrição)</label>
              <textarea id="DashboardSitePage-b17" rows={2} value={dressTexto} onChange={(e) => setDressTexto(e.target.value)} className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="DashboardSitePage-b18" className="block text-xs font-medium text-stone-700 mb-1">Dicas aos convidados</label>
              <textarea id="DashboardSitePage-b18" rows={3} value={dicasTexto} onChange={(e) => setDicasTexto(e.target.value)} className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="DashboardSitePage-b19" className="block text-xs font-medium text-stone-700 mb-1">Hospedagem</label>
              <textarea id="DashboardSitePage-b19" rows={3} value={hospTexto} onChange={(e) => setHospTexto(e.target.value)} className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm" />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 rounded-full bg-[#B08D57] text-white text-sm font-semibold hover:bg-[#997845] transition"
          >
            {saving ? "Salvando..." : "Salvar textos"}
          </button>
        </form>
      )}

      {/* TAB 3: EVENTOS & PRÉ-CASAMENTO */}
      {tab === "eventos" && (
        <div className="space-y-6">
          <form onSubmit={handleAddEvent} className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4">
            <h2 className="font-semibold text-stone-900">Adicionar evento (Cerimônia, Festa, Chá de Panela, Chá Bar...)</h2>
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="DashboardSitePage-b20" className="block text-xs font-medium text-stone-700 mb-1">Tipo</label>
                <select id="DashboardSitePage-b20"
                  value={evTipo}
                  onChange={(e) => setEvTipo(e.target.value as EventType)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
                >
                  {Object.entries(EVENT_TYPE_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="DashboardSitePage-b21" className="block text-xs font-medium text-stone-700 mb-1">Nome do evento *</label>
                <input id="DashboardSitePage-b21" type="text" required value={evNome} onChange={(e) => setEvNome(e.target.value)} placeholder="Ex.: Chá Bar dos Noivos" className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="DashboardSitePage-b22" className="block text-xs font-medium text-stone-700 mb-1">Data</label>
                  <input id="DashboardSitePage-b22" type="date" value={evData} onChange={(e) => setEvData(e.target.value)} className="w-full rounded-xl border border-stone-300 px-2.5 py-2 text-sm" />
                </div>
                <div>
                  <label htmlFor="DashboardSitePage-b23" className="block text-xs font-medium text-stone-700 mb-1">Hora</label>
                  <input id="DashboardSitePage-b23" type="time" value={evHora} onChange={(e) => setEvHora(e.target.value)} className="w-full rounded-xl border border-stone-300 px-2.5 py-2 text-sm" />
                </div>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <input type="text" required value={evLocal} onChange={(e) => setEvLocal(e.target.value)} placeholder="Nome do local *" className="rounded-xl border border-stone-300 px-3.5 py-2 text-sm" />
              <input type="text" value={evEndereco} onChange={(e) => setEvEndereco(e.target.value)} placeholder="Endereço completo" className="rounded-xl border border-stone-300 px-3.5 py-2 text-sm" />
              <input type="url" value={evMapa} onChange={(e) => setEvMapa(e.target.value)} placeholder="Link do Google Maps (opcional)" className="rounded-xl border border-stone-300 px-3.5 py-2 text-sm" />
              <input type="text" value={evDress} onChange={(e) => setEvDress(e.target.value)} placeholder="Traje sugerido (opcional)" className="rounded-xl border border-stone-300 px-3.5 py-2 text-sm" />
            </div>
            <button type="submit" className="px-5 py-2.5 rounded-full bg-[#B08D57] text-white text-xs font-semibold hover:bg-[#997845] transition">
              Adicionar evento
            </button>
          </form>

          <div className="space-y-3">
            {events.map((ev) => (
              <div key={ev.id} className="rounded-2xl bg-white border border-stone-200 p-4 flex items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#B08D57]">
                    {EVENT_TYPE_LABELS[ev.tipo] ?? ev.tipo}
                  </span>
                  <h3 className="font-semibold text-stone-900 text-sm">{ev.nome}</h3>
                  <p className="text-xs text-stone-500">
                    {ev.data} {ev.hora ? `• ${ev.hora}` : ""} • {ev.local}
                  </p>
                </div>
                <button type="button" onClick={() => handleDeleteEvent(ev.id)} className="text-red-600 p-1.5" aria-label="Remover evento">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: PÁGINAS & MENU */}
      {tab === "paginas" && (
        <div className="space-y-6">
          <div className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4">
            <h2 className="font-semibold text-stone-900">Ordenar, renomear e ocultar páginas do menu</h2>
            <div className="space-y-2">
              {pagesConfig.map((p, idx) => (
                <div key={p.key} className="flex items-center gap-2 rounded-2xl border border-stone-200 px-3 py-2 bg-stone-50/50">
                  <div className="flex flex-col">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => setPagesConfig((prev) => movePageInConfig(prev, p.key, "up"))}
                      className="p-0.5 text-stone-500 hover:text-stone-900 disabled:opacity-30"
                      aria-label="Mover para cima"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === pagesConfig.length - 1}
                      onClick={() => setPagesConfig((prev) => movePageInConfig(prev, p.key, "down"))}
                      className="p-0.5 text-stone-500 hover:text-stone-900 disabled:opacity-30"
                      aria-label="Mover para baixo"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={p.label}
                    onChange={(e) => handleRenamePage(p.key, e.target.value)}
                    className="flex-1 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-sm"
                  />
                  <button
                    type="button"
                    disabled={p.key === "inicio"}
                    onClick={() => handleTogglePage(p.key)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium ${
                      p.visivel ? "bg-emerald-50 text-emerald-700" : "bg-stone-200 text-stone-600"
                    } disabled:opacity-50`}
                  >
                    {p.visivel ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    {p.visivel ? "Visível" : "Oculta"}
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => handleSaveWedding()}
              disabled={saving}
              className="px-5 py-2.5 rounded-full bg-[#B08D57] text-white text-xs font-semibold hover:bg-[#997845] transition"
            >
              {saving ? "Salvando..." : "Salvar ordem e nomes do menu"}
            </button>
          </div>

          {/* Páginas Extras */}
          <form onSubmit={handleAddExtraPage} className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4">
            <h2 className="font-semibold text-stone-900">Criar página extra personalizada</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={epTitulo}
                onChange={(e) => setEpTitulo(e.target.value)}
                placeholder="Título (ex.: Dicas de Viagem, Roteiro)"
                className="rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
              />
              <input
                type="url"
                value={epImagem}
                onChange={(e) => setEpImagem(e.target.value)}
                placeholder="URL da imagem de destaque (opcional)"
                className="rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
              />
            </div>
            <textarea
              rows={4}
              value={epConteudo}
              onChange={(e) => setEpConteudo(e.target.value)}
              placeholder="Escreva o conteúdo da página..."
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
            />
            <button type="submit" className="px-5 py-2.5 rounded-full bg-stone-900 text-white text-xs font-semibold">
              Criar página extra
            </button>
          </form>

          {extraPages.length > 0 && (
            <div className="space-y-2">
              {extraPages.map((ep) => (
                <div key={ep.id} className="rounded-2xl bg-white border border-stone-200 p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-sm text-stone-900">{ep.titulo}</p>
                    <p className="text-xs text-stone-500">/casal/{wedding.slug}/pagina/{ep.slug}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleExtraPage(ep)}
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        ep.visivel ? "bg-emerald-50 text-emerald-700" : "bg-stone-200 text-stone-600"
                      }`}
                    >
                      {ep.visivel ? "Visível" : "Oculta"}
                    </button>
                    <button aria-label="Excluir" type="button" onClick={() => handleDeleteExtraPage(ep.id)} className="text-red-600 p-1">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: PRIVACIDADE & SENHA */}
      {tab === "privacidade" && (
        <div className="rounded-3xl bg-white border border-stone-200 p-6 space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#B08D57]/15 text-[#B08D57] flex items-center justify-center shrink-0">
              {wedding.protegido_senha ? <ShieldCheck className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="font-semibold text-stone-900 text-base">
                Proteção por senha{" "}
                <span
                  className={`ml-2 px-2.5 py-0.5 rounded-full text-[11px] ${
                    wedding.protegido_senha ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-600"
                  }`}
                >
                  {wedding.protegido_senha ? "Ativa" : "Desativada"}
                </span>
              </h2>
              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                Quando ativada, todas as fotos, eventos, presentes, história e recados ficam bloqueados no
                servidor (RLS + hash seguro). Somente convidados com a senha conseguem visualizar o site.
              </p>
            </div>
          </div>

          {pwStatus && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-800">
              {pwStatus}
            </div>
          )}

          <form onSubmit={handleSetPassword} className="flex flex-col sm:flex-row gap-3">
            <input
              type="password"
              minLength={4}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={wedding.protegido_senha ? "Nova senha (mín. 4 caracteres)" : "Defina uma senha (mín. 4 caracteres)"}
              className="flex-1 rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-full bg-[#B08D57] text-white text-xs font-semibold hover:bg-[#997845] transition"
            >
              {wedding.protegido_senha ? "Alterar senha" : "Ativar senha"}
            </button>
          </form>

          {wedding.protegido_senha && (
            <button
              type="button"
              onClick={handleRemovePassword}
              className="text-xs text-red-600 hover:underline font-medium"
            >
              Remover senha e deixar o site público
            </button>
          )}
        </div>
      )}
    </div>
  );
}

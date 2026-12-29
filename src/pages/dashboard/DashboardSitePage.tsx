import { CheckCircle2, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { COLOR_SWATCHES, FONT_PAIRS, getThemePreset, THEME_PRESETS } from "../../data/themes";
import { dataService } from "../../services";
import type { EventType, FontPairId, ThemeId, WeddingEvent } from "../../types/wedding";
import { slugify } from "../../utils/format";
import { compressImageFile } from "../../utils/image";
import { useDashboard } from "./DashboardLayout";

export function DashboardSitePage() {
  const { wedding, refreshWedding } = useDashboard();

  const [nome1, setNome1] = useState(wedding.nome_1);
  const [nome2, setNome2] = useState(wedding.nome_2);
  const [slug, setSlug] = useState(wedding.slug);
  const [data, setData] = useState(wedding.data);
  const [hora, setHora] = useState(wedding.hora);
  const [publicado, setPublicado] = useState(wedding.publicado);
  const [tema, setTema] = useState<ThemeId>(wedding.tema);
  const [corPrimaria, setCorPrimaria] = useState(wedding.cores.primaria);
  const [corFundo, setCorFundo] = useState(wedding.cores.fundo);
  const [corTexto, setCorTexto] = useState(wedding.cores.texto);
  const [fontPair, setFontPair] = useState<FontPairId>(wedding.fontes.par);
  const [capaUrl, setCapaUrl] = useState(wedding.capa_url);
  const [boasVindas, setBoasVindas] = useState(wedding.mensagem_boas_vindas);
  const [historiaTitulo, setHistoriaTitulo] = useState(wedding.historia_titulo);
  const [historiaTexto, setHistoriaTexto] = useState(wedding.historia_texto);
  const [dressCodeTitulo, setDressCodeTitulo] = useState(wedding.dress_code_titulo);
  const [dressCodeTexto, setDressCodeTexto] = useState(wedding.dress_code_texto);
  const [dicasTexto, setDicasTexto] = useState(wedding.dicas_texto);
  const [hospedagemTexto, setHospedagemTexto] = useState(wedding.hospedagem_texto);

  const [events, setEvents] = useState<WeddingEvent[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState("");

  // New event state
  const [evTipo, setEvTipo] = useState<EventType>("cerimonia");
  const [evNome, setEvNome] = useState("");
  const [evHora, setEvHora] = useState(wedding.hora || "17:00");
  const [evLocal, setEvLocal] = useState("");
  const [evEndereco, setEvEndereco] = useState("");
  const [evMapaUrl, setEvMapaUrl] = useState("");

  useEffect(() => {
    dataService.getEvents(wedding.id).then(setEvents);
  }, [wedding.id]);

  function applyThemePreset(id: ThemeId) {
    const preset = getThemePreset(id);
    setTema(id);
    setCorPrimaria(preset.cores.primaria);
    setCorFundo(preset.cores.fundo);
    setCorTexto(preset.cores.texto);
    setFontPair(preset.fontes.par);
  }

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 1400, 0.8);
      setCapaUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao processar foto de capa.");
    }
  }

  async function handleSaveSite(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    setSavedNotice(false);
    try {
      const fonts = FONT_PAIRS[fontPair] ?? FONT_PAIRS["playfair-lato"];
      await dataService.updateWedding(wedding.id, {
        nome_1: nome1.trim(),
        nome_2: nome2.trim(),
        slug: slugify(slug),
        data,
        hora,
        publicado,
        tema,
        cores: { primaria: corPrimaria, fundo: corFundo, texto: corTexto },
        fontes: { par: fonts.id, titulo: fonts.titulo, corpo: fonts.corpo },
        capa_url: capaUrl.trim(),
        mensagem_boas_vindas: boasVindas,
        historia_titulo: historiaTitulo,
        historia_texto: historiaTexto,
        dress_code_titulo: dressCodeTitulo,
        dress_code_texto: dressCodeTexto,
        dicas_texto: dicasTexto,
        hospedagem_texto: hospedagemTexto
      });
      await refreshWedding();
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar alterações.");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!evNome.trim() || !evLocal.trim()) return;
    const saved = await dataService.saveEvent({
      casamento_id: wedding.id,
      tipo: evTipo,
      nome: evNome.trim(),
      data,
      hora: evHora,
      local: evLocal.trim(),
      endereco: evEndereco.trim(),
      mapa_url: evMapaUrl.trim(),
      dress_code: dressCodeTitulo
    });
    setEvents((prev) => [...prev, saved]);
    setEvNome("");
    setEvLocal("");
    setEvEndereco("");
    setEvMapaUrl("");
  }

  async function handleDeleteEvent(id: string) {
    await dataService.deleteEvent(id);
    setEvents((prev) => prev.filter((e) => e.id !== id));
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif-display text-3xl font-semibold text-stone-900">
          Site, Temas &amp; Evento
        </h1>
        <p className="text-sm text-stone-600 mt-1">
          Personalize a aparência, textos, história e endereços do seu casamento.
        </p>
      </div>

      <form onSubmit={handleSaveSite} className="space-y-6">
        {/* Basic Info */}
        <section className="rounded-3xl bg-white border border-stone-200/80 p-6 space-y-4">
          <h2 className="font-serif-display text-xl font-semibold">Dados principais</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Nome 1</label>
              <input
                type="text"
                required
                value={nome1}
                onChange={(e) => setNome1(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Nome 2</label>
              <input
                type="text"
                required
                value={nome2}
                onChange={(e) => setNome2(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Endereço (slug)</label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(slugify(e.target.value))}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">Data</label>
                <input
                  type="date"
                  required
                  value={data}
                  onChange={(e) => setData(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">Horário</label>
                <input
                  type="time"
                  value={hora}
                  onChange={(e) => setHora(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={publicado}
              onChange={(e) => setPublicado(e.target.checked)}
              className="rounded border-stone-300"
            />
            Site publicado e visível na busca de casais
          </label>
        </section>

        {/* Theme & Appearance */}
        <section className="rounded-3xl bg-white border border-stone-200/80 p-6 space-y-5">
          <h2 className="font-serif-display text-xl font-semibold">Tema, Cores &amp; Fontes</h2>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {THEME_PRESETS.map((t) => (
              <button
                type="button"
                key={t.id}
                onClick={() => applyThemePreset(t.id)}
                className={`rounded-2xl border p-3 text-left transition cursor-pointer ${
                  tema === t.id
                    ? "border-stone-900 ring-2 ring-stone-900/15"
                    : "border-stone-200 hover:border-stone-400"
                }`}
                style={{ backgroundColor: t.cores.fundo, color: t.cores.texto }}
              >
                <span
                  className="block w-full h-2.5 rounded-full mb-2"
                  style={{ backgroundColor: t.cores.primaria }}
                />
                <span className="block text-xs font-semibold">{t.nome}</span>
              </button>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-2">
                Cor de destaque personalizada
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {COLOR_SWATCHES.map((hex) => (
                  <button
                    type="button"
                    key={hex}
                    onClick={() => setCorPrimaria(hex)}
                    className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                      corPrimaria.toLowerCase() === hex.toLowerCase()
                        ? "border-stone-900 scale-110"
                        : "border-white shadow-xs"
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Selecionar cor ${hex}`}
                  />
                ))}
                <input
                  type="color"
                  value={corPrimaria}
                  onChange={(e) => setCorPrimaria(e.target.value)}
                  className="w-8 h-8 rounded cursor-pointer border-0"
                  title="Escolher outra cor"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 mb-2">
                Combinação de fontes
              </label>
              <select
                value={fontPair}
                onChange={(e) => setFontPair(e.target.value as FontPairId)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm bg-white"
              >
                {Object.values(FONT_PAIRS).map((fp) => (
                  <option key={fp.id} value={fp.id}>
                    {fp.nome}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                URL da foto de capa
              </label>
              <input
                type="url"
                value={capaUrl.startsWith("data:") ? "" : capaUrl}
                onChange={(e) => setCapaUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Ou enviar foto do dispositivo
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleCoverUpload}
                className="w-full text-xs text-stone-600 file:mr-3 file:py-2 file:px-3 file:rounded-full file:border-0 file:bg-stone-100 file:text-stone-800 file:font-medium cursor-pointer"
              />
            </div>
          </div>
        </section>

        {/* Texts */}
        <section className="rounded-3xl bg-white border border-stone-200/80 p-6 space-y-4">
          <h2 className="font-serif-display text-xl font-semibold">História, Dress Code &amp; Dicas</h2>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              Mensagem de boas-vindas (capa)
            </label>
            <textarea
              rows={2}
              value={boasVindas}
              onChange={(e) => setBoasVindas(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              Título da Nossa História
            </label>
            <input
              type="text"
              value={historiaTitulo}
              onChange={(e) => setHistoriaTitulo(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              Texto da Nossa História
            </label>
            <textarea
              rows={4}
              value={historiaTexto}
              onChange={(e) => setHistoriaTexto(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Dress Code (título)
              </label>
              <input
                type="text"
                value={dressCodeTitulo}
                onChange={(e) => setDressCodeTitulo(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Dress Code (orientações)
              </label>
              <textarea
                rows={2}
                value={dressCodeTexto}
                onChange={(e) => setDressCodeTexto(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Dicas importantes</label>
              <textarea
                rows={3}
                value={dicasTexto}
                onChange={(e) => setDicasTexto(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Hospedagem</label>
              <textarea
                rows={3}
                value={hospedagemTexto}
                onChange={(e) => setHospedagemTexto(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex items-center gap-4 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-full bg-[#B08D57] hover:bg-[#997845] text-white text-sm font-medium cursor-pointer disabled:opacity-60"
            >
              {saving ? "Salvando..." : "Salvar alterações do site"}
            </button>
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-sm text-emerald-700 font-medium">
                <CheckCircle2 className="w-4 h-4" /> Alterações salvas!
              </span>
            )}
          </div>
        </section>
      </form>

      {/* Events Manager */}
      <section className="rounded-3xl bg-white border border-stone-200/80 p-6 space-y-5">
        <h2 className="font-serif-display text-xl font-semibold">Cerimônia &amp; Festa</h2>

        {events.length > 0 && (
          <div className="space-y-3">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="rounded-2xl border border-stone-200 p-4 flex items-start justify-between gap-4 bg-stone-50/70"
              >
                <div className="text-sm space-y-0.5">
                  <p className="font-semibold text-stone-900">
                    {ev.nome}{" "}
                    <span className="text-xs font-normal text-stone-500">
                      ({ev.tipo === "cerimonia" ? "Cerimônia" : "Festa"} • {ev.hora})
                    </span>
                  </p>
                  <p className="text-stone-700">{ev.local}</p>
                  <p className="text-xs text-stone-500">{ev.endereco}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteEvent(ev.id)}
                  className="p-2 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                  aria-label="Remover evento"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleAddEvent} className="pt-3 border-t border-stone-200 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
            Adicionar local de cerimônia ou festa
          </p>
          <div className="grid sm:grid-cols-3 gap-3">
            <select
              value={evTipo}
              onChange={(e) => setEvTipo(e.target.value as EventType)}
              className="rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
            >
              <option value="cerimonia">Cerimônia</option>
              <option value="festa">Recepção / Festa</option>
            </select>
            <input
              type="text"
              required
              value={evNome}
              onChange={(e) => setEvNome(e.target.value)}
              placeholder="Nome (ex.: Cerimônia Religiosa)"
              className="rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
            <input
              type="time"
              value={evHora}
              onChange={(e) => setEvHora(e.target.value)}
              className="rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={evLocal}
              onChange={(e) => setEvLocal(e.target.value)}
              placeholder="Nome do espaço / igreja"
              className="rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={evEndereco}
              onChange={(e) => setEvEndereco(e.target.value)}
              placeholder="Endereço completo"
              className="rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="url"
              value={evMapaUrl}
              onChange={(e) => setEvMapaUrl(e.target.value)}
              placeholder="Link do Google Maps (opcional)"
              className="flex-1 rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-full bg-stone-900 text-white text-sm font-medium cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Adicionar evento
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

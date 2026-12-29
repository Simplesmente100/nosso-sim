import { EmptyState } from "../../components/EmptyState";
import type { GiftType } from "../../types/wedding";
import { CheckCircle2, ExternalLink, Mail, MessageCircle, Plus, QrCode, ShoppingBag, Sparkles, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { PRESET_GIFT_LISTS } from "../../data/presetGifts";
import { dataService } from "../../services";
import type { ExternalStore, GiftContribution, GiftItem } from "../../types/wedding";
import { formatCurrency } from "../../utils/format";
import { useDashboard } from "./DashboardLayout";

export function DashboardGiftsPage() {
  const { wedding, refreshWedding } = useDashboard();

  // PIX settings
  const [chavePix, setChavePix] = useState(wedding.chave_pix);
  const [nomeRecebedor, setNomeRecebedor] = useState(wedding.nome_recebedor_pix);
  const [cidadePix, setCidadePix] = useState(wedding.cidade_pix);
  const [pixSaved, setPixSaved] = useState(false);

  // Gifts, contributions & external stores
  const [gifts, setGifts] = useState<GiftItem[]>([]);
  const [contributions, setContributions] = useState<GiftContribution[]>([]);
  const [stores, setStores] = useState<ExternalStore[]>([]);
  const [tab, setTab] = useState<"lista" | "contribuicoes" | "lojas">("lista");

  // New custom gift
  const [gLista, setGLista] = useState("Personalizada");
  const [gNome, setGNome] = useState("");
  const [gDesc, setGDesc] = useState("");
  const [gValor, setGValor] = useState("150");
  const [gCotas, setGCotas] = useState("1");
  const [gTipo, setGTipo] = useState<GiftType>("padrao");
  const [gImagem, setGImagem] = useState("");

  // Manual contribution
  const [mConvidado, setMConvidado] = useState("");
  const [mPresente, setMPresente] = useState("Presente em PIX");
  const [mValor, setMValor] = useState("200");
  const [mContato, setMContato] = useState("");
  const [mMensagem, setMMensagem] = useState("");

  // New external store
  const [sNome, setSNome] = useState("");
  const [sUrl, setSUrl] = useState("");
  const [sDesc, setSDesc] = useState("");

  async function loadAll() {
    const [g, c, s] = await Promise.all([
      dataService.getGifts(wedding.id),
      dataService.getContributions(wedding.id),
      dataService.getExternalStores(wedding.id)
    ]);
    setGifts(g);
    setContributions(c);
    setStores(s);
  }

  useEffect(() => {
    loadAll();
  }, [wedding.id]);

  async function handleSavePix(e: React.FormEvent) {
    e.preventDefault();
    await dataService.updateWedding(wedding.id, {
      chave_pix: chavePix.trim(),
      nome_recebedor_pix: nomeRecebedor.trim(),
      cidade_pix: cidadePix.trim()
    });
    await refreshWedding();
    setPixSaved(true);
    setTimeout(() => setPixSaved(false), 2500);
  }

  async function handleImportPreset(key: string) {
    await dataService.addPresetGifts(wedding.id, key);
    await loadAll();
  }

  async function handleAddGift(e: React.FormEvent) {
    e.preventDefault();
    if (!gNome.trim()) return;
    await dataService.saveGift(wedding.id, {
      lista: gLista.trim() || "Personalizada",
      nome: gNome.trim(),
      descricao: gDesc.trim(),
      imagem: gImagem.trim(),
      valor: Math.max(1, Number(gValor) || 100),
      cotas_total: Math.max(1, Number(gCotas) || 1),
      cotas_vendidas: 0,
      ordem: gifts.length + 1,
      tipo_presente: gTipo,
      permite_valor_extra: true
    });
    setGNome("");
    setGDesc("");
    setGImagem("");
    setGTipo("padrao");
    await loadAll();
  }

  async function handleDeleteGift(id: string) {
    if (!window.confirm("Remover este presente da lista?")) return;
    await dataService.deleteGift(id);
    await loadAll();
  }

  async function handleAddManualContribution(e: React.FormEvent) {
    e.preventDefault();
    if (!mConvidado.trim()) return;
    await dataService.addManualContribution({
      casamento_id: wedding.id,
      presente_id: null,
      nome_presente: mPresente.trim() || "Presente em PIX",
      nome_convidado: mConvidado.trim(),
      valor: Math.max(0, Number(mValor) || 0),
      cotas: 1,
      mensagem: mMensagem.trim(),
      contato_convidado: mContato.trim(),
      status: "confirmado"
    });
    setMConvidado("");
    setMContato("");
    setMMensagem("");
    await loadAll();
  }

  async function handleToggleContribution(c: GiftContribution) {
    const next = c.status === "confirmado" ? "informado" : "confirmado";
    await dataService.updateContributionStatus(c.id, next);
    await loadAll();
  }

  async function handleToggleThanked(c: GiftContribution) {
    await dataService.markContributionThanked(c.id, !c.agradecido_em);
    await loadAll();
  }

  async function handleAddStore(e: React.FormEvent) {
    e.preventDefault();
    if (!sNome.trim() || !sUrl.trim()) return;
    await dataService.saveExternalStore(wedding.id, {
      nome_loja: sNome.trim(),
      url: sUrl.trim(),
      descricao: sDesc.trim(),
      ordem: stores.length + 1
    });
    setSNome("");
    setSUrl("");
    setSDesc("");
    await loadAll();
  }

  async function handleDeleteStore(id: string) {
    if (!window.confirm("Remover esta loja externa?")) return;
    await dataService.deleteExternalStore(id);
    await loadAll();
  }

  function buildThankYouWhatsApp(c: GiftContribution): string {
    const text = `Olá, ${c.nome_convidado}! Muito obrigado pelo carinho e pelo presente ("${c.nome_presente}" — ${formatCurrency(c.valor)}). Estamos muito felizes em compartilhar esse momento especial com você! Com carinho, ${wedding.nome_1} & ${wedding.nome_2}.`;
    const digits = c.contato_convidado.replace(/\D/g, "");
    const phone = digits.length >= 10 ? (digits.startsWith("55") ? digits : `55${digits}`) : "";
    return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  }

  function buildThankYouEmail(c: GiftContribution): string {
    const subject = `Muito obrigado pelo presente! — ${wedding.nome_1} & ${wedding.nome_2}`;
    const body = `Olá, ${c.nome_convidado}!\n\nMuito obrigado pelo carinho e pelo presente ("${c.nome_presente}" — ${formatCurrency(c.valor)}). Estamos contando os dias para celebrar com você!\n\nCom carinho,\n${wedding.nome_1} & ${wedding.nome_2}`;
    const to = c.contato_convidado.includes("@") ? c.contato_convidado.trim() : "";
    return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif-display text-3xl font-semibold text-stone-900">
          Presentes, PIX &amp; Lojas Externas
        </h1>
        <p className="text-sm text-stone-600">
          Receba 100% do valor direto na sua chave PIX, adicione lojas externas e agradeça cada convidado.
        </p>
      </div>

      {/* Configuração PIX */}
      <form onSubmit={handleSavePix} className="rounded-3xl bg-white border border-stone-200 p-5 space-y-3">
        <h2 className="font-semibold text-sm text-stone-900 flex items-center gap-2">
          <QrCode className="w-4 h-4 text-[#B08D57]" />
          Sua chave PIX (0% de taxa)
        </h2>
        <div className="grid sm:grid-cols-3 gap-3">
          <input type="text" value={chavePix} onChange={(e) => setChavePix(e.target.value)} placeholder="Chave PIX (CPF, e-mail, celular ou aleatória)" className="rounded-xl border border-stone-300 px-3.5 py-2 text-sm" />
          <input type="text" value={nomeRecebedor} onChange={(e) => setNomeRecebedor(e.target.value)} placeholder="Nome do recebedor" className="rounded-xl border border-stone-300 px-3.5 py-2 text-sm" />
          <input type="text" value={cidadePix} onChange={(e) => setCidadePix(e.target.value)} placeholder="Cidade" className="rounded-xl border border-stone-300 px-3.5 py-2 text-sm" />
        </div>
        <div className="flex items-center gap-3">
          <button type="submit" className="px-5 py-2 rounded-full bg-[#B08D57] text-white text-xs font-semibold">
            Salvar chave PIX
          </button>
          {pixSaved && <span className="text-xs text-emerald-700 font-semibold">Chave PIX salva!</span>}
        </div>
      </form>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-3">
        <button
          type="button"
          onClick={() => setTab("lista")}
          className={`px-4 py-2 rounded-full text-xs font-semibold ${tab === "lista" ? "bg-[#B08D57] text-white" : "bg-white border border-stone-200 text-stone-700"}`}
        >
          Presentes PIX ({gifts.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("contribuicoes")}
          className={`px-4 py-2 rounded-full text-xs font-semibold ${tab === "contribuicoes" ? "bg-[#B08D57] text-white" : "bg-white border border-stone-200 text-stone-700"}`}
        >
          Contribuições &amp; Agradecimentos ({contributions.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("lojas")}
          className={`px-4 py-2 rounded-full text-xs font-semibold ${tab === "lojas" ? "bg-[#B08D57] text-white" : "bg-white border border-stone-200 text-stone-700"}`}
        >
          Lojas Externas ({stores.length})
        </button>
      </div>

      {/* TAB 1: LISTA DE PRESENTES */}
      {tab === "lista" && (
        <div className="space-y-6">
          <div className="rounded-3xl bg-white border border-stone-200 p-5 space-y-3">
            <h2 className="font-semibold text-sm text-stone-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#B08D57]" />
              Importar listas prontas com 1 clique
            </h2>
            <div className="flex flex-wrap gap-2">
              {PRESET_GIFT_LISTS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => handleImportPreset(p.key)}
                  className="px-4 py-2 rounded-full border border-stone-300 bg-stone-50 hover:bg-stone-100 text-xs font-medium text-stone-800"
                >
                  + {p.titulo} ({p.itens.length})
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleAddGift} className="rounded-3xl bg-white border border-stone-200 p-5 space-y-3">
            <h2 className="font-semibold text-sm text-stone-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#B08D57]" />
              Adicionar presente ou cota personalizada
            </h2>
            <div className="grid sm:grid-cols-3 gap-3">
              <input type="text" required value={gNome} onChange={(e) => setGNome(e.target.value)} placeholder="Nome do presente *" className="rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              <input type="text" value={gLista} onChange={(e) => setGLista(e.target.value)} placeholder="Categoria (ex.: Lua de Mel)" className="rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              <div className="grid grid-cols-2 gap-2">
                <input type="number" min={1} value={gValor} onChange={(e) => setGValor(e.target.value)} placeholder="Valor (R$)" className="rounded-xl border border-stone-300 px-3 py-2 text-sm" />
                <input type="number" min={1} value={gCotas} onChange={(e) => setGCotas(e.target.value)} placeholder="Cotas" className="rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              </div>
            <div>
              <label htmlFor="DashboardGiftsPage-b1" className="block text-xs font-medium text-stone-600 mb-1">Tipo de presente</label>
              <select id="DashboardGiftsPage-b1"
                value={gTipo}
                onChange={(e) => setGTipo(e.target.value as GiftType)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
              >
                <option value="padrao">Presente / Cota padrão</option>
                <option value="livre">Contribuição com valor livre</option>
                <option value="doacao">Doação solidária</option>
              </select>
            </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <input type="text" value={gDesc} onChange={(e) => setGDesc(e.target.value)} placeholder="Descrição" className="rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              <input type="url" value={gImagem} onChange={(e) => setGImagem(e.target.value)} placeholder="URL da imagem (opcional)" className="rounded-xl border border-stone-300 px-3 py-2 text-sm" />
            </div>
            <button type="submit" className="px-5 py-2 rounded-full bg-[#B08D57] text-white text-xs font-semibold">
              Adicionar presente
            </button>
          </form>

          {gifts.length === 0 && (
            <EmptyState
              title="Sua lista de presentes está vazia"
              description="Comece com uma lista pronta (Lua de Mel, Casa Nova...) logo acima ou cadastre um presente no formulário."
              actionLabel="Cadastrar um presente"
              onAction={() => document.querySelector<HTMLInputElement>('form input')?.focus()}
            />
          )}
          <div className="grid sm:grid-cols-2 gap-3">
            {gifts.map((g) => (
              <div key={g.id} className="rounded-2xl bg-white border border-stone-200 p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[11px] text-[#B08D57] font-semibold">{g.lista}</span>
                  <p className="font-semibold text-sm text-stone-900 truncate">{g.nome}</p>
                  <p className="text-xs text-stone-500">
                    {formatCurrency(g.valor)} • {g.cotas_vendidas}/{g.cotas_total} cota(s)
                  </p>
                </div>
                <button aria-label="Excluir" type="button" onClick={() => handleDeleteGift(g.id)} className="text-red-600 p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: CONTRIBUIÇÕES & AGRADECIMENTOS */}
      {tab === "contribuicoes" && (
        <div className="space-y-6">
          <form onSubmit={handleAddManualContribution} className="rounded-3xl bg-white border border-stone-200 p-5 space-y-3">
            <h2 className="font-semibold text-sm text-stone-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#B08D57]" />
              Registrar contribuição manual (PIX direto ou envelope)
            </h2>
            <div className="grid sm:grid-cols-4 gap-3">
              <input type="text" required value={mConvidado} onChange={(e) => setMConvidado(e.target.value)} placeholder="Nome do convidado *" className="rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              <input type="text" value={mPresente} onChange={(e) => setMPresente(e.target.value)} placeholder="Presente" className="rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              <input type="number" min={0} value={mValor} onChange={(e) => setMValor(e.target.value)} placeholder="Valor (R$)" className="rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              <input type="text" value={mContato} onChange={(e) => setMContato(e.target.value)} placeholder="WhatsApp ou e-mail" className="rounded-xl border border-stone-300 px-3 py-2 text-sm" />
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input type="text" value={mMensagem} onChange={(e) => setMMensagem(e.target.value)} placeholder="Observação ou mensagem (opcional)" className="flex-1 rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              <button type="submit" className="px-5 py-2 rounded-full bg-stone-900 text-white text-xs font-semibold">
                Registrar presente
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {contributions.map((c) => (
              <div key={c.id} className="rounded-2xl bg-white border border-stone-200 p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-sm text-stone-900">
                      {c.nome_convidado} — <span className="text-[#B08D57]">{formatCurrency(c.valor)}</span>
                    </p>
                    <p className="text-xs text-stone-500">
                      {c.nome_presente} ({c.cotas} cota{c.cotas > 1 ? "s" : ""})
                      {c.contato_convidado ? ` • ${c.contato_convidado}` : ""}
                    </p>
                    {c.mensagem && <p className="text-xs text-stone-600 mt-1 italic">&ldquo;{c.mensagem}&rdquo;</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleContribution(c)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold ${
                      c.status === "confirmado"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-800 border border-amber-200"
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {c.status === "confirmado" ? "PIX confirmado" : "Confirmar PIX"}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-100">
                  <a
                    href={buildThankYouWhatsApp(c)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-600 text-white text-[11px] font-medium hover:bg-emerald-700"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Agradecer no WhatsApp
                  </a>
                  <a
                    href={buildThankYouEmail(c)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-stone-300 text-stone-700 text-[11px] font-medium hover:bg-stone-50"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Agradecer por e-mail
                  </a>
                  <button
                    type="button"
                    onClick={() => handleToggleThanked(c)}
                    className={`ml-auto text-[11px] font-medium px-2.5 py-1 rounded-full ${
                      c.agradecido_em ? "bg-emerald-50 text-emerald-700" : "text-stone-500 hover:bg-stone-100"
                    }`}
                  >
                    {c.agradecido_em ? "✓ Agradecido" : "Marcar como agradecido"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: LOJAS EXTERNAS */}
      {tab === "lojas" && (
        <div className="space-y-5">
          <form onSubmit={handleAddStore} className="rounded-3xl bg-white border border-stone-200 p-5 space-y-3">
            <h2 className="font-semibold text-sm text-stone-900 flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#B08D57]" />
              Adicionar lista de loja externa
            </h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <input type="text" required value={sNome} onChange={(e) => setSNome(e.target.value)} placeholder="Nome da loja (ex.: Amazon, Camicado, Magalu) *" className="rounded-xl border border-stone-300 px-3.5 py-2 text-sm" />
              <input type="url" required value={sUrl} onChange={(e) => setSUrl(e.target.value)} placeholder="Link da sua lista na loja *" className="rounded-xl border border-stone-300 px-3.5 py-2 text-sm" />
            </div>
            <input type="text" value={sDesc} onChange={(e) => setSDesc(e.target.value)} placeholder="Descrição curta (opcional)" className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm" />
            <button type="submit" className="px-5 py-2 rounded-full bg-[#B08D57] text-white text-xs font-semibold">
              Adicionar loja
            </button>
          </form>

          <div className="space-y-2">
            {stores.map((s) => (
              <div key={s.id} className="rounded-2xl bg-white border border-stone-200 p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-sm text-stone-900 hover:underline inline-flex items-center gap-1">
                    {s.nome_loja}
                    <ExternalLink className="w-3.5 h-3.5 text-[#B08D57]" />
                  </a>
                  {s.descricao && <p className="text-xs text-stone-500">{s.descricao}</p>}
                </div>
                <button aria-label="Excluir" type="button" onClick={() => handleDeleteStore(s.id)} className="text-red-600 p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

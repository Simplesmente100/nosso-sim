import { EmptyState } from "../../components/EmptyState";
import { Check, Download, Lock, Plus, Trash2, Upload, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { dataService } from "../../services";
import type { Guest, RsvpCustomField, RsvpCustomFieldType, RsvpResponse } from "../../types/wedding";
import { exportGuestsCsv, exportRsvpsCsv, parseGuestsCsv } from "../../utils/guestCsv";
import { useDashboard } from "./DashboardLayout";

type RsvpTab = "convidados" | "confirmacoes" | "config";

function downloadCsvFile(filename: string, csvContent: string) {
  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function DashboardRsvpPage() {
  const { wedding, refreshWedding } = useDashboard();
  const [tab, setTab] = useState<RsvpTab>("convidados");

  const [guests, setGuests] = useState<Guest[]>([]);
  const [rsvps, setRsvps] = useState<RsvpResponse[]>([]);
  const [rsvpFilter, setRsvpFilter] = useState<"todos" | "sim" | "nao">("todos");
  const [groupFilter, setGroupFilter] = useState("todos");

  // Add guest form
  const [gNome, setGNome] = useState("");
  const [gGrupo, setGGrupo] = useState("");
  const [gTel, setGTel] = useState("");
  const [gEmail, setGEmail] = useState("");
  const [gMax, setGMax] = useState("2");
  const [gCodigo, setGCodigo] = useState("");

  // CSV Import
  const [csvText, setCsvText] = useState("");
  const [importMsg, setImportMsg] = useState("");

  // Settings & Custom Fields
  const [rsvpFechado, setRsvpFechado] = useState(wedding.rsvp_fechado);
  const [customFields, setCustomFields] = useState<RsvpCustomField[]>(
    wedding.rsvp_campos_personalizados ?? []
  );
  const [cfLabel, setCfLabel] = useState("");
  const [cfTipo, setCfTipo] = useState<RsvpCustomFieldType>("texto");
  const [cfOpcoes, setCfOpcoes] = useState("");
  const [cfObrig, setCfObrig] = useState(false);
  const [configSaved, setConfigSaved] = useState(false);

  async function loadAll() {
    const [g, r] = await Promise.all([
      dataService.getGuests(wedding.id),
      dataService.getRsvps(wedding.id)
    ]);
    setGuests(g);
    setRsvps(r);
  }

  useEffect(() => {
    loadAll();
  }, [wedding.id]);

  const groups = useMemo(() => {
    const set = new Set(guests.map((g) => g.familia_grupo).filter(Boolean));
    return ["todos", ...Array.from(set).sort()];
  }, [guests]);

  const visibleGuests = useMemo(() => {
    if (groupFilter === "todos") return guests;
    return guests.filter((g) => g.familia_grupo === groupFilter);
  }, [guests, groupFilter]);

  const confirmed = rsvps.filter((r) => r.vai_comparecer);
  const declined = rsvps.filter((r) => !r.vai_comparecer);
  const totalAdults = confirmed.reduce((acc, r) => acc + r.adultos, 0);
  const totalKids = confirmed.reduce((acc, r) => acc + r.criancas, 0);

  const visibleRsvps = rsvps.filter((r) => {
    if (rsvpFilter === "sim") return r.vai_comparecer;
    if (rsvpFilter === "nao") return !r.vai_comparecer;
    return true;
  });

  async function handleAddGuest(e: React.FormEvent) {
    e.preventDefault();
    if (!gNome.trim()) return;
    await dataService.saveGuest(wedding.id, {
      nome: gNome.trim(),
      familia_grupo: gGrupo.trim(),
      telefone: gTel.trim(),
      email: gEmail.trim(),
      max_pessoas: Math.max(1, Number.parseInt(gMax, 10) || 1),
      codigo: gCodigo.trim().toUpperCase()
    });
    setGNome("");
    setGTel("");
    setGEmail("");
    setGCodigo("");
    await loadAll();
  }

  async function handleImportCsvFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const { guests: parsed } = parseGuestsCsv(text);
    if (parsed.length === 0) {
      setImportMsg("Nenhum convidado válido encontrado no arquivo.");
      return;
    }
    await dataService.importGuests(wedding.id, parsed);
    setImportMsg(`${parsed.length} convidado(s) importado(s) com sucesso!`);
    await loadAll();
  }

  async function handleImportPastedCsv() {
    const { guests: parsed } = parseGuestsCsv(csvText);
    if (parsed.length === 0) {
      setImportMsg("Nenhum convidado válido encontrado no texto colado.");
      return;
    }
    await dataService.importGuests(wedding.id, parsed);
    setCsvText("");
    setImportMsg(`${parsed.length} convidado(s) importado(s) com sucesso!`);
    await loadAll();
  }

  async function handleDeleteGuest(id: string) {
    if (!window.confirm("Remover este convidado da lista?")) return;
    await dataService.deleteGuest(id);
    await loadAll();
  }

  async function handleDeleteRsvp(id: string) {
    if (!window.confirm("Remover esta confirmação?")) return;
    await dataService.deleteRsvp(id);
    await loadAll();
  }

  function handleAddCustomField(e: React.FormEvent) {
    e.preventDefault();
    if (!cfLabel.trim()) return;
    const field: RsvpCustomField = {
      id: `campo_${Date.now()}`,
      label: cfLabel.trim(),
      tipo: cfTipo,
      obrigatorio: cfObrig,
      ...(cfTipo === "selecao"
        ? { opcoes: cfOpcoes.split(",").map((s) => s.trim()).filter(Boolean) }
        : {})
    };
    setCustomFields((prev) => [...prev, field]);
    setCfLabel("");
    setCfOpcoes("");
    setCfObrig(false);
  }

  async function handleSaveConfig() {
    await dataService.updateWedding(wedding.id, {
      rsvp_fechado: rsvpFechado,
      rsvp_campos_personalizados: customFields
    });
    await refreshWedding();
    setConfigSaved(true);
    setTimeout(() => setConfigSaved(false), 2500);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif-display text-3xl font-semibold text-stone-900">
            Convidados &amp; Confirmações (RSVP)
          </h1>
          <p className="text-sm text-stone-600">
            Gerencie sua lista de convidados por grupos, importe CSV, ative RSVP fechado e acompanhe respostas.
          </p>
        </div>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white border border-stone-200 p-4">
          <p className="text-xs text-stone-500">Na lista</p>
          <p className="text-2xl font-bold text-stone-900">{guests.length}</p>
        </div>
        <div className="rounded-2xl bg-white border border-stone-200 p-4">
          <p className="text-xs text-stone-500">Confirmados (pessoas)</p>
          <p className="text-2xl font-bold text-emerald-700">{totalAdults + totalKids}</p>
          <p className="text-[11px] text-stone-500">{totalAdults} adultos • {totalKids} crianças</p>
        </div>
        <div className="rounded-2xl bg-white border border-stone-200 p-4">
          <p className="text-xs text-stone-500">Recusados</p>
          <p className="text-2xl font-bold text-stone-700">{declined.length}</p>
        </div>
        <div className="rounded-2xl bg-white border border-stone-200 p-4">
          <p className="text-xs text-stone-500">Modo RSVP</p>
          <p className="text-sm font-semibold text-stone-900 mt-1">
            {wedding.rsvp_fechado ? "Fechado (por lista)" : "Aberto"}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-3">
        {(
          [
            ["convidados", `Lista de Convidados (${guests.length})`],
            ["confirmacoes", `Confirmações (${rsvps.length})`],
            ["config", "RSVP Fechado & Campos"]
          ] as [RsvpTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-4 py-2 rounded-full text-xs font-semibold transition ${
              tab === id ? "bg-[#B08D57] text-white" : "bg-white border border-stone-200 text-stone-700"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: LISTA DE CONVIDADOS */}
      {tab === "convidados" && (
        <div className="space-y-6">
          <form onSubmit={handleAddGuest} className="rounded-3xl bg-white border border-stone-200 p-5 space-y-3">
            <h2 className="font-semibold text-sm text-stone-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#B08D57]" />
              Adicionar convidado ou família
            </h2>
            <div className="grid sm:grid-cols-3 gap-3">
              <input type="text" required value={gNome} onChange={(e) => setGNome(e.target.value)} placeholder="Nome / Família *" className="rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              <input type="text" value={gGrupo} onChange={(e) => setGGrupo(e.target.value)} placeholder="Grupo (ex.: Família da Noiva)" className="rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              <input type="number" min={1} max={20} value={gMax} onChange={(e) => setGMax(e.target.value)} placeholder="Máx. pessoas" className="rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              <input type="text" value={gTel} onChange={(e) => setGTel(e.target.value)} placeholder="WhatsApp / Telefone" className="rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              <input type="email" value={gEmail} onChange={(e) => setGEmail(e.target.value)} placeholder="E-mail" className="rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              <input type="text" value={gCodigo} onChange={(e) => setGCodigo(e.target.value)} placeholder="Código do convite (opcional)" className="rounded-xl border border-stone-300 px-3 py-2 text-sm" />
            </div>
            <button type="submit" className="px-5 py-2 rounded-full bg-[#B08D57] text-white text-xs font-semibold">
              Adicionar à lista
            </button>
          </form>

          {/* Importar / Exportar CSV */}
          <div className="rounded-3xl bg-white border border-stone-200 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold text-sm text-stone-900 flex items-center gap-2">
                <Upload className="w-4 h-4 text-[#B08D57]" />
                Importar / Exportar CSV (Excel ou Google Sheets)
              </h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadCsvFile(
                      "modelo-convidados.csv",
                      "Nome;Familia;Telefone;Email;Max_Pessoas;Codigo\nFamília Silva;Família da Noiva;(85) 99999-0000;silva@exemplo.com;4;SILVA01"
                    )
                  }
                  className="px-3 py-1.5 rounded-full border border-stone-300 text-xs text-stone-700 hover:bg-stone-50"
                >
                  Baixar modelo CSV
                </button>
                <button
                  type="button"
                  onClick={() => downloadCsvFile(`convidados-${wedding.slug}.csv`, exportGuestsCsv(guests))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-stone-900 text-white text-xs font-medium"
                >
                  <Download className="w-3.5 h-3.5" />
                  Exportar lista CSV
                </button>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 items-start">
              <div>
                <label htmlFor="DashboardRsvpPage-b1" className="block text-xs text-stone-600 mb-1">Enviar arquivo .csv</label>
                <input id="DashboardRsvpPage-b1"
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleImportCsvFile}
                  className="w-full text-xs text-stone-600 file:mr-3 file:py-2 file:px-3 file:rounded-full file:border-0 file:bg-stone-100"
                />
              </div>
              <div className="space-y-2">
                <textarea
                  rows={2}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  placeholder="Ou cole linhas CSV aqui (Nome;Grupo;Telefone;Email;Pessoas;Código)..."
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={handleImportPastedCsv}
                  disabled={!csvText.trim()}
                  className="px-4 py-1.5 rounded-full bg-[#B08D57] text-white text-xs font-semibold disabled:opacity-40"
                >
                  Importar texto colado
                </button>
              </div>
            </div>
            {importMsg && <p className="text-xs text-emerald-700 font-medium">{importMsg}</p>}
          </div>

          {/* Filtro por grupo e tabela */}
          {groups.length > 2 && (
            <div className="flex flex-wrap gap-2">
              {groups.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGroupFilter(g)}
                  className={`px-3 py-1 rounded-full text-xs ${
                    groupFilter === g ? "bg-stone-900 text-white" : "bg-white border border-stone-200 text-stone-700"
                  }`}
                >
                  {g === "todos" ? "Todos os grupos" : g}
                </button>
              ))}
            </div>
          )}

          {visibleGuests.length === 0 ? (
            <EmptyState
              icon={Users}
              title="Nenhum convidado cadastrado ainda"
              description="Cadastre os convidados um a um ou importe uma planilha CSV. Com a lista pronta, você pode ativar o RSVP fechado."
              actionLabel="Adicionar convidado"
              onAction={() => document.querySelector<HTMLInputElement>('input[placeholder^="Nome / Família"]')?.focus()}
            />
          ) : (
            <div className="space-y-2">
              {visibleGuests.map((g) => (
                <div key={g.id} className="rounded-2xl bg-white border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-sm text-stone-900">{g.nome}</p>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          g.status === "confirmado"
                            ? "bg-emerald-50 text-emerald-700"
                            : g.status === "recusado"
                              ? "bg-red-50 text-red-700"
                              : "bg-stone-100 text-stone-600"
                        }`}
                      >
                        {g.status}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500">
                      {g.familia_grupo || "Sem grupo"} • Até {g.max_pessoas} pessoa(s)
                      {g.codigo ? ` • Código: ${g.codigo}` : ""}
                      {g.telefone ? ` • ${g.telefone}` : ""}
                    </p>
                  </div>
                  <button aria-label="Excluir" type="button" onClick={() => handleDeleteGuest(g.id)} className="text-red-600 p-1">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CONFIRMAÇÕES */}
      {tab === "confirmacoes" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {(["todos", "sim", "nao"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setRsvpFilter(f)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium ${
                    rsvpFilter === f ? "bg-stone-900 text-white" : "bg-white border border-stone-200 text-stone-700"
                  }`}
                >
                  {f === "todos" ? "Todas" : f === "sim" ? "Confirmados" : "Não irão"}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                downloadCsvFile(
                  `confirmacoes-${wedding.slug}.csv`,
                  exportRsvpsCsv(rsvps, wedding.rsvp_campos_personalizados)
                )
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-stone-900 text-white text-xs font-medium"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar confirmações (CSV)
            </button>
          </div>

          <div className="space-y-3">
            {visibleRsvps.map((r) => (
              <div key={r.id} className="rounded-2xl bg-white border border-stone-200 p-4 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-sm text-stone-900">{r.nome}</p>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        r.vai_comparecer ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-600"
                      }`}
                    >
                      {r.vai_comparecer ? `Sim (${r.adultos}A + ${r.criancas}C)` : "Não irá"}
                    </span>
                  </div>
                  {r.contato && <p className="text-xs text-stone-500">Contato: {r.contato}</p>}
                  {r.observacoes && <p className="text-xs text-stone-600">Obs.: {r.observacoes}</p>}
                  {Object.keys(r.respostas_extras ?? {}).length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {Object.entries(r.respostas_extras).map(([k, v]) => {
                        const fieldLabel =
                          wedding.rsvp_campos_personalizados.find((f) => f.id === k)?.label ?? k;
                        return v ? (
                          <span key={k} className="text-[11px] bg-stone-50 border border-stone-200 rounded-lg px-2 py-0.5 text-stone-700">
                            <strong>{fieldLabel}:</strong> {v}
                          </span>
                        ) : null;
                      })}
                    </div>
                  )}
                </div>
                <button aria-label="Excluir" type="button" onClick={() => handleDeleteRsvp(r.id)} className="text-red-600 p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: CONFIGURAÇÕES & CAMPOS PERSONALIZADOS */}
      {tab === "config" && (
        <div className="space-y-6">
          <div className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4">
            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-[#B08D57] mt-0.5 shrink-0" />
              <div className="space-y-1">
                <h2 className="font-semibold text-stone-900">RSVP Fechado (por lista de convidados)</h2>
                <p className="text-xs text-stone-600">
                  Quando ativado, somente convidados cadastrados na sua Lista de Convidados podem confirmar
                  presença, respeitando o limite máximo de pessoas de cada convite.
                </p>
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium text-stone-800 cursor-pointer">
              <input
                type="checkbox"
                checked={rsvpFechado}
                onChange={(e) => setRsvpFechado(e.target.checked)}
              />
              Ativar RSVP fechado
            </label>
          </div>

          <div className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4">
            <h2 className="font-semibold text-stone-900">Campos personalizados no formulário de RSVP</h2>
            <form onSubmit={handleAddCustomField} className="grid sm:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={cfLabel}
                onChange={(e) => setCfLabel(e.target.value)}
                placeholder="Pergunta (ex.: Restrição alimentar)"
                className="sm:col-span-2 rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
              <select
                value={cfTipo}
                onChange={(e) => setCfTipo(e.target.value as RsvpCustomFieldType)}
                className="rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
              >
                <option value="texto">Texto livre</option>
                <option value="sim_nao">Sim / Não</option>
                <option value="selecao">Lista de opções</option>
              </select>
              <button type="submit" className="rounded-xl bg-stone-900 text-white text-xs font-semibold px-4 py-2">
                Adicionar campo
              </button>
              {cfTipo === "selecao" && (
                <input
                  type="text"
                  value={cfOpcoes}
                  onChange={(e) => setCfOpcoes(e.target.value)}
                  placeholder="Opções separadas por vírgula (ex.: Carne, Peixe, Vegano)"
                  className="sm:col-span-3 rounded-xl border border-stone-300 px-3 py-2 text-xs"
                />
              )}
              <label className="flex items-center gap-2 text-xs text-stone-600 cursor-pointer">
                <input type="checkbox" checked={cfObrig} onChange={(e) => setCfObrig(e.target.checked)} />
                Obrigatório
              </label>
            </form>

            {customFields.length > 0 && (
              <div className="space-y-2">
                {customFields.map((f) => (
                  <div key={f.id} className="flex items-center justify-between rounded-xl bg-stone-50 px-4 py-2.5 text-xs">
                    <div>
                      <span className="font-semibold text-stone-900">{f.label}</span>{" "}
                      <span className="text-stone-500">({f.tipo}{f.obrigatorio ? ", obrigatório" : ""})</span>
                    </div>
                    <button aria-label="Excluir"
                      type="button"
                      onClick={() => setCustomFields((prev) => prev.filter((x) => x.id !== f.id))}
                      className="text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSaveConfig}
              className="px-6 py-2.5 rounded-full bg-[#B08D57] text-white text-sm font-semibold hover:bg-[#997845] transition"
            >
              Salvar configurações de RSVP
            </button>
            {configSaved && (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-700 font-semibold">
                <Check className="w-4 h-4" />
                Salvo!
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

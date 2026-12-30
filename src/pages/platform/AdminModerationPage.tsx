import { Database, Eye, EyeOff, ShieldAlert } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PlatformHeader } from "../../components/PlatformHeader";
import { AdminErrorsPanel, AdminFeedbackPanel } from "../../components/AdminFase6Panels";
import { useAuth } from "../../contexts/AuthContext";
import { dataService } from "../../services";
import type { ModerationContentType, ModerationPanelData, PlatformUsage, ReportType } from "../../types/wedding";
import { quotaLevel, quotaPercent, type WeddingUsageAdminRow } from "../../utils/quotas";
import { FREE_TIER_LIMITS, formatBytes, usageLevel, usagePercent } from "../../utils/fase5";

const TYPE_LABEL: Record<ReportType, string> = {
  casamento: "Site do casal",
  recado: "Recado",
  foto_convidado: "Foto de convidado",
  fornecedor: "Fornecedor",
  avaliacao: "Avaliação"
};

function UsageBar({ label, used, limit }: { label: string; used: number; limit: number }) {
  const pct = usagePercent(used, limit);
  const level = usageLevel(used, limit);
  const color = level === "critico" ? "bg-red-600" : level === "atencao" ? "bg-amber-500" : "bg-emerald-600";
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-stone-600">
        <span>{label}</span>
        <span>{formatBytes(used)} de {formatBytes(limit)} ({pct.toLocaleString("pt-BR")}%)</span>
      </div>
      <div className="h-2.5 rounded-full bg-stone-100 overflow-hidden">
        <div className={`h-full ${color}`} style={{ width: `${Math.max(pct, 1)}%` }} />
      </div>
      {level !== "ok" && (
        <p className={`text-xs ${level === "critico" ? "text-red-700" : "text-amber-700"}`}>
          {level === "critico" ? "Uso crítico: libere espaço ou reduza dados em breve." : "Atenção: uso acima de 70% do limite gratuito."}
        </p>
      )}
    </div>
  );
}

export function AdminModerationPage() {
  const { user, loading } = useAuth();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [data, setData] = useState<ModerationPanelData | null>(null);
  const [usage, setUsage] = useState<PlatformUsage | null>(null);
  const [usageByWedding, setUsageByWedding] = useState<WeddingUsageAdminRow[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [tab, setTab] = useState<"denuncias" | "conteudo" | "uso" | "log" | "erros" | "feedback">("denuncias");

  const load = useCallback(async () => {
    setError("");
    try {
      const admin = await dataService.isPlatformAdmin();
      setIsAdmin(admin);
      if (!admin) return;
      const [panel, uso, porCasamento] = await Promise.all([
        dataService.getModerationPanel(),
        dataService.getPlatformUsage(),
        dataService.adminUsageByWedding().catch(() => [] as WeddingUsageAdminRow[])
      ]);
      setData(panel);
      setUsage(uso);
      setUsageByWedding(porCasamento);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível carregar o painel.");
      setIsAdmin(false);
    }
  }, []);

  useEffect(() => {
    if (!loading && user) void load();
  }, [loading, user, load]);

  async function moderate(tipo: ModerationContentType, alvoId: string, ocultar: boolean, denunciaId?: string) {
    setBusy(alvoId + tipo);
    setError("");
    try {
      await dataService.moderatePlatformContent(tipo, alvoId, ocultar, denunciaId);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível aplicar a moderação.");
    } finally {
      setBusy(null);
    }
  }

  async function resolve(id: string, status: "resolvida" | "descartada") {
    setBusy(id);
    try {
      await dataService.resolveReport(id, status);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível atualizar a denúncia.");
    } finally {
      setBusy(null);
    }
  }

  if (loading) return <div className="p-10 text-center text-sm text-stone-500">Carregando...</div>;

  if (!user) {
    return (
      <div className="min-h-screen bg-[#FAF8F5]">
        <PlatformHeader />
        <div className="max-w-md mx-auto mt-16 bg-white rounded-3xl border border-stone-200 p-8 text-center space-y-4">
          <ShieldAlert className="w-8 h-8 mx-auto text-[#B08D57]" />
          <p className="text-sm text-stone-700">Entre com a conta administradora da plataforma.</p>
          <Link to="/entrar" className="inline-block px-6 py-2.5 rounded-full bg-[#B08D57] text-white text-sm">Entrar</Link>
        </div>
      </div>
    );
  }

  const hiddenOf = (tipo: ReportType, id: string): boolean => {
    if (!data) return false;
    if (tipo === "casamento") return Boolean(data.casamentos.find((c) => c.id === id)?.oculto_moderacao);
    if (tipo === "recado") return Boolean(data.recados.find((r) => r.id === id)?.oculto_plataforma);
    if (tipo === "foto_convidado") return Boolean(data.fotos_convidados.find((f) => f.id === id)?.oculto_plataforma);
    if (tipo === "fornecedor") return Boolean(data.fornecedores.find((f) => f.id === id)?.oculto_moderacao);
    return Boolean(data.avaliacoes.find((a) => a.id === id)?.oculto_moderacao);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <PlatformHeader />
      <main className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <h1 className="font-serif-display text-3xl font-semibold text-stone-900 flex items-center gap-2">
          <ShieldAlert className="w-7 h-7 text-[#B08D57]" /> Moderação da plataforma
        </h1>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {isAdmin === null && <p className="text-sm text-stone-500">Verificando permissão...</p>}
        {isAdmin === false && (
          <p className="text-sm text-stone-700 bg-white border border-stone-200 rounded-2xl p-5">
            Esta conta não é administradora da plataforma.
          </p>
        )}
        {isAdmin && data && (
          <>
            <div className="flex flex-wrap gap-2">
              {([
                ["denuncias", `Denúncias (${data.denuncias.filter((d) => d.status === "pendente").length} pendentes)`],
                ["conteudo", "Conteúdo"],
                ["uso", "Uso do plano gratuito"],
                ["log", "Registro de ações"],
                ["erros", "Erros do site"],
                ["feedback", "Feedback do beta"]
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`px-4 py-2 rounded-full text-sm cursor-pointer border ${tab === id ? "bg-stone-900 text-white border-stone-900" : "bg-white border-stone-300 text-stone-700"}`}
                >
                  {label}
                </button>
              ))}
            </div>

            {tab === "denuncias" && (
              <div className="space-y-3">
                {data.denuncias.length === 0 && <p className="text-sm text-stone-500">Nenhuma denúncia recebida.</p>}
                {data.denuncias.map((d) => {
                  const hidden = hiddenOf(d.tipo, d.alvo_id);
                  return (
                    <div key={d.id} className="bg-white rounded-2xl border border-stone-200 p-4 space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="px-2 py-0.5 rounded-full bg-stone-100">{TYPE_LABEL[d.tipo]}</span>
                        <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800">{d.motivo.replace(/_/g, " ")}</span>
                        <span className={`px-2 py-0.5 rounded-full ${d.status === "pendente" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>{d.status}</span>
                        <span className="text-stone-400">{new Date(d.criado_em).toLocaleString("pt-BR")}</span>
                        {hidden && <span className="px-2 py-0.5 rounded-full bg-stone-800 text-white">oculto</span>}
                      </div>
                      {d.detalhes && <p className="text-sm text-stone-700 whitespace-pre-line">{d.detalhes}</p>}
                      {d.contato_denunciante && <p className="text-xs text-stone-500">Contato: {d.contato_denunciante}</p>}
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          disabled={busy !== null}
                          onClick={() => moderate(d.tipo, d.alvo_id, !hidden, d.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-stone-900 text-white text-xs cursor-pointer disabled:opacity-50"
                        >
                          {hidden ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                          {hidden ? "Restaurar conteúdo" : "Ocultar conteúdo"}
                        </button>
                        {d.status === "pendente" && (
                          <>
                            <button type="button" disabled={busy !== null} onClick={() => resolve(d.id, "resolvida")} className="px-3 py-1.5 rounded-full border border-stone-300 text-xs cursor-pointer">
                              Marcar resolvida
                            </button>
                            <button type="button" disabled={busy !== null} onClick={() => resolve(d.id, "descartada")} className="px-3 py-1.5 rounded-full border border-stone-300 text-xs cursor-pointer">
                              Descartar
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {tab === "conteudo" && (
              <div className="space-y-6">
                <ContentList
                  title="Sites de casamento denunciados ou ocultos"
                  rows={data.casamentos.map((c) => ({ id: c.id, hidden: c.oculto_moderacao, text: `${c.nome_1} & ${c.nome_2} (/${c.slug})${c.publicado ? "" : " — despublicado"}` }))}
                  onToggle={(id, hide) => moderate("casamento", id, hide)}
                  busy={busy !== null}
                />
                <ContentList
                  title="Recados denunciados ou ocultos"
                  rows={data.recados.map((r) => ({ id: r.id, hidden: r.oculto_plataforma, text: `[${r.slug}] ${r.nome}: ${r.mensagem}` }))}
                  onToggle={(id, hide) => moderate("recado", id, hide)}
                  busy={busy !== null}
                />
                <ContentList
                  title="Fotos de convidados denunciadas ou ocultas"
                  rows={data.fotos_convidados.map((f) => ({ id: f.id, hidden: f.oculto_plataforma, text: `[${f.slug}] ${f.nome_convidado}`, url: f.url }))}
                  onToggle={(id, hide) => moderate("foto_convidado", id, hide)}
                  busy={busy !== null}
                />
                <ContentList
                  title="Fornecedores (denunciados, ocultos ou cadastrados nos últimos 30 dias)"
                  rows={data.fornecedores.map((f) => ({ id: f.id, hidden: f.oculto_moderacao, text: `${f.nome} — ${f.categoria}, ${f.cidade}${f.eh_exemplo ? " (exemplo)" : ""}: ${f.descricao}` }))}
                  onToggle={(id, hide) => moderate("fornecedor", id, hide)}
                  busy={busy !== null}
                />
                <ContentList
                  title="Avaliações (denunciadas, ocultas ou dos últimos 30 dias)"
                  rows={data.avaliacoes.map((a) => ({ id: a.id, hidden: a.oculto_moderacao, text: `${a.fornecedor_nome} — ${a.autor_nome} (${a.nota}★): ${a.comentario}` }))}
                  onToggle={(id, hide) => moderate("avaliacao", id, hide)}
                  busy={busy !== null}
                />
              </div>
            )}

            {tab === "uso" && usage && (
              <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
                <h2 className="font-semibold text-stone-900 flex items-center gap-2"><Database className="w-4 h-4" /> Uso do plano gratuito do Supabase</h2>
                <UsageBar label="Banco de dados" used={Number(usage.banco_bytes)} limit={Number(usage.banco_limite_bytes) || FREE_TIER_LIMITS.banco_bytes} />
                <UsageBar label="Arquivos (Storage)" used={Number(usage.storage_bytes)} limit={Number(usage.storage_limite_bytes) || FREE_TIER_LIMITS.storage_bytes} />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                  <Stat label="Usuários" value={usage.usuarios} />
                  <Stat label="Casamentos" value={usage.casamentos} />
                  <Stat label="Publicados" value={usage.casamentos_publicados} />
                  <Stat label="Arquivos" value={usage.storage_arquivos} />
                  <Stat label="Fotos de convidados" value={usage.fotos_convidados} />
                  <Stat label="Denúncias pendentes" value={usage.denuncias_pendentes} />
                </div>
                <div className="pt-2" data-testid="admin-usage-by-wedding">
                  <h3 className="font-semibold text-stone-900 text-sm mb-1">Uso por casamento</h3>
                  <p className="text-xs text-stone-500 mb-2">
                    Cotas por casamento: 30 MB de fotos e arquivos, 5 MB de dados. Aviso a partir de 70% e alerta a partir de 90%.
                  </p>
                  {usageByWedding.length === 0 ? (
                    <p className="text-xs text-stone-500">Nenhum casamento cadastrado.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-left text-stone-500 border-b border-stone-200">
                            <th className="py-1.5 pr-3">Casamento</th>
                            <th className="py-1.5 pr-3">Fotos e arquivos</th>
                            <th className="py-1.5 pr-3">Dados</th>
                          </tr>
                        </thead>
                        <tbody>
                          {usageByWedding.map((row) => {
                            const cell = (used: number, limit: number) => {
                              const level = quotaLevel(Number(used), Number(limit));
                              const cls = row.isento || level === "ok" ? "text-stone-700" : level === "aviso" ? "text-amber-700" : "text-red-700 font-semibold";
                              return (
                                <span className={cls}>
                                  {formatBytes(Number(used))} ({quotaPercent(Number(used), Number(limit))}%)
                                </span>
                              );
                            };
                            return (
                              <tr key={row.casamento_id} className="border-b border-stone-100">
                                <td className="py-1.5 pr-3">
                                  {row.nome} <span className="text-stone-400">/{row.slug}</span>
                                  {row.isento && <span className="ml-1 text-stone-400">(exemplo, isento)</span>}
                                </td>
                                <td className="py-1.5 pr-3">{cell(row.arquivos_bytes, row.arquivos_limite_bytes)}</td>
                                <td className="py-1.5 pr-3">{cell(row.dados_bytes, row.dados_limite_bytes)}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
                <p className="text-xs text-stone-500">
                  Tráfego mensal (limite de {formatBytes(FREE_TIER_LIMITS.trafego_bytes_mes)}) só aparece no painel do Supabase, em Reports.
                  O plano gratuito pausa o projeto após 1 semana sem atividade; veja docs/limites-supabase.md.
                  Medido em {new Date(usage.medido_em).toLocaleString("pt-BR")}.
                </p>
              </div>
            )}

            {tab === "log" && (
              <div className="bg-white rounded-2xl border border-stone-200 divide-y divide-stone-100">
                {data.log.length === 0 && <p className="p-4 text-sm text-stone-500">Nenhuma ação registrada.</p>}
                {data.log.map((l) => (
                  <div key={l.id} className="p-3 text-xs text-stone-700 flex flex-wrap gap-2">
                    <span className="text-stone-400">{new Date(l.criado_em).toLocaleString("pt-BR")}</span>
                    <span className="font-medium">{l.acao}</span>
                    <span>{l.tipo}</span>
                    <span className="text-stone-400">{l.alvo_id}</span>
                    {l.detalhes && <span>— {l.detalhes}</span>}
                  </div>
                ))}
              </div>
            )}

            {tab === "erros" && <AdminErrorsPanel />}
            {tab === "feedback" && <AdminFeedbackPanel />}
          </>
        )}
      </main>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-stone-50 p-3">
      <p className="text-xs text-stone-500">{label}</p>
      <p className="text-lg font-semibold text-stone-900">{Number(value).toLocaleString("pt-BR")}</p>
    </div>
  );
}

function ContentList({
  title,
  rows,
  onToggle,
  busy
}: {
  title: string;
  rows: Array<{ id: string; hidden: boolean; text: string; url?: string }>;
  onToggle: (id: string, hide: boolean) => void;
  busy: boolean;
}) {
  return (
    <section className="bg-white rounded-2xl border border-stone-200 p-4 space-y-2">
      <h2 className="font-semibold text-stone-900 text-sm">{title}</h2>
      {rows.length === 0 && <p className="text-xs text-stone-500">Nada para revisar.</p>}
      {rows.map((r) => (
        <div key={r.id} className="flex items-start gap-3 border-t border-stone-100 pt-2">
          {r.url && <img loading="lazy" decoding="async" src={r.url} alt="" className="w-12 h-12 rounded-lg object-cover" />}
          <p className="flex-1 text-xs text-stone-700 break-words">
            {r.text} {r.hidden && <span className="ml-1 px-1.5 py-0.5 rounded bg-stone-800 text-white">oculto</span>}
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => onToggle(r.id, !r.hidden)}
            className="px-3 py-1 rounded-full border border-stone-300 text-xs cursor-pointer disabled:opacity-50"
          >
            {r.hidden ? "Restaurar" : "Ocultar"}
          </button>
        </div>
      ))}
    </section>
  );
}

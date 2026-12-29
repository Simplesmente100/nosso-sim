import { CheckCircle2, Mail, ShieldCheck, Trash2, UserPlus, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { dataService } from "../../services";
import type { MemberInvite, MemberRole, WeddingMember } from "../../types/wedding";
import { canManageTeam, ROLE_DESCRIPTIONS, ROLE_LABELS } from "../../utils/planning";
import { useDashboard } from "./DashboardLayout";

export function DashboardTeamPage() {
  const { user } = useAuth();
  const { wedding, reloadWeddings } = useDashboard();
  const [members, setMembers] = useState<WeddingMember[]>([]);
  const [invites, setInvites] = useState<MemberInvite[]>([]);
  const [myInvites, setMyInvites] = useState<MemberInvite[]>([]);
  const [loading, setLoading] = useState(true);

  const [email, setEmail] = useState("");
  const [nome, setNome] = useState("");
  const [papel, setPapel] = useState<Exclude<MemberRole, "casal">>("assessoria");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const isOwner = Boolean(user && wedding.owner_id === user.id);
  const myMember = members.find((m) => m.perfil_id === user?.id);
  const canManage = canManageTeam(myMember?.papel, isOwner);

  const load = async () => {
    setLoading(true);
    try {
      const [m, inv, mine] = await Promise.all([
        dataService.getMembers(wedding.id),
        dataService.getMemberInvites(wedding.id),
        dataService.getMyPendingInvites()
      ]);
      setMembers(m);
      setInvites(inv);
      setMyInvites(mine);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [wedding.id]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setFeedback("");
    setSubmitting(true);
    try {
      await dataService.inviteMember(wedding.id, { email, nome, papel });
      setEmail("");
      setNome("");
      setFeedback("Convite criado! Quando a pessoa criar conta ou entrar com esse e-mail, ela poderá aceitar o convite no painel.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao convidar colaborador.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevoke = async (id: string) => {
    await dataService.revokeMemberInvite(id);
    setInvites((prev) => prev.filter((i) => i.id !== id));
  };

  const handleAccept = async (id: string) => {
    setError("");
    try {
      await dataService.acceptMemberInvite(id);
      setFeedback("Convite aceito! O casamento foi adicionado ao seu painel.");
      await reloadWeddings();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível aceitar o convite.");
    }
  };

  const handleRoleChange = async (userId: string, nextRole: MemberRole) => {
    await dataService.updateMemberRole(wedding.id, userId, nextRole);
    setMembers((prev) => prev.map((m) => (m.perfil_id === userId ? { ...m, papel: nextRole } : m)));
  };

  const handleRemoveMember = async (userId: string) => {
    await dataService.removeMember(wedding.id, userId);
    setMembers((prev) => prev.filter((m) => m.perfil_id !== userId));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-stone-900">
          Equipe & Múltiplos Administradores
        </h1>
        <p className="text-sm text-stone-600 mt-1">
          Convide seu(sua) noivo(a), assessoria ou cerimonial para gerenciar o casamento com você. O acesso é protegido por RLS no banco.
        </p>
      </div>

      {myInvites.length > 0 && (
        <div className="rounded-3xl bg-amber-50 border border-amber-200 p-5 space-y-3">
          <p className="text-sm font-semibold text-amber-900">
            Você tem {myInvites.length} convite(s) pendente(s) para administrar outro casamento:
          </p>
          {myInvites.map((inv) => (
            <div key={inv.id} className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl p-3 border border-amber-200/70">
              <div className="text-xs text-stone-700">
                Papel: <strong>{ROLE_LABELS[inv.papel]}</strong> • E-mail: {inv.email}
              </div>
              <button
                type="button"
                onClick={() => void handleAccept(inv.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Aceitar convite
              </button>
            </div>
          ))}
        </div>
      )}

      {feedback && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Formulário de convite */}
      {canManage && (
        <form
          onSubmit={handleInvite}
          className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-[#B08D57]" />
            <h2 className="font-semibold text-stone-900">Convidar administrador ou assessoria</h2>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="DashboardTeamPage-b1" className="block text-xs font-medium text-stone-600 mb-1">Nome</label>
              <input id="DashboardTeamPage-b1"
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Carla (Assessoria)"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="DashboardTeamPage-b2" className="block text-xs font-medium text-stone-600 mb-1">E-mail *</label>
              <input id="DashboardTeamPage-b2"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="assessoria@exemplo.com"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="DashboardTeamPage-b3" className="block text-xs font-medium text-stone-600 mb-1">Papel</label>
              <select id="DashboardTeamPage-b3"
                value={papel}
                onChange={(e) => setPapel(e.target.value as Exclude<MemberRole, "casal">)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
              >
                <option value="parceiro">{ROLE_LABELS.parceiro}</option>
                <option value="assessoria">{ROLE_LABELS.assessoria}</option>
                <option value="editor">{ROLE_LABELS.editor}</option>
              </select>
            </div>
          </div>
          <p className="text-xs text-stone-500">{ROLE_DESCRIPTIONS[papel]}</p>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#B08D57] text-white text-sm font-medium hover:bg-[#997845] disabled:opacity-50"
            >
              <Mail className="w-4 h-4" />
              {submitting ? "Enviando..." : "Registrar convite"}
            </button>
          </div>
        </form>
      )}

      {/* Membros ativos */}
      <div className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-[#B08D57]" />
          <h2 className="font-semibold text-stone-900">Membros com acesso ({members.length})</h2>
        </div>
        {loading ? (
          <p className="text-sm text-stone-500">Carregando equipe...</p>
        ) : (
          <div className="divide-y divide-stone-100">
            {members.map((m) => {
              const isWeddingOwner = m.perfil_id === wedding.owner_id;
              return (
                <div key={m.perfil_id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-stone-900 flex items-center gap-2">
                      {m.nome || m.email || "Membro"}
                      {isWeddingOwner && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#B08D57]/15 text-[#8A6C3D] text-[11px] font-semibold">
                          <ShieldCheck className="w-3 h-3" />
                          Dono
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-stone-500">{m.email || m.perfil_id}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {canManage && !isWeddingOwner ? (
                      <>
                        <select
                          value={m.papel}
                          onChange={(e) => void handleRoleChange(m.perfil_id, e.target.value as MemberRole)}
                          className="rounded-full border border-stone-200 bg-white px-3 py-1 text-xs"
                        >
                          <option value="parceiro">{ROLE_LABELS.parceiro}</option>
                          <option value="assessoria">{ROLE_LABELS.assessoria}</option>
                          <option value="editor">{ROLE_LABELS.editor}</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => void handleRemoveMember(m.perfil_id)}
                          className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg"
                          aria-label="Remover membro"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <span className="px-3 py-1 rounded-full bg-stone-100 text-stone-700 text-xs font-medium">
                        {ROLE_LABELS[m.papel]}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Convites pendentes */}
      {invites.length > 0 && (
        <div className="rounded-3xl bg-white border border-stone-200 p-6 space-y-3">
          <h2 className="font-semibold text-stone-900">Convites enviados</h2>
          <div className="divide-y divide-stone-100">
            {invites.map((inv) => (
              <div key={inv.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-stone-900">
                    {inv.nome ? `${inv.nome} (${inv.email})` : inv.email}
                  </p>
                  <p className="text-xs text-stone-500">
                    Papel: {ROLE_LABELS[inv.papel]} • Status: <strong>{inv.status}</strong>
                  </p>
                </div>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => void handleRevoke(inv.id)}
                    className="text-xs text-rose-600 hover:underline"
                  >
                    Remover
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

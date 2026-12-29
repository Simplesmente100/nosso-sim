import { AlertTriangle, Download, ShieldCheck, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { dataService } from "../../services";
import { serializeFullExportJson, triggerTextDownload } from "../../utils/exportData";
import { DELETE_CONFIRMATION_WORD, isDeleteConfirmationValid } from "../../utils/fase5";
import { useDashboard } from "./DashboardLayout";

export function DashboardAccountPage() {
  const { wedding } = useDashboard();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [confirmation, setConfirmation] = useState("");
  const [understood, setUnderstood] = useState(false);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function exportAll() {
    setExporting(true);
    setError("");
    try {
      const payload = await dataService.buildFullWeddingExport(wedding.id);
      triggerTextDownload(`backup-nosso-sim-${wedding.slug}.json`, serializeFullExportJson(payload), "application/json;charset=utf-8");
      setMessage("Backup completo baixado. Guarde o arquivo em local seguro.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível exportar.");
    } finally {
      setExporting(false);
    }
  }

  async function deleteAccount(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!understood || !isDeleteConfirmationValid(confirmation)) {
      setError(`Marque a confirmação e digite ${DELETE_CONFIRMATION_WORD} para continuar.`);
      return;
    }
    if (!window.confirm("Tem certeza? Esta ação apaga sua conta e todos os dados do casamento e não pode ser desfeita.")) return;
    setBusy(true);
    try {
      await dataService.deleteMyAccount(confirmation);
      await signOut().catch(() => undefined);
      navigate("/?conta-excluida=1", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível excluir a conta.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-serif-display text-2xl sm:text-3xl font-semibold text-stone-900 flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-[#B08D57]" /> Conta &amp; Privacidade
        </h1>
        <p className="text-sm text-stone-600 mt-1">Conta: {user?.email}</p>
      </div>

      <section className="bg-white rounded-3xl border border-stone-200 p-6 space-y-3">
        <h2 className="font-semibold text-stone-900 flex items-center gap-2"><Download className="w-4 h-4" /> Baixar meus dados</h2>
        <p className="text-sm text-stone-600">
          Pela LGPD, você pode levar uma cópia dos seus dados. Recomendamos exportar antes de excluir a conta.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={exportAll}
            disabled={exporting}
            className="px-5 py-2.5 rounded-full bg-stone-900 text-white text-sm cursor-pointer disabled:opacity-60"
          >
            {exporting ? "Preparando..." : "Baixar backup completo (JSON)"}
          </button>
          <Link to="/painel/exportar" className="px-5 py-2.5 rounded-full border border-stone-300 text-sm text-stone-800">
            Outras exportações (CSV, livro de recados)
          </Link>
        </div>
        {message && <p className="text-sm text-emerald-700">{message}</p>}
      </section>

      <section className="bg-white rounded-3xl border border-stone-200 p-6 space-y-3 text-sm text-stone-600">
        <h2 className="font-semibold text-stone-900">Privacidade</h2>
        <p>
          Veja como tratamos os dados na <Link to="/privacidade" className="underline">Política de Privacidade</Link> e nos{" "}
          <Link to="/termos" className="underline">Termos de Uso</Link>.
        </p>
      </section>

      <section className="bg-white rounded-3xl border border-red-200 p-6 space-y-4">
        <h2 className="font-semibold text-red-700 flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> Excluir minha conta</h2>
        <p className="text-sm text-stone-600">
          Isso apaga definitivamente sua conta, os casamentos dos quais você é dono e todos os dados ligados a eles
          (convidados, confirmações, recados, presentes, fotos e álbum dos convidados), além dos arquivos de fotos.
          Se você participa da equipe de outro casamento, apenas seu acesso é removido.
        </p>
        <form onSubmit={deleteAccount} className="space-y-3">
          <label className="flex items-start gap-2 text-sm text-stone-700">
            <input type="checkbox" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} className="mt-1" />
            Entendo que a exclusão é definitiva e que já baixei o que queria guardar.
          </label>
          <div>
            <label htmlFor="confirmar-exclusao" className="block text-xs font-medium text-stone-700 mb-1">
              Digite <strong>{DELETE_CONFIRMATION_WORD}</strong> para confirmar
            </label>
            <input
              id="confirmar-exclusao"
              type="text"
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              autoComplete="off"
              className="w-full max-w-xs rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={busy || !understood || !isDeleteConfirmationValid(confirmation)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-red-700 hover:bg-red-800 text-white text-sm font-medium cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" />
            {busy ? "Excluindo..." : "Excluir conta e todos os dados"}
          </button>
        </form>
      </section>
    </div>
  );
}

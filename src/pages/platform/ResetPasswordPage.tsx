import { KeyRound } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PlatformHeader } from "../../components/PlatformHeader";
import { useAuth } from "../../contexts/AuthContext";
import { dataService } from "../../services";
import { RECOVERY_ERROR_FLAG, RECOVERY_FLAG, clearFlag, readFlag } from "../../utils/authRedirect";
import { validateNewPassword } from "../../utils/fase5";

export function ResetPasswordPage() {
  const { refreshUser } = useAuth();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [ready, setReady] = useState(false);
  const [linkError, setLinkError] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const hadError = readFlag(RECOVERY_ERROR_FLAG);
    // O Supabase processa o link de forma assíncrona; aguardamos a sessão de recuperação.
    const check = async (attempt = 0) => {
      const ok = await dataService.hasRecoverySession();
      if (cancelled) return;
      if (ok) {
        setReady(true);
        setChecking(false);
        return;
      }
      if (attempt < 8 && readFlag(RECOVERY_FLAG) && !hadError) {
        window.setTimeout(() => check(attempt + 1), 400);
        return;
      }
      setLinkError(true);
      setChecking(false);
    };
    check();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const problem = validateNewPassword(password, confirmation);
    if (problem) {
      setError(problem);
      return;
    }
    setLoading(true);
    try {
      await dataService.updatePassword(password);
      clearFlag(RECOVERY_FLAG);
      clearFlag(RECOVERY_ERROR_FLAG);
      await refreshUser();
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível alterar a senha.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
      <PlatformHeader />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white rounded-3xl border border-stone-200 p-8 space-y-5">
          <div className="text-center space-y-2">
            <KeyRound className="w-9 h-9 mx-auto text-[#B08D57]" />
            <h1 className="font-serif-display text-2xl font-semibold text-stone-900">Criar nova senha</h1>
          </div>

          {checking && <p className="text-sm text-stone-600 text-center">Verificando o link de recuperação...</p>}

          {!checking && linkError && (
            <div className="space-y-4 text-center">
              <p className="text-sm text-stone-700">
                Este link de recuperação é inválido, expirou ou já foi usado. Peça um novo link.
              </p>
              <Link to="/recuperar-senha" className="inline-block px-6 py-2.5 rounded-full bg-[#B08D57] text-white text-sm font-medium">
                Pedir novo link
              </Link>
            </div>
          )}

          {!checking && ready && !done && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="nova-senha" className="block text-sm font-medium text-stone-700 mb-1">Nova senha (mín. 8 caracteres)</label>
                <input
                  id="nova-senha"
                  type="password"
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="confirmar-senha" className="block text-sm font-medium text-stone-700 mb-1">Repita a nova senha</label>
                <input
                  id="confirmar-senha"
                  type="password"
                  required
                  autoComplete="new-password"
                  value={confirmation}
                  onChange={(e) => setConfirmation(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-full bg-[#B08D57] hover:bg-[#997845] text-white font-medium text-sm cursor-pointer disabled:opacity-60"
              >
                {loading ? "Salvando..." : "Salvar nova senha"}
              </button>
            </form>
          )}

          {done && (
            <div className="space-y-4 text-center">
              <p className="text-sm text-stone-700">Senha alterada com sucesso! Você já está conectado.</p>
              <button
                type="button"
                onClick={() => navigate("/painel")}
                className="px-6 py-2.5 rounded-full bg-[#B08D57] text-white text-sm font-medium cursor-pointer"
              >
                Ir para o painel
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

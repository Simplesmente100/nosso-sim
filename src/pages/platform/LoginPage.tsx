import { Heart, Sparkles } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PlatformHeader } from "../../components/PlatformHeader";
import { useAuth } from "../../contexts/AuthContext";
import { isDemoMode } from "../../services";
import { DEMO_USER_EMAIL, DEMO_USER_PASSWORD } from "../../services/demoConstants";

export function LoginPage() {
  const { signIn, signInDemo } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signIn(email, password);
      navigate("/painel");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível entrar.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin() {
    setError("");
    setLoading(true);
    try {
      await signInDemo();
      navigate("/painel");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao entrar no modo demonstração.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
      <PlatformHeader />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white rounded-3xl border border-stone-200/80 shadow-sm p-7 sm:p-9 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-11 h-11 rounded-full bg-[#B08D57]/15 text-[#B08D57] flex items-center justify-center mx-auto">
              <Heart className="w-5 h-5 fill-current" />
            </div>
            <h1 className="font-serif-display text-2xl font-semibold text-stone-900">
              Entrar no painel dos noivos
            </h1>
            <p className="text-sm text-stone-500">
              Gerencie seu site, confirmações de presença, recados e presentes.
            </p>
          </div>

          {isDemoMode && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-2.5 text-xs text-amber-950">
              <p className="font-medium flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-700" />
                Teste agora com o casal exemplo (Ana &amp; Bruno)
              </p>
              <p className="text-amber-900/80">
                E-mail: <code>{DEMO_USER_EMAIL}</code> • Senha: <code>{DEMO_USER_PASSWORD}</code>
              </p>
              <button
                type="button"
                onClick={handleDemoLogin}
                disabled={loading}
                className="w-full py-2 rounded-full bg-amber-800 hover:bg-amber-900 text-white font-medium text-xs cursor-pointer transition"
              >
                Entrar com 1 clique (Ana &amp; Bruno)
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="LoginPage-b1" className="block text-sm font-medium text-stone-700 mb-1">E-mail</label>
              <input id="LoginPage-b1"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#B08D57]/40"
              />
            </div>

            <div>
              <label htmlFor="LoginPage-b2" className="block text-sm font-medium text-stone-700 mb-1">Senha</label>
              <input id="LoginPage-b2"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Sua senha"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#B08D57]/40"
              />
            </div>

            <div className="text-right -mt-2">
              <Link to="/recuperar-senha" className="text-xs text-[#9A7843] hover:underline">
                Esqueci minha senha
              </Link>
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-full bg-[#B08D57] hover:bg-[#997845] text-white font-medium text-sm transition cursor-pointer disabled:opacity-60"
            >
              {loading ? "Entrando..." : "Entrar"}
            </button>
          </form>

          <p className="text-center text-sm text-stone-600">
            Ainda não tem site?{" "}
            <Link to="/criar" className="font-medium text-[#9A7843] hover:underline">
              Criar site grátis
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

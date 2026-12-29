import { KeyRound } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { PlatformHeader } from "../../components/PlatformHeader";
import { TurnstileWidget, captchaEnabled } from "../../components/TurnstileWidget";
import { dataService, isDemoMode } from "../../services";
import { isValidEmail } from "../../utils/fase5";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!isValidEmail(email)) {
      setError("Informe um e-mail válido.");
      return;
    }
    if (captchaEnabled && !captchaToken) {
      setError("Confirme a verificação anti-robô.");
      return;
    }
    setLoading(true);
    try {
      await dataService.requestPasswordReset(email, captchaToken || undefined);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível enviar o e-mail.");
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
            <h1 className="font-serif-display text-2xl font-semibold text-stone-900">Esqueci minha senha</h1>
          </div>
          {sent ? (
            <div className="space-y-4 text-center">
              <p className="text-sm text-stone-700">
                {isDemoMode
                  ? "Modo demonstração: nenhum e-mail é enviado. Crie uma conta nova ou use o login de demonstração."
                  : "Se existir uma conta com este e-mail, enviamos um link para criar uma nova senha. Confira sua caixa de entrada e o spam. O link vale por tempo limitado."}
              </p>
              <Link to="/entrar" className="inline-block px-6 py-2.5 rounded-full bg-[#B08D57] text-white text-sm font-medium">
                Voltar ao login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-sm text-stone-600">Informe o e-mail da sua conta e enviaremos um link para redefinir a senha.</p>
              <div>
                <label htmlFor="recuperar-email" className="block text-sm font-medium text-stone-700 mb-1">E-mail</label>
                <input
                  id="recuperar-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <TurnstileWidget onToken={setCaptchaToken} />
              {error && <p className="text-sm text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-full bg-[#B08D57] hover:bg-[#997845] text-white font-medium text-sm cursor-pointer disabled:opacity-60"
              >
                {loading ? "Enviando..." : "Enviar link de recuperação"}
              </button>
              <p className="text-center text-sm">
                <Link to="/entrar" className="text-[#9A7843] hover:underline">Voltar ao login</Link>
              </p>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

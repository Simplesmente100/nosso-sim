import { Heart } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PlatformHeader } from "../../components/PlatformHeader";
import { useAuth } from "../../contexts/AuthContext";
import { THEME_PRESETS } from "../../data/themes";
import { dataService } from "../../services";
import type { ThemeId } from "../../types/wedding";
import { slugify } from "../../utils/format";
import { HoneypotField } from "../../components/HoneypotField";
import { TurnstileWidget, captchaEnabled } from "../../components/TurnstileWidget";
import { isHoneypotFilled } from "../../utils/fase5";

export function SignupPage() {
  const { user, signUp } = useAuth();
  const navigate = useNavigate();

  const [nome1, setNome1] = useState("");
  const [nome2, setNome2] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [data, setData] = useState("");
  const [tema, setTema] = useState<ThemeId>("classico");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [website, setWebsite] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");

  function updateNames(n1: string, n2: string) {
    setNome1(n1);
    setNome2(n2);
    if (!slugTouched && (n1 || n2)) {
      setSlug(slugify(`${n1}-e-${n2}`));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const finalSlug = slugify(slug || `${nome1}-e-${nome2}`);
    if (!nome1.trim() || !nome2.trim()) {
      setError("Informe o nome dos dois noivos.");
      return;
    }
    if (!finalSlug) {
      setError("Escolha um endereço válido para o site.");
      return;
    }
    if (isHoneypotFilled(website)) {
      setError("Não foi possível criar o site.");
      return;
    }
    if (!user && !acceptedTerms) {
      setError("Para criar a conta, leia e aceite os Termos de Uso e a Política de Privacidade.");
      return;
    }
    if (!user && captchaEnabled && !captchaToken) {
      setError("Confirme a verificação anti-robô.");
      return;
    }

    setLoading(true);
    try {
      const available = await dataService.isSlugAvailable(finalSlug);
      if (!available) {
        throw new Error(`O endereço "${finalSlug}" já está em uso. Escolha outro.`);
      }

      const weddingInput = {
        nome_1: nome1,
        nome_2: nome2,
        slug: finalSlug,
        data,
        tema
      };
      let currentUser = user;
      if (!currentUser) {
        currentUser = await signUp(email, password, nome1.trim() + " & " + nome2.trim(), weddingInput, {
          termosAceitos: acceptedTerms,
          captchaToken: captchaToken || undefined
        });
        if (currentUser.confirmacao_pendente) {
          setConfirmationSent(true);
          return;
        }
      }

      await dataService.createWedding(currentUser.id, weddingInput);

      navigate("/painel");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível criar o site.");
    } finally {
      setLoading(false);
    }
  }

  if (confirmationSent) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
        <PlatformHeader />
        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="w-full max-w-md bg-white rounded-3xl border border-stone-200 p-8 text-center space-y-5">
            <Heart className="w-10 h-10 mx-auto text-[#B08D57]" />
            <h1 className="font-serif-display text-2xl font-semibold text-stone-900">Confirme seu e-mail</h1>
            <p className="text-sm text-stone-600">
              Enviamos um link de confirmação para <strong>{email.trim()}</strong>. Depois de confirmar,
              entre na sua conta: vamos criar o site do seu casamento com os dados que você informou.
            </p>
            <Link to="/entrar" className="inline-block px-6 py-3 rounded-full bg-[#B08D57] text-white text-sm font-medium">
              Ir para o login
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
      <PlatformHeader />
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-xl bg-white rounded-3xl border border-stone-200/80 shadow-sm p-7 sm:p-10 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-11 h-11 rounded-full bg-[#B08D57]/15 text-[#B08D57] flex items-center justify-center mx-auto">
              <Heart className="w-5 h-5 fill-current" />
            </div>
            <h1 className="font-serif-display text-3xl font-semibold text-stone-900">
              Crie o site do seu casamento
            </h1>
            <p className="text-sm text-stone-500">
              Gratuito, sem cartão de crédito e pronto para compartilhar em poucos minutos.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="SignupPage-1" className="block text-sm font-medium text-stone-700 mb-1">
                  Nome 1 *
                </label>
                <input id="SignupPage-1"
                  type="text"
                  required
                  value={nome1}
                  onChange={(e) => updateNames(e.target.value, nome2)}
                  placeholder="Ex.: Clara"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="SignupPage-2" className="block text-sm font-medium text-stone-700 mb-1">
                  Nome 2 *
                </label>
                <input id="SignupPage-2"
                  type="text"
                  required
                  value={nome2}
                  onChange={(e) => updateNames(nome1, e.target.value)}
                  placeholder="Ex.: Lucas"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="SignupPage-3" className="block text-sm font-medium text-stone-700 mb-1">
                  Endereço do site (slug) *
                </label>
                <div className="flex items-center rounded-xl border border-stone-300 overflow-hidden bg-stone-50">
                  <span className="px-2.5 text-xs text-stone-500 shrink-0">/casal/</span>
                  <input id="SignupPage-3"
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlug(slugify(e.target.value));
                    }}
                    placeholder="clara-e-lucas"
                    className="w-full bg-white px-2.5 py-2.5 text-sm focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="SignupPage-4" className="block text-sm font-medium text-stone-700 mb-1">
                  Data do casamento *
                </label>
                <input id="SignupPage-4"
                  type="date"
                  required
                  value={data}
                  onChange={(e) => setData(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">
                Escolha um tema inicial
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {THEME_PRESETS.map((t) => {
                  const selected = tema === t.id;
                  return (
                    <button
                      type="button"
                      key={t.id}
                      onClick={() => setTema(t.id)}
                      className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
                        selected
                          ? "border-stone-900 ring-2 ring-stone-900/15"
                          : "border-stone-200 hover:border-stone-400"
                      }`}
                      style={{ backgroundColor: t.cores.fundo }}
                    >
                      <span
                        className="block w-full h-2 rounded-full mb-2"
                        style={{ backgroundColor: t.cores.primaria }}
                      />
                      <span className="block text-xs font-medium leading-tight" style={{ color: t.cores.texto }}>
                        {t.nome.split(" ")[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {!user && (
              <div className="pt-2 border-t border-stone-200 grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="SignupPage-5" className="block text-sm font-medium text-stone-700 mb-1">
                    E-mail do casal *
                  </label>
                  <input id="SignupPage-5"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="casal@email.com"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="SignupPage-6" className="block text-sm font-medium text-stone-700 mb-1">
                    Senha (mín. 6 caracteres) *
                  </label>
                  <input id="SignupPage-6"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
            )}

            <HoneypotField value={website} onChange={setWebsite} />

            {!user && (
              <label className="flex items-start gap-2 text-xs text-stone-600">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5"
                  required
                />
                <span>
                  Li e aceito os{" "}
                  <Link to="/termos" target="_blank" className="underline text-[#9A7843]">Termos de Uso</Link> e a{" "}
                  <Link to="/privacidade" target="_blank" className="underline text-[#9A7843]">Política de Privacidade</Link>,
                  incluindo o armazenamento dos dados do casamento e dos convidados.
                </span>
              </label>
            )}

            {!user && <TurnstileWidget onToken={setCaptchaToken} />}

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-full bg-[#B08D57] hover:bg-[#997845] text-white font-medium text-sm transition cursor-pointer disabled:opacity-60 shadow-sm"
            >
              {loading ? "Criando seu site..." : "Criar meu site de casamento"}
            </button>
          </form>

          {!user && (
            <p className="text-center text-sm text-stone-600">
              Já tem uma conta?{" "}
              <Link to="/entrar" className="font-medium text-[#9A7843] hover:underline">
                Entrar
              </Link>
            </p>
          )}
        </div>
      </main>
    </div>
  );
}

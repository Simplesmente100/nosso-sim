import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { dataService, isDemoMode } from "../services";
import { DEMO_USER_EMAIL, DEMO_USER_PASSWORD } from "../services/demoConstants";
import type { UserProfile } from "../types/wedding";
import type { CreateWeddingInput, SignUpOptions } from "../services/dataService";
import { AUTH_CALLBACK_FLAG, RECOVERY_FLAG, clearFlag, readFlag } from "../utils/authRedirect";
import { useNavigate } from "react-router-dom";

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<UserProfile>;
  signUp: (email: string, password: string, nome: string, pendingWedding?: CreateWeddingInput, options?: SignUpOptions) => Promise<UserProfile>;
  refreshUser: () => Promise<void>;
  signOut: () => Promise<void>;
  signInDemo: () => Promise<UserProfile>;
}

function setFlagSafe() {
  try {
    window.sessionStorage.setItem(RECOVERY_FLAG, "1");
  } catch {
    // ignore
  }
}

/**
 * Trata o retorno dos links de e-mail do Supabase quando o app usa rotas com "#":
 * o Supabase apaga o fragmento com os tokens, então levamos o usuário à tela certa.
 */
export function AuthRedirectHandler() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  useEffect(() => {
    if (loading) return;
    if (readFlag(RECOVERY_FLAG)) {
      if (!window.location.hash.startsWith("#/redefinir-senha")) navigate("/redefinir-senha", { replace: true });
      return;
    }
    if (readFlag(AUTH_CALLBACK_FLAG) && user) {
      clearFlag(AUTH_CALLBACK_FLAG);
      navigate("/painel", { replace: true });
    }
  }, [loading, user, navigate]);
  return null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    const u = await dataService.getCurrentUser().catch(() => null);
    setUser(u);
  };

  useEffect(() => {
    dataService
      .getCurrentUser()
      .then((u) => setUser(u))
      .finally(() => setLoading(false));
    const unsubscribe = dataService.onPasswordRecovery(() => {
      setFlagSafe();
      void refreshUser();
    });
    return unsubscribe;
  }, []);

  async function signIn(email: string, password: string) {
    const logged = await dataService.signIn(email, password);
    setUser(logged);
    return logged;
  }

  async function signUp(email: string, password: string, nome: string, pendingWedding?: CreateWeddingInput, options?: SignUpOptions) {
    const created = await dataService.signUp(email, password, nome, pendingWedding, options);
    if (!created.confirmacao_pendente) setUser(created);
    return created;
  }

  async function signOut() {
    await dataService.signOut();
    setUser(null);
  }

  async function signInDemo() {
    if (!isDemoMode) {
      throw new Error("Login de demonstração disponível apenas no modo demonstração.");
    }
    return signIn(DEMO_USER_EMAIL, DEMO_USER_PASSWORD);
  }

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut, signInDemo, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth deve ser usado dentro de AuthProvider.");
  return ctx;
}

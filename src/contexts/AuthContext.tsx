import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { dataService, isDemoMode } from "../services";
import { DEMO_USER_EMAIL, DEMO_USER_PASSWORD } from "../services/demoSeed";
import type { UserProfile } from "../types/wedding";
import type { CreateWeddingInput } from "../services/dataService";

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<UserProfile>;
  signUp: (email: string, password: string, nome: string, pendingWedding?: CreateWeddingInput) => Promise<UserProfile>;
  signOut: () => Promise<void>;
  signInDemo: () => Promise<UserProfile>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dataService
      .getCurrentUser()
      .then((u) => setUser(u))
      .finally(() => setLoading(false));
  }, []);

  async function signIn(email: string, password: string) {
    const logged = await dataService.signIn(email, password);
    setUser(logged);
    return logged;
  }

  async function signUp(email: string, password: string, nome: string, pendingWedding?: CreateWeddingInput) {
    const created = await dataService.signUp(email, password, nome, pendingWedding);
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
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut, signInDemo }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth deve ser usado dentro de AuthProvider.");
  return ctx;
}

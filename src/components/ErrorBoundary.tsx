import { Component, type ErrorInfo, type ReactNode } from "react";
import { reportError } from "../utils/errorLogger";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    const wrapped = new Error(error.message);
    wrapped.name = error.name;
    wrapped.stack = (error.stack ?? "") + (info.componentStack ? "\nComponentes:" + info.componentStack : "");
    void reportError(wrapped, "react");
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#FAF8F5] px-4" role="alert">
        <div className="max-w-md w-full rounded-3xl bg-white border border-stone-200 p-8 text-center space-y-4">
          <h1 className="font-serif-display text-2xl font-semibold text-stone-900">Ops! Algo deu errado</h1>
          <p className="text-sm text-stone-600">
            Encontramos um erro inesperado nesta página. O problema foi registrado para a equipe do Nosso Sim.
            Tente recarregar; seus dados salvos continuam guardados.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-full bg-[#B08D57] text-white text-sm font-medium"
            >
              Recarregar página
            </button>
            <a href="#/" onClick={() => this.setState({ hasError: false })} className="px-5 py-2.5 rounded-full border border-stone-300 text-sm font-medium text-stone-700">
              Voltar ao início
            </a>
          </div>
        </div>
      </main>
    );
  }
}

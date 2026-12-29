import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { PlatformHeader } from "../../components/PlatformHeader";
import { PRIVACY_CONTACT_PLACEHOLDER } from "../../utils/fase5";

export function LegalLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
      <PlatformHeader />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-10">
        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 mb-6">
          <strong>Rascunho — revisar.</strong> Este texto é uma proposta e ainda precisa ser revisado e aprovado
          pelo responsável pela plataforma. Contato de privacidade: {PRIVACY_CONTACT_PLACEHOLDER}.
        </div>
        <article className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-10 space-y-5 text-sm text-stone-700 leading-relaxed [&_h2]:font-serif-display [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-stone-900 [&_h2]:pt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1">
          <h1 className="font-serif-display text-3xl font-semibold text-stone-900">{title}</h1>
          <p className="text-xs text-stone-500">Versão rascunho de dezembro de 2026.</p>
          {children}
        </article>
      </main>
      <footer className="border-t border-stone-200 bg-white py-6 text-center text-xs text-stone-500 space-x-4">
        <Link to="/" className="hover:text-stone-900">Início</Link>
        <Link to="/privacidade" className="hover:text-stone-900">Privacidade</Link>
        <Link to="/termos" className="hover:text-stone-900">Termos de Uso</Link>
      </footer>
    </div>
  );
}

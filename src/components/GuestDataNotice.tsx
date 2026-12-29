import { Link } from "react-router-dom";

/** Aviso LGPD exibido nos formulários preenchidos por convidados. */
export function GuestDataNotice({ finalidade }: { finalidade?: string }) {
  return (
    <p className="text-[11px] leading-relaxed text-stone-500">
      {finalidade ?? "Os dados que você informar serão enviados aos noivos"} para organizar o casamento e ficam
      guardados na plataforma Nosso Sim. Não envie dados sensíveis. Saiba mais na{" "}
      <Link to="/privacidade" target="_blank" className="underline hover:text-stone-800">
        Política de Privacidade
      </Link>
      .
    </p>
  );
}

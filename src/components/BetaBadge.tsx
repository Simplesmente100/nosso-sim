export function BetaBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full bg-amber-200 text-amber-950 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${className}`}
      title="Versão beta: estamos testando com os primeiros casais"
    >
      Beta
    </span>
  );
}

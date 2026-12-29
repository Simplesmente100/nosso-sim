import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: ReactNode;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
  children?: ReactNode;
}

/** Estado vazio com chamada para ação clara (Fase 6.1). */
export function EmptyState({ icon: Icon, title, description, actionLabel, actionTo, onAction, children }: EmptyStateProps) {
  return (
    <div className="rounded-3xl bg-white border border-dashed border-stone-300 p-8 sm:p-10 text-center space-y-3" data-testid="empty-state">
      {Icon && <Icon className="w-9 h-9 mx-auto text-stone-500" aria-hidden="true" />}
      <p className="font-semibold text-stone-900">{title}</p>
      {description && <div className="text-sm text-stone-600 max-w-md mx-auto">{description}</div>}
      {actionLabel && actionTo && (
        <Link to={actionTo} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#B08D57] text-white text-sm font-medium">
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && !actionTo && (
        <button type="button" onClick={onAction} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#B08D57] text-white text-sm font-medium">
          {actionLabel}
        </button>
      )}
      {children}
    </div>
  );
}

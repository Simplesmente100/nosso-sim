import type { MonogramStyle } from "../types/wedding";
import { buildMonogramSvg, deriveMonogramInitials } from "../utils/monogram";

interface MonogramBadgeProps {
  nome1: string;
  nome2: string;
  customInitials?: string;
  style?: MonogramStyle;
  primaryColor: string;
  bgColor?: string;
  dateLabel?: string;
  size?: number;
  className?: string;
}

export function MonogramBadge({
  nome1,
  nome2,
  customInitials,
  style = "classico",
  primaryColor,
  bgColor,
  dateLabel,
  size = 56,
  className = "",
}: MonogramBadgeProps) {
  const initials = deriveMonogramInitials(nome1, nome2, customInitials);
  const svg = buildMonogramSvg({
    initials,
    style,
    primaryColor,
    bgColor,
    dateLabel,
  });

  return (
    <div
      className={`inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

import { Share2 } from "lucide-react";
import { buildWhatsAppShareUrl } from "../utils/format";

interface WhatsAppShareButtonProps {
  text: string;
  label?: string;
  className?: string;
}

export function WhatsAppShareButton({
  text,
  label = "Compartilhar no WhatsApp",
  className = ""
}: WhatsAppShareButtonProps) {
  return (
    <a
      href={buildWhatsAppShareUrl(text)}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] hover:bg-[#1FB858] text-white font-medium px-4 py-2 text-sm transition shadow-sm ${className}`}
    >
      <Share2 className="w-4 h-4" aria-hidden="true" />
      <span>{label}</span>
    </a>
  );
}

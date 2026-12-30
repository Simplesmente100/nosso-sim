import { Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { SAMPLE_NOTICE_TEXT } from "../utils/sampleSite";

/** Aviso amigável exibido no lugar dos formulários do site exemplo (M01). */
export function SampleSiteNotice({ action }: { action: string }) {
  return (
    <div
      role="note"
      data-testid="sample-site-notice"
      className="rounded-3xl bg-white text-stone-900 border border-amber-200 p-6 sm:p-8 text-center space-y-3 shadow-xs"
    >
      <Sparkles className="w-8 h-8 mx-auto text-[#B08D57]" aria-hidden="true" />
      <h2 className="wedding-heading text-2xl font-semibold">Site de exemplo</h2>
      <p className="text-sm text-stone-600 max-w-lg mx-auto">
        {action} {SAMPLE_NOTICE_TEXT}
      </p>
      <Link
        to="/criar"
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#B08D57] text-white text-sm font-medium hover:bg-[#997845]"
      >
        Criar meu site grátis
      </Link>
    </div>
  );
}

import {
  Cake,
  Camera,
  Clock,
  Heart,
  MapPin,
  Music,
  Sparkles,
  Utensils,
  Wine,
} from "lucide-react";
import type { SiteLanguage, TimelineIcon, TimelineItem } from "../types/wedding";
import { tCouple } from "../utils/coupleI18n";

function renderIcon(icone: TimelineIcon) {
  switch (icone) {
    case "heart":
      return <Heart className="w-4 h-4" />;
    case "camera":
      return <Camera className="w-4 h-4" />;
    case "utensils":
      return <Utensils className="w-4 h-4" />;
    case "music":
      return <Music className="w-4 h-4" />;
    case "cake":
      return <Cake className="w-4 h-4" />;
    case "wine":
      return <Wine className="w-4 h-4" />;
    case "clock":
      return <Clock className="w-4 h-4" />;
    case "sparkles":
    default:
      return <Sparkles className="w-4 h-4" />;
  }
}

interface TimelineSectionProps {
  items: TimelineItem[];
  primaryColor: string;
  headingFont: string;
  lang: SiteLanguage;
}

export function TimelineSection({ items, primaryColor, headingFont, lang }: TimelineSectionProps) {
  if (items.length === 0) return null;

  return (
    <section className="mt-12">
      <div className="text-center mb-8">
        <h2 className="text-2xl sm:text-3xl font-semibold mb-2" style={{ fontFamily: headingFont }}>
          {tCouple(lang, "timeline_title")}
        </h2>
        <p className="text-sm text-stone-500 max-w-xl mx-auto">
          {tCouple(lang, "timeline_subtitle")}
        </p>
      </div>

      <div className="relative max-w-2xl mx-auto pl-6 sm:pl-8 border-l-2 border-stone-200 space-y-6">
        {items.map((item) => (
          <div key={item.id} className="relative bg-white/85 rounded-2xl border border-stone-200/80 p-4 sm:p-5 shadow-sm">
            <span
              className="absolute -left-[35px] sm:-left-[43px] top-5 w-7 h-7 rounded-full text-white flex items-center justify-center shadow"
              style={{ backgroundColor: primaryColor }}
            >
              {renderIcon(item.icone)}
            </span>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              {item.hora && (
                <span
                  className="text-xs font-semibold px-2.5 py-0.5 rounded-full text-white"
                  style={{ backgroundColor: primaryColor }}
                >
                  {item.hora}
                </span>
              )}
              <h3 className="text-base font-semibold text-stone-800">{item.titulo}</h3>
            </div>
            {item.local && (
              <p className="text-xs text-stone-500 flex items-center gap-1 mb-1.5">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                {item.local}
              </p>
            )}
            {item.descricao && <p className="text-sm text-stone-600">{item.descricao}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

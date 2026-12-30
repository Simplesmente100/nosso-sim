import { Calendar, Clock, ExternalLink, Hotel, Info, MapPin, Shirt, Sparkles } from "lucide-react";
import type { EventType, WeddingEvent } from "../../types/wedding";
import {
  buildGoogleMapsLink,
  buildOsmEmbedUrl,
  buildWazeLink,
  formatWeddingDate
} from "../../utils/format";
import { WeatherWidget } from "../../components/WeatherWidget";
import { canShowWeather, hasEventLocation, publicEventLocal, resolveWeatherCity } from "../../utils/eventLocation";
import { TimelineSection } from "../../components/TimelineSection";
import { useCouple } from "./CoupleLayout";

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  cerimonia: "Cerimônia",
  festa: "Recepção & Festa",
  cha_panela: "Chá de Panela",
  cha_bar: "Chá Bar",
  cha_lingerie: "Chá de Lingerie",
  despedida: "Despedida",
  jantar: "Jantar de Boas-Vindas",
  outro: "Evento Especial"
};

export function CoupleEventsPage() {
  const { wedding, bundle, lang } = useCouple();
  const events = bundle.eventos;

  const mainEvents = events.filter((e) => e.tipo === "cerimonia" || e.tipo === "festa");
  const preEvents = events.filter((e) => e.tipo !== "cerimonia" && e.tipo !== "festa");

  const renderEventCard = (ev: WeddingEvent) => {
    const localLabel = publicEventLocal(ev);
    const hasLocation = hasEventLocation(ev);
    const mapQuery = ev.endereco || localLabel;
    const mapHref = ev.mapa_url || buildGoogleMapsLink(mapQuery);
    const wazeHref = buildWazeLink(mapQuery);
    const embedUrl =
      typeof ev.lat === "number" && typeof ev.lng === "number"
        ? buildOsmEmbedUrl(ev.lat, ev.lng)
        : null;

    return (
      <article
        key={ev.id}
        className="rounded-3xl bg-white/95 text-stone-900 border border-stone-200/80 overflow-hidden shadow-xs"
      >
        <div className="p-6 sm:p-8 grid md:grid-cols-2 gap-6 items-center">
          <div className="space-y-4">
            <span
              className="inline-block px-3 py-1 rounded-full text-xs font-semibold text-white"
              style={{ backgroundColor: wedding.cores.primaria }}
            >
              {EVENT_TYPE_LABELS[ev.tipo] ?? ev.tipo}
            </span>
            <h2 className="wedding-heading text-3xl font-semibold">{ev.nome}</h2>
            <div className="space-y-2 text-sm text-stone-700">
              <p className="flex items-center gap-2">
                <Calendar className="w-4 h-4 shrink-0" style={{ color: wedding.cores.primaria }} />
                {formatWeddingDate(ev.data)}
              </p>
              {ev.hora && (
                <p className="flex items-center gap-2">
                  <Clock className="w-4 h-4 shrink-0" style={{ color: wedding.cores.primaria }} />
                  {ev.hora}
                </p>
              )}
              {hasLocation && (
                <p className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 shrink-0 mt-0.5" style={{ color: wedding.cores.primaria }} />
                  <span>
                    {localLabel && <strong>{localLabel}</strong>}
                    {ev.endereco && <span className="block text-xs opacity-75">{ev.endereco}</span>}
                  </span>
                </p>
              )}
              {ev.dress_code && (
                <p className="flex items-center gap-2">
                  <Shirt className="w-4 h-4 shrink-0" style={{ color: wedding.cores.primaria }} />
                  Traje: {ev.dress_code}
                </p>
              )}
            </div>

            {canShowWeather(wedding, ev) && (
              <div className="pt-1">
                <WeatherWidget
                  city={resolveWeatherCity(wedding, ev)}
                  lat={ev.lat}
                  lng={ev.lng}
                  date={ev.data}
                  accentColor={wedding.cores.primaria}
                  compact
                />
              </div>
            )}

            {hasLocation && (ev.mapa_url || mapQuery) && (
              <div className="flex flex-wrap gap-2 pt-2">
                <a
                  href={mapHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-white text-xs font-medium hover:opacity-95 transition"
                  style={{ backgroundColor: wedding.cores.primaria }}
                >
                  Abrir no Google Maps
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={wazeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-stone-300 text-stone-700 text-xs font-medium hover:bg-stone-50 transition"
                >
                  Abrir no Waze
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </div>

          {embedUrl && (
            <div className="rounded-2xl overflow-hidden border border-stone-200 h-60">
              <iframe
                src={embedUrl}
                title={`Mapa de ${ev.local}`}
                className="w-full h-full border-0"
                loading="lazy"
              />
            </div>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 space-y-12">
      <div className="text-center space-y-2 max-w-2xl mx-auto">
        <p
          className="text-xs uppercase tracking-[0.24em] font-semibold"
          style={{ color: wedding.cores.primaria }}
        >
          O Grande Dia
        </p>
        <h1 className="wedding-heading text-4xl sm:text-5xl font-semibold">
          Cerimônia, Festa &amp; Eventos
        </h1>
        <p className="text-sm opacity-75">
          Confira todos os detalhes de horário, endereço, trajeto e dicas para aproveitar cada momento.
        </p>
      </div>

      {mainEvents.length === 0 && preEvents.length === 0 ? (
        <p className="text-center text-sm opacity-60">Nenhum evento cadastrado ainda.</p>
      ) : (
        <div className="space-y-6">{mainEvents.map(renderEventCard)}</div>
      )}

      {preEvents.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center gap-2 justify-center">
            <Sparkles className="w-5 h-5" style={{ color: wedding.cores.primaria }} />
            <h2 className="wedding-heading text-3xl font-semibold">Eventos Pré-Casamento</h2>
          </div>
          <div className="space-y-6">{preEvents.map(renderEventCard)}</div>
        </section>
      )}

      {/* Dress code, dicas e hospedagem */}
      {(wedding.dress_code_texto || wedding.dicas_texto || wedding.hospedagem_texto) && (
        <div className="grid md:grid-cols-3 gap-5">
          {wedding.dress_code_texto && (
            <div className="rounded-3xl bg-white/95 text-stone-900 border border-stone-200/80 p-6 space-y-2">
              <div className="flex items-center gap-2 font-semibold">
                <Shirt className="w-4 h-4" style={{ color: wedding.cores.primaria }} />
                <span>Traje: {wedding.dress_code_titulo || "Dress Code"}</span>
              </div>
              <p className="text-sm text-stone-600 leading-relaxed whitespace-pre-line">
                {wedding.dress_code_texto}
              </p>
            </div>
          )}
          {wedding.dicas_texto && (
            <div className="rounded-3xl bg-white/95 text-stone-900 border border-stone-200/80 p-6 space-y-2">
              <div className="flex items-center gap-2 font-semibold">
                <Info className="w-4 h-4" style={{ color: wedding.cores.primaria }} />
                <span>Dicas aos Convidados</span>
              </div>
              <p className="text-sm text-stone-600 leading-relaxed whitespace-pre-line">
                {wedding.dicas_texto}
              </p>
            </div>
          )}
          {wedding.hospedagem_texto && (
            <div className="rounded-3xl bg-white/95 text-stone-900 border border-stone-200/80 p-6 space-y-2">
              <div className="flex items-center gap-2 font-semibold">
                <Hotel className="w-4 h-4" style={{ color: wedding.cores.primaria }} />
                <span>Hospedagem</span>
              </div>
              <p className="text-sm text-stone-600 leading-relaxed whitespace-pre-line">
                {wedding.hospedagem_texto}
              </p>
            </div>
          )}
        </div>
      )}
    
      <TimelineSection items={bundle.linha_tempo ?? []} primaryColor={wedding.cores.primaria} headingFont={wedding.fontes.titulo} lang={lang} />
    </div>
  );
}

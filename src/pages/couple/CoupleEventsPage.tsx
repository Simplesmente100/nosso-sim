import { Calendar, Clock, ExternalLink, Hotel, Info, MapPin, Shirt } from "lucide-react";
import { useEffect, useState } from "react";
import { dataService } from "../../services";
import type { WeddingEvent } from "../../types/wedding";
import {
  buildGoogleMapsLink,
  buildOsmEmbedUrl,
  buildWazeLink,
  formatWeddingDate
} from "../../utils/format";
import { useCouple } from "./CoupleLayout";

export function CoupleEventsPage() {
  const { wedding } = useCouple();
  const [events, setEvents] = useState<WeddingEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dataService
      .getEvents(wedding.id)
      .then(setEvents)
      .finally(() => setLoading(false));
  }, [wedding.id]);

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
          Cerimônia, Festa &amp; Dicas
        </h1>
        <p className="text-sm sm:text-base opacity-75">
          Tudo o que você precisa saber sobre horários, locais, traje e hospedagem.
        </p>
      </div>

      {/* Events */}
      {loading ? (
        <p className="text-center text-sm opacity-60">Carregando eventos...</p>
      ) : events.length === 0 ? (
        <div className="rounded-3xl bg-white/90 border border-stone-200 p-8 text-center text-sm opacity-75">
          Os detalhes de cerimônia e festa serão publicados em breve.
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-6">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="rounded-3xl bg-white/95 border border-stone-200/80 overflow-hidden shadow-xs flex flex-col"
            >
              <div className="p-6 sm:p-7 space-y-4 flex-1">
                <span
                  className="inline-block text-xs uppercase tracking-widest font-semibold px-3 py-1 rounded-full text-white"
                  style={{ backgroundColor: wedding.cores.primaria }}
                >
                  {ev.tipo === "cerimonia" ? "Cerimônia" : "Festa"}
                </span>
                <h2 className="wedding-heading text-2xl sm:text-3xl font-semibold">{ev.nome}</h2>

                <div className="space-y-2 text-sm opacity-85">
                  <p className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 shrink-0" style={{ color: wedding.cores.primaria }} />
                    {formatWeddingDate(ev.data || wedding.data)}
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock className="w-4 h-4 shrink-0" style={{ color: wedding.cores.primaria }} />
                    Às {ev.hora || wedding.hora}
                  </p>
                  <p className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 shrink-0 mt-0.5" style={{ color: wedding.cores.primaria }} />
                    <span>
                      <strong>{ev.local}</strong>
                      <br />
                      {ev.endereco}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <a
                    href={buildGoogleMapsLink(ev.endereco || ev.local, ev.mapa_url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium text-white"
                    style={{ backgroundColor: wedding.cores.primaria }}
                  >
                    Abrir no Google Maps <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href={buildWazeLink(ev.endereco || ev.local)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium bg-stone-100 hover:bg-stone-200 text-stone-800"
                  >
                    Ir com Waze <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {typeof ev.lat === "number" && typeof ev.lng === "number" && (
                <div className="h-56 border-t border-stone-200">
                  <iframe
                    title={`Mapa de ${ev.local}`}
                    src={buildOsmEmbedUrl(ev.lat, ev.lng)}
                    className="w-full h-full border-0"
                    loading="lazy"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Dress code, Tips & Accommodation */}
      <div className="grid md:grid-cols-3 gap-6">
        <div className="rounded-3xl bg-white/95 border border-stone-200/80 p-6 space-y-3 shadow-xs">
          <div className="flex items-center gap-2 font-semibold">
            <Shirt className="w-5 h-5" style={{ color: wedding.cores.primaria }} />
            <h3 className="wedding-heading text-xl">Dress Code</h3>
          </div>
          {wedding.dress_code_titulo && (
            <p className="text-sm font-semibold" style={{ color: wedding.cores.primaria }}>
              {wedding.dress_code_titulo}
            </p>
          )}
          <p className="text-sm opacity-80 leading-relaxed whitespace-pre-line">
            {wedding.dress_code_texto || "Traje esporte fino."}
          </p>
        </div>

        <div className="rounded-3xl bg-white/95 border border-stone-200/80 p-6 space-y-3 shadow-xs">
          <div className="flex items-center gap-2 font-semibold">
            <Info className="w-5 h-5" style={{ color: wedding.cores.primaria }} />
            <h3 className="wedding-heading text-xl">Dicas Importantes</h3>
          </div>
          <p className="text-sm opacity-80 leading-relaxed whitespace-pre-line">
            {wedding.dicas_texto || "Em breve publicaremos dicas para o grande dia."}
          </p>
        </div>

        <div className="rounded-3xl bg-white/95 border border-stone-200/80 p-6 space-y-3 shadow-xs">
          <div className="flex items-center gap-2 font-semibold">
            <Hotel className="w-5 h-5" style={{ color: wedding.cores.primaria }} />
            <h3 className="wedding-heading text-xl">Hospedagem</h3>
          </div>
          <p className="text-sm opacity-80 leading-relaxed whitespace-pre-line">
            {wedding.hospedagem_texto || "Sugestões de hotéis próximos serão adicionadas em breve."}
          </p>
        </div>
      </div>
    </div>
  );
}

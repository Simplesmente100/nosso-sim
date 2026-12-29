import { Cloud, CloudLightning, CloudRain, CloudSun, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { formatWeddingDate } from "../utils/format";
import { fetchWeddingWeather, type WeatherForecastResult } from "../utils/weather";

interface WeatherWidgetProps {
  city?: string;
  lat?: number;
  lng?: number;
  date: string;
  accentColor?: string;
  compact?: boolean;
}

export function WeatherWidget({
  city,
  lat,
  lng,
  date,
  accentColor = "#B08D57",
  compact = false
}: WeatherWidgetProps) {
  const [weather, setWeather] = useState<WeatherForecastResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchWeddingWeather({ city, lat, lng, date })
      .then((res) => {
        if (active) setWeather(res);
      })
      .catch(() => {
        if (active) setWeather(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [city, lat, lng, date]);

  if (loading || !weather) return null;

  const Icon =
    weather.icone === "sol"
      ? Sun
      : weather.icone === "parcial"
        ? CloudSun
        : weather.icone === "chuva"
          ? CloudRain
          : weather.icone === "tempestade"
            ? CloudLightning
            : Cloud;

  if (compact) {
    return (
      <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-stone-50 border border-stone-200/80 text-xs text-stone-700">
        <Icon className="w-4 h-4 shrink-0" style={{ color: accentColor }} />
        <div>
          <span className="font-semibold">
            {weather.tempMin}°C – {weather.tempMax}°C
          </span>{" "}
          • {weather.descricao}
          {typeof weather.chuvaProb === "number" && ` • Chuva ${weather.chuvaProb}%`}
          <span className="block text-[11px] text-stone-500">
            {weather.cidade} ({weather.tipo === "previsao" ? "previsão Open-Meteo" : "média histórica p/ a data"})
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl bg-white/95 text-stone-900 border border-stone-200/80 p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
      <div className="flex items-center gap-4">
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center"
          style={{ backgroundColor: accentColor + "1A", color: accentColor }}
        >
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <p className="text-xs uppercase tracking-wider font-semibold" style={{ color: accentColor }}>
            {weather.tipo === "previsao" ? "Previsão do tempo" : "Clima típico na data"}
          </p>
          <h3 className="font-semibold text-base text-stone-900">
            {weather.cidade} • {formatWeddingDate(weather.data)}
          </h3>
          <p className="text-xs text-stone-500">
            {weather.descricao}
            {typeof weather.chuvaProb === "number"
              ? ` • Probabilidade de chuva: ${weather.chuvaProb}%`
              : weather.tipo === "historico"
                ? " • Referência histórica (previsão exata disponível 15 dias antes)"
                : ""}
          </p>
        </div>
      </div>
      <div className="text-right">
        <p className="text-3xl font-semibold text-stone-900">
          {weather.tempMax}°C
        </p>
        <p className="text-xs text-stone-500">Mínima {weather.tempMin}°C</p>
      </div>
    </div>
  );
}

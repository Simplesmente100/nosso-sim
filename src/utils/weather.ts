export interface WeatherForecastResult {
  cidade: string;
  data: string;
  tipo: "previsao" | "historico";
  tempMax: number;
  tempMin: number;
  chuvaProb?: number;
  chuvaMm?: number;
  codigoWmo: number;
  descricao: string;
  icone: "sol" | "parcial" | "nublado" | "chuva" | "tempestade";
}

export function describeWmoCode(code: number): {
  descricao: string;
  icone: WeatherForecastResult["icone"];
} {
  if (code === 0) return { descricao: "Céu limpo", icone: "sol" };
  if (code <= 2) return { descricao: "Parcialmente nublado", icone: "parcial" };
  if (code === 3 || code === 45 || code === 48) return { descricao: "Nublado", icone: "nublado" };
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return { descricao: "Possibilidade de chuva", icone: "chuva" };
  }
  if (code >= 95) return { descricao: "Tempestade / trovoadas", icone: "tempestade" };
  return { descricao: "Tempo instável", icone: "parcial" };
}

export async function geocodeCity(
  city: string
): Promise<{ name: string; lat: number; lng: number } | null> {
  const clean = city.trim();
  if (!clean) return null;
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(clean)}&count=1&language=pt&format=json`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = (await res.json()) as {
    results?: Array<{ name: string; admin1?: string; latitude: number; longitude: number }>;
  };
  const first = data.results?.[0];
  if (!first) return null;
  return {
    name: first.admin1 ? `${first.name}, ${first.admin1}` : first.name,
    lat: first.latitude,
    lng: first.longitude
  };
}

export async function fetchWeddingWeather(params: {
  city?: string;
  lat?: number;
  lng?: number;
  date: string;
}): Promise<WeatherForecastResult | null> {
  if (!params.date || !/^\d{4}-\d{2}-\d{2}$/.test(params.date)) return null;

  let lat = params.lat;
  let lng = params.lng;
  let cityLabel = params.city?.trim() || "";

  if (typeof lat !== "number" || typeof lng !== "number") {
    if (!cityLabel) return null;
    const geo = await geocodeCity(cityLabel);
    if (!geo) return null;
    lat = geo.lat;
    lng = geo.lng;
    cityLabel = geo.name;
  }

  const today = new Date();
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const [y, m, d] = params.date.split("-").map(Number);
  const targetUtc = Date.UTC(y, m - 1, d);
  const diffDays = Math.round((targetUtc - todayUtc) / (1000 * 60 * 60 * 24));

  // Previsão real para os próximos 15 dias
  if (diffDays >= 0 && diffDays <= 15) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&start_date=${params.date}&end_date=${params.date}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const json = (await res.json()) as {
      daily?: {
        weather_code?: number[];
        temperature_2m_max?: number[];
        temperature_2m_min?: number[];
        precipitation_probability_max?: number[];
      };
    };
    const code = json.daily?.weather_code?.[0] ?? 1;
    const max = json.daily?.temperature_2m_max?.[0];
    const min = json.daily?.temperature_2m_min?.[0];
    if (typeof max !== "number" || typeof min !== "number") return null;
    const desc = describeWmoCode(code);
    return {
      cidade: cityLabel || "Local do evento",
      data: params.date,
      tipo: "previsao",
      tempMax: Math.round(max),
      tempMin: Math.round(min),
      chuvaProb: json.daily?.precipitation_probability_max?.[0],
      codigoWmo: code,
      descricao: desc.descricao,
      icone: desc.icone
    };
  }

  // Referência climática histórica (mesmo dia no ano anterior disponível)
  const histYear = diffDays > 15 ? today.getFullYear() - 1 : y;
  const safeDay = m === 2 && d === 29 ? 28 : d;
  const histDate = `${histYear}-${String(m).padStart(2, "0")}-${String(safeDay).padStart(2, "0")}`;
  const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lng}&start_date=${histDate}&end_date=${histDate}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const json = (await res.json()) as {
    daily?: {
      weather_code?: number[];
      temperature_2m_max?: number[];
      temperature_2m_min?: number[];
      precipitation_sum?: number[];
    };
  };
  const code = json.daily?.weather_code?.[0] ?? 1;
  const max = json.daily?.temperature_2m_max?.[0];
  const min = json.daily?.temperature_2m_min?.[0];
  if (typeof max !== "number" || typeof min !== "number") return null;
  const desc = describeWmoCode(code);
  return {
    cidade: cityLabel || "Local do evento",
    data: params.date,
    tipo: "historico",
    tempMax: Math.round(max),
    tempMin: Math.round(min),
    chuvaMm: json.daily?.precipitation_sum?.[0],
    codigoWmo: code,
    descricao: desc.descricao,
    icone: desc.icone
  };
}

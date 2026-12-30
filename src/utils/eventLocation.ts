import type { Wedding, WeddingEvent } from "../types/wedding";

const PLACEHOLDER_LOCALS = new Set(["local a definir", "a definir", "local não informado"]);
const PLACEHOLDER_CITIES = new Set(["brasil", "brazil"]);

/** M05: o texto padrão "Local a definir" não é um local de verdade. */
export function isPlaceholderLocal(value: string | null | undefined): boolean {
  return PLACEHOLDER_LOCALS.has((value ?? "").trim().toLowerCase());
}

/** Nome do local para exibir ao público (vazio quando ainda não foi informado). */
export function publicEventLocal(ev: Pick<WeddingEvent, "local">): string {
  const local = (ev.local ?? "").trim();
  return isPlaceholderLocal(local) ? "" : local;
}

/** Há algum dado de localização que justifique mostrar endereço e botões de mapa. */
export function hasEventLocation(ev: Pick<WeddingEvent, "local" | "endereco" | "mapa_url">): boolean {
  return Boolean(publicEventLocal(ev) || (ev.endereco ?? "").trim() || (ev.mapa_url ?? "").trim());
}

/**
 * M04: cidade usada na previsão do tempo, só quando há um local real.
 * Não usa cidade_pix (o padrão "Brasil" era geocodificado como Brasília).
 */
export function resolveWeatherCity(
  wedding: Pick<Wedding, "clima_cidade">,
  ev?: Pick<WeddingEvent, "local" | "endereco" | "lat" | "lng"> | null
): string {
  const clima = (wedding.clima_cidade ?? "").trim();
  if (clima && !PLACEHOLDER_CITIES.has(clima.toLowerCase()) && !isPlaceholderLocal(clima)) return clima;
  if (!ev) return "";
  const endereco = (ev.endereco ?? "").trim();
  if (endereco) return endereco;
  return publicEventLocal(ev);
}

/** Mostra o clima quando há cidade real ou coordenadas do evento. */
export function canShowWeather(
  wedding: Pick<Wedding, "clima_cidade" | "clima_ativo">,
  ev?: Pick<WeddingEvent, "local" | "endereco" | "lat" | "lng"> | null
): boolean {
  if (wedding.clima_ativo === false) return false;
  if (ev && typeof ev.lat === "number" && typeof ev.lng === "number") return true;
  return Boolean(resolveWeatherCity(wedding, ev));
}

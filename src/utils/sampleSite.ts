import { isDemoMode } from "../services";
import type { Wedding } from "../types/wedding";

/**
 * M01: o site exemplo publicado no banco real é uma vitrine somente leitura.
 * No modo demonstração (dados locais do navegador) o exemplo continua interativo.
 */
export function isReadOnlySample(wedding: Pick<Wedding, "eh_exemplo"> | null | undefined): boolean {
  return Boolean(wedding?.eh_exemplo) && !isDemoMode;
}

export const SAMPLE_NOTICE_TEXT =
  "Este é um site de exemplo, só para você conhecer o Nosso Sim. Aqui os envios ficam desativados; no site do seu casamento, tudo funciona normalmente.";

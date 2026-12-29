import type { BuiltInPageKey, PageNavConfig } from "../types/wedding";

export const DEFAULT_PAGES_CONFIG: PageNavConfig[] = [
  { key: "inicio", label: "Início", visivel: true, ordem: 1 },
  { key: "historia", label: "História", visivel: true, ordem: 2 },
  { key: "evento", label: "Eventos", visivel: true, ordem: 3 },
  { key: "padrinhos", label: "Padrinhos", visivel: true, ordem: 4 },
  { key: "fotos", label: "Fotos & Vídeos", visivel: true, ordem: 5 },
  { key: "presentes", label: "Presentes", visivel: true, ordem: 6 },
  { key: "confirmar", label: "Confirmar Presença", visivel: true, ordem: 7 },
  { key: "recados", label: "Recados", visivel: true, ordem: 8 }
];

export const BUILT_IN_PAGE_PATHS: Record<BuiltInPageKey, string> = {
  inicio: "",
  historia: "historia",
  evento: "evento",
  padrinhos: "padrinhos",
  fotos: "fotos",
  presentes: "presentes",
  confirmar: "confirmar",
  recados: "recados"
};

export function getNormalizedPagesConfig(raw?: PageNavConfig[] | null): PageNavConfig[] {
  const byKey = new Map<BuiltInPageKey, PageNavConfig>();
  for (const item of raw ?? []) {
    if (item && item.key) {
      byKey.set(item.key, item);
    }
  }
  const merged = DEFAULT_PAGES_CONFIG.map((def) => {
    const saved = byKey.get(def.key);
    if (!saved) return { ...def };
    return {
      key: def.key,
      label: saved.label?.trim() || def.label,
      visivel: def.key === "inicio" ? true : Boolean(saved.visivel),
      ordem: typeof saved.ordem === "number" ? saved.ordem : def.ordem
    };
  });
  return merged
    .sort((a, b) => a.ordem - b.ordem)
    .map((item, idx) => ({ ...item, ordem: idx + 1 }));
}

export function movePageInConfig(
  config: PageNavConfig[],
  key: BuiltInPageKey,
  direction: "up" | "down"
): PageNavConfig[] {
  const list = getNormalizedPagesConfig(config);
  const idx = list.findIndex((p) => p.key === key);
  if (idx === -1) return list;
  const target = direction === "up" ? idx - 1 : idx + 1;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[idx], next[target]] = [next[target], next[idx]];
  return next.map((item, i) => ({ ...item, ordem: i + 1 }));
}

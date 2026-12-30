/**
 * Proteção contra injeção de fórmulas em CSV (CSV injection).
 * Células iniciadas por = + - @ tab ou CR recebem um apóstrofo antes,
 * para que Excel/Google Sheets tratem o conteúdo como texto.
 */
export function neutralizeCsvFormula(value: unknown): string {
  const s = String(value ?? "");
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

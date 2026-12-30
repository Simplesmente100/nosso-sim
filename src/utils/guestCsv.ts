import { neutralizeCsvFormula } from "./csvSafe";
import type { Guest, GuestLookupMatch, RsvpCustomField, RsvpResponse } from "../types/wedding";

export interface ParsedGuestRow {
  nome: string;
  familia_grupo: string;
  telefone: string;
  email: string;
  max_pessoas: number;
  codigo: string;
}

export interface GuestCsvParseResult {
  guests: ParsedGuestRow[];
  skipped: number;
}

function normalizeHeader(h: string): string {
  return h
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

function parseCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let cur = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      cells.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

export function detectDelimiter(headerLine: string): "," | ";" {
  let commas = 0;
  let semis = 0;
  let inQuotes = false;
  for (const ch of headerLine) {
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes) {
      if (ch === ",") commas++;
      else if (ch === ";") semis++;
    }
  }
  return semis > commas ? ";" : ",";
}

export function parseGuestsCsv(rawText: string): GuestCsvParseResult {
  const clean = rawText.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = clean.split("\n").filter((l) => l.trim().length > 0);
  if (lines.length === 0) return { guests: [], skipped: 0 };

  const delimiter = detectDelimiter(lines[0]);
  const firstRow = parseCsvLine(lines[0], delimiter);
  const normHeaders = firstRow.map(normalizeHeader);

  const findCol = (aliases: string[]) => normHeaders.findIndex((h) => aliases.includes(h));

  const hasHeader =
    findCol(["nome", "name", "convidado", "guest"]) !== -1 ||
    findCol(["familia", "grupo", "familia_grupo", "family", "group"]) !== -1;

  const idxNome = hasHeader ? findCol(["nome", "name", "convidado", "guest"]) : 0;
  const idxGrupo = hasHeader ? findCol(["familia_grupo", "familia", "grupo", "family", "group"]) : 1;
  const idxTel = hasHeader ? findCol(["telefone", "whatsapp", "celular", "contato", "phone"]) : 2;
  const idxEmail = hasHeader ? findCol(["email", "e_mail"]) : 3;
  const idxMax = hasHeader
    ? findCol(["max_pessoas", "pessoas", "acompanhantes", "convites", "vagas", "limite", "max"])
    : 4;
  const idxCodigo = hasHeader ? findCol(["codigo", "code", "convite"]) : 5;

  const start = hasHeader ? 1 : 0;
  const guests: ParsedGuestRow[] = [];
  let skipped = 0;

  for (let i = start; i < lines.length; i++) {
    const row = parseCsvLine(lines[i], delimiter);
    const nome = (idxNome >= 0 ? row[idxNome] : row[0])?.trim() ?? "";
    if (!nome) {
      skipped++;
      continue;
    }
    const rawMax = idxMax >= 0 ? Number.parseInt(row[idxMax] ?? "", 10) : 1;
    const maxPessoas = Number.isFinite(rawMax) && rawMax >= 1 ? Math.min(20, rawMax) : 1;

    guests.push({
      nome,
      familia_grupo: (idxGrupo >= 0 ? row[idxGrupo] : "")?.trim() ?? "",
      telefone: (idxTel >= 0 ? row[idxTel] : "")?.trim() ?? "",
      email: (idxEmail >= 0 ? row[idxEmail] : "")?.trim() ?? "",
      max_pessoas: maxPessoas,
      codigo: (idxCodigo >= 0 ? row[idxCodigo] : "")?.trim() ?? ""
    });
  }

  return { guests, skipped };
}

function escapeCsvCell(val: string): string {
  return `"${neutralizeCsvFormula(val).replace(/"/g, '""')}"`;
}

export function exportGuestsCsv(guests: Guest[]): string {
  const header = ["Nome", "Família/Grupo", "Telefone", "E-mail", "Máx. Pessoas", "Código", "Status"];
  const rows = guests.map((g) => [
    g.nome,
    g.familia_grupo,
    g.telefone,
    g.email,
    String(g.max_pessoas),
    g.codigo,
    g.status
  ]);
  return [header, ...rows].map((line) => line.map(escapeCsvCell).join(",")).join("\n");
}

export function exportRsvpsCsv(rsvps: RsvpResponse[], customFields: RsvpCustomField[] = []): string {
  const header = [
    "Nome",
    "Vai comparecer",
    "Adultos",
    "Crianças",
    "Contato",
    "Observações",
    ...customFields.map((f) => f.label)
  ];
  const rows = rsvps.map((r) => [
    r.nome,
    r.vai_comparecer ? "Sim" : "Não",
    String(r.adultos),
    String(r.criancas),
    r.contato,
    r.observacoes,
    ...customFields.map((f) => r.respostas_extras?.[f.id] ?? "")
  ]);
  return [header, ...rows].map((line) => line.map(escapeCsvCell).join(",")).join("\n");
}

function normalizeSearch(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function matchGuestQuery(guests: Guest[], query: string): GuestLookupMatch[] {
  const q = normalizeSearch(query);
  if (q.length < 3) return [];
  return guests
    .filter(
      (g) =>
        normalizeSearch(g.nome).includes(q) ||
        normalizeSearch(g.familia_grupo).includes(q) ||
        (g.codigo.trim() !== "" && normalizeSearch(g.codigo) === q)
    )
    .slice(0, 5)
    .map((g) => ({
      id: g.id,
      nome: g.nome,
      familia_grupo: g.familia_grupo,
      max_pessoas: g.max_pessoas,
      status: g.status
    }));
}

import { describe, expect, it } from "vitest";
import { neutralizeCsvFormula } from "./csvSafe";
import { exportGuestsCsv, exportRsvpsCsv } from "./guestCsv";
import { buildMessagesCsv } from "./exportData";
import { exportBudgetToCsv } from "./planning";
import { backoffDelay, isPermanentError } from "./polling";
import { dataUrlBytes, isDataUrl, parseStoragePublicUrl, quotaLevel, quotaPercent, translateStorageError } from "./quotas";
import type { BudgetItem, Guest, GuestMessage, RsvpResponse } from "../types/wedding";

describe("CSV: proteção contra fórmulas", () => {
  it("prefixa células iniciadas por = + - @ tab ou CR", () => {
    for (const v of ["=1+1", "+55 11 99999", "-2+3", "@SUM(A1)", "\t=1", "\r=1"]) {
      expect(neutralizeCsvFormula(v)).toBe("'" + v);
    }
  });
  it("mantém textos comuns e números", () => {
    expect(neutralizeCsvFormula("Maria")).toBe("Maria");
    expect(neutralizeCsvFormula("")).toBe("");
    expect(neutralizeCsvFormula(null)).toBe("");
  });
  it("protege exportações de convidados, confirmações, recados e orçamento", () => {
    const guest = { id: "g", casamento_id: "w", nome: "=HYPERLINK(\"http://x\")", familia_grupo: "+Grupo", telefone: "", email: "", max_pessoas: 2, codigo: "ABC", status: "pendente" } as unknown as Guest;
    const guestsCsv = exportGuestsCsv([guest]);
    expect(guestsCsv).toContain("\"'=HYPERLINK");
    expect(guestsCsv).toContain("\"'+Grupo\"");

    const rsvp = { id: "r", casamento_id: "w", nome: "@cmd", vai_comparecer: true, adultos: 1, criancas: 0, contato: "", observacoes: "-obs", respostas_extras: {} } as unknown as RsvpResponse;
    const rsvpCsv = exportRsvpsCsv([rsvp]);
    expect(rsvpCsv).toContain("\"'@cmd\"");
    expect(rsvpCsv).toContain("\"'-obs\"");

    const msg = { id: "m", casamento_id: "w", nome: "=2+2", mensagem: "oi", status: "aprovado", criado_em: "" } as unknown as GuestMessage;
    expect(buildMessagesCsv([msg])).toContain("\"'=2+2\"");

    const item = { id: "b", casamento_id: "w", categoria: "Buffet", descricao: "=IMPORTXML(1)", fornecedor: "", valor_previsto: 10, valor_contratado: 0, valor_pago: 0, vencimento: null, status: "previsto", notas: "" } as unknown as BudgetItem;
    expect(exportBudgetToCsv([item])).toContain("'=IMPORTXML(1)");
  });
});

describe("Consultas periódicas", () => {
  it("usa espera progressiva de 30 s, 1, 2, 5 e 10 min", () => {
    expect(backoffDelay(0, 30_000)).toBe(30_000);
    expect(backoffDelay(1, 30_000)).toBe(30_000);
    expect(backoffDelay(2, 30_000)).toBe(60_000);
    expect(backoffDelay(3, 30_000)).toBe(120_000);
    expect(backoffDelay(4, 30_000)).toBe(300_000);
    expect(backoffDelay(9, 30_000)).toBe(600_000);
    expect(backoffDelay(1, 300_000)).toBe(300_000);
  });
  it("reconhece erros permanentes", () => {
    expect(isPermanentError(new Error("Acesso restrito à moderação."))).toBe(true);
    expect(isPermanentError(new Error("Failed to fetch"))).toBe(false);
  });
});

describe("Cotas por casamento", () => {
  it("classifica níveis em 70%, 90% e 100%", () => {
    expect(quotaLevel(10, 100)).toBe("ok");
    expect(quotaLevel(70, 100)).toBe("aviso");
    expect(quotaLevel(90, 100)).toBe("critico");
    expect(quotaLevel(100, 100)).toBe("cheio");
    expect(quotaPercent(150, 100)).toBe(100);
  });
  it("identifica data URLs e calcula o tamanho", () => {
    expect(isDataUrl("data:image/png;base64,AAAA")).toBe(true);
    expect(isDataUrl("https://x/y.jpg")).toBe(false);
    expect(dataUrlBytes("data:image/png;base64," + "A".repeat(400))).toBe(300);
  });
  it("extrai bucket e caminho de URLs públicas do Storage", () => {
    const url = "https://abc.supabase.co/storage/v1/object/public/fotos-casamento/w1/capa-1.jpg";
    expect(parseStoragePublicUrl(url)).toEqual({ bucket: "fotos-casamento", path: "w1/capa-1.jpg" });
    expect(parseStoragePublicUrl("/exemplo/capa.svg")).toBeNull();
  });
  it("traduz erros de envio para português", () => {
    expect(translateStorageError("The object exceeded the maximum allowed size")).toMatch(/grande demais/);
    expect(translateStorageError("Limite de 30 MB de fotos deste casamento atingido")).toMatch(/30 MB/);
    expect(translateStorageError("network error")).toMatch(/não foi salva/);
  });
});

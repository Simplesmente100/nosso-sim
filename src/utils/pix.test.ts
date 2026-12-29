import { describe, expect, it } from "vitest";
import {
  crc16ccitt,
  generatePixPayload,
  sanitizePixText,
  sanitizeTxid,
  verifyPixPayloadCrc
} from "./pix";

describe("PIX BR Code generator", () => {
  it("calculates CRC16-CCITT matching standard check value 123456789 -> 29B1", () => {
    expect(crc16ccitt("123456789")).toBe("29B1");
  });

  it("sanitizes accented Portuguese names and cities to ASCII", () => {
    expect(sanitizePixText("Ana Cláudia & João", 25)).toBe("Ana Claudia & Joao");
    expect(sanitizePixText("São Paulo", 15)).toBe("Sao Paulo");
    expect(sanitizePixText("Cidade Muito Comprida Demais", 15)).toBe("Cidade Muito Co");
  });

  it("sanitizes txid to alphanumeric or fallback ***", () => {
    expect(sanitizeTxid("NOSSO-SIM 01!")).toBe("NOSSOSIM01");
    expect(sanitizeTxid("")).toBe("***");
    expect(sanitizeTxid(undefined)).toBe("***");
  });

  it("generates a valid EMV BR Code payload with amount and valid CRC16", () => {
    const payload = generatePixPayload({
      chave: "ana.bruno@nossossim.demo",
      nomeRecebedor: "Ana Clara e Bruno",
      cidade: "São Paulo",
      valor: 250.5,
      txid: "PRESENTE01",
      descricao: "Cota Lua de Mel"
    });

    expect(payload.startsWith("000201")).toBe(true);
    expect(payload).toContain("br.gov.bcb.pix");
    expect(payload).toContain("0124ana.bruno@nossossim.demo");
    expect(payload).toContain("52040000");
    expect(payload).toContain("5303986");
    expect(payload).toContain("5406250.50");
    expect(payload).toContain("5802BR");
    expect(payload).toContain("5917ANA CLARA E BRUNO");
    expect(payload).toContain("6009SAO PAULO");
    expect(payload).toContain("0510PRESENTE01");
    expect(payload).toMatch(/6304[0-9A-F]{4}$/);
    expect(verifyPixPayloadCrc(payload)).toBe(true);
  });

  it("omits tag 54 when amount is not provided or zero", () => {
    const payload = generatePixPayload({
      chave: "+5585999990000",
      nomeRecebedor: "Casal Teste",
      cidade: "Fortaleza"
    });

    expect(payload).not.toContain("540");
    expect(payload).toContain("0503***");
    expect(verifyPixPayloadCrc(payload)).toBe(true);
  });

  it("throws when PIX key is empty", () => {
    expect(() =>
      generatePixPayload({
        chave: "   ",
        nomeRecebedor: "Casal",
        cidade: "Recife"
      })
    ).toThrow();
  });

  it("detects corrupted CRC", () => {
    const payload = generatePixPayload({
      chave: "chave@teste.com",
      nomeRecebedor: "Casal",
      cidade: "Fortaleza",
      valor: 100
    });
    const tampered = payload.slice(0, -1) + (payload.endsWith("0") ? "1" : "0");
    expect(verifyPixPayloadCrc(tampered)).toBe(false);
  });
});

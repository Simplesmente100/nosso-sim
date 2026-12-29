/**
 * Gerador de PIX "copia e cola" (BR Code / EMV QRCPS-MPM) conforme padrão do Banco Central do Brasil.
 */

export interface PixPayloadInput {
  chave: string;
  nomeRecebedor: string;
  cidade: string;
  valor?: number;
  txid?: string;
  descricao?: string;
}

/**
 * Remove acentos e caracteres fora do ASCII imprimível exigido pelo EMV BR Code.
 */
export function sanitizePixText(input: string, maxLength: number): string {
  const normalized = input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return normalized.slice(0, maxLength);
}

/**
 * Sanitiza o txid: apenas letras e números, máximo 25 caracteres, padrão "***".
 */
export function sanitizeTxid(txid?: string): string {
  if (!txid) return "***";
  const cleaned = txid
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]/g, "")
    .slice(0, 25);
  return cleaned.length > 0 ? cleaned : "***";
}

function formatTlv(id: string, value: string): string {
  const len = value.length.toString().padStart(2, "0");
  return `${id}${len}${value}`;
}

/**
 * Calcula o CRC16-CCITT (polinômio 0x1021, valor inicial 0xFFFF) usado no campo 63 do BR Code.
 */
export function crc16ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/**
 * Gera o código PIX "copia e cola" (EMV BR Code) válido com CRC16.
 */
export function generatePixPayload(input: PixPayloadInput): string {
  const chave = input.chave.trim();
  if (!chave) {
    throw new Error("A chave PIX é obrigatória.");
  }

  const guiField = formatTlv("00", "br.gov.bcb.pix");
  const keyField = formatTlv("01", chave.slice(0, 77));

  let merchantAccountInfo = guiField + keyField;
  if (input.descricao) {
    // O campo 26 completo deve ter no máximo 99 caracteres
    const remaining = 99 - merchantAccountInfo.length - 4;
    if (remaining > 0) {
      const desc = sanitizePixText(input.descricao, remaining);
      if (desc) {
        merchantAccountInfo += formatTlv("02", desc);
      }
    }
  }

  const merchantName = sanitizePixText(input.nomeRecebedor || "NOSSO SIM", 25).toUpperCase() || "NOSSO SIM";
  const merchantCity = sanitizePixText(input.cidade || "BRASIL", 15).toUpperCase() || "BRASIL";
  const txid = sanitizeTxid(input.txid);

  let payload = "";
  payload += formatTlv("00", "01"); // Payload Format Indicator
  payload += formatTlv("26", merchantAccountInfo); // Merchant Account Information (PIX)
  payload += formatTlv("52", "0000"); // Merchant Category Code
  payload += formatTlv("53", "986"); // Transaction Currency (BRL)

  if (typeof input.valor === "number" && Number.isFinite(input.valor) && input.valor > 0) {
    payload += formatTlv("54", input.valor.toFixed(2));
  }

  payload += formatTlv("58", "BR"); // Country Code
  payload += formatTlv("59", merchantName); // Merchant Name
  payload += formatTlv("60", merchantCity); // Merchant City
  payload += formatTlv("62", formatTlv("05", txid)); // Additional Data Field (txid)
  payload += "6304"; // CRC16 header

  const crc = crc16ccitt(payload);
  return payload + crc;
}

/**
 * Verifica se o CRC16 de um BR Code PIX é válido.
 */
export function verifyPixPayloadCrc(payload: string): boolean {
  if (payload.length < 8) return false;
  const body = payload.slice(0, -4);
  const providedCrc = payload.slice(-4).toUpperCase();
  return crc16ccitt(body) === providedCrc;
}

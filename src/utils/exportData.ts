import type {
  GiftContribution,
  GravataContribution,
  GuestMessage,
  WeddingFullExport,
} from "../types/wedding";
import { formatCurrency, formatWeddingDate } from "./format";
import { neutralizeCsvFormula } from "./csvSafe";
import { buildMonogramSvg, deriveMonogramInitials } from "./monogram";

function csvCell(value: unknown): string {
  const s = neutralizeCsvFormula(value).replace(/"/g, '""');
  return `"${s}"`;
}

export function buildMessagesCsv(messages: GuestMessage[]): string {
  const header = ["Autor", "Mensagem", "Status", "Resposta do Casal", "Data"];
  const rows = messages.map((m) => [
    m.nome,
    m.mensagem,
    m.status,
    (m.resposta ?? ""),
    m.criado_em,
  ]);
  return "\uFEFF" + [header, ...rows].map((r) => r.map(csvCell).join(";")).join("\n");
}

export function buildContributionsCsv(
  gifts: GiftContribution[],
  gravata: GravataContribution[]
): string {
  const header = ["Origem", "Item", "Convidado", "Valor (R$)", "Valor Extra (R$)", "Status", "Mensagem", "Contato", "Data"];
  const rows = [
    ...gifts.map((c) => [
      "Lista de Presentes",
      c.nome_presente,
      c.nome_convidado,
      c.valor.toFixed(2),
      (c.valor_extra ?? 0).toFixed(2),
      c.status,
      c.mensagem,
      c.contato_convidado,
      c.criado_em,
    ]),
    ...gravata.map((g) => [
      "Gravata Digital",
      "Gravata",
      g.nome_convidado,
      g.valor.toFixed(2),
      "0.00",
      g.status,
      g.mensagem,
      g.contato_convidado,
      g.criado_em,
    ]),
  ];
  return "\uFEFF" + [header, ...rows].map((r) => r.map(csvCell).join(";")).join("\n");
}

export function serializeFullExportJson(payload: WeddingFullExport): string {
  return JSON.stringify(payload, null, 2);
}

function escapeHtml(s: string): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildKeepsakeHtml(payload: WeddingFullExport): string {
  const w = payload.casamento;
  const primary = w.cores?.primaria || "#B08D57";
  const initials = deriveMonogramInitials(w.nome_1, w.nome_2, w.monograma_iniciais);
  const monogramSvg = buildMonogramSvg({
    initials,
    style: w.monograma_estilo ?? "classico",
    primaryColor: primary,
  });
  const approvedMessages = payload.recados.filter((r) => r.status === "aprovado");
  const confirmedRsvps = payload.confirmacoes.filter((r) => r.vai_comparecer);
  const totalGifts = payload.contribuicoes.reduce((acc, c) => acc + c.valor + (c.valor_extra ?? 0), 0);
  const totalGravata = payload.gravata_contribuicoes.reduce((acc, g) => acc + g.valor, 0);

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Recordação — ${escapeHtml(w.nome_1)} &amp; ${escapeHtml(w.nome_2)}</title>
  <style>
    @page { size: A4; margin: 18mm; }
    body { font-family: Georgia, 'Times New Roman', serif; color: #292524; background: #fff; margin: 0; line-height: 1.6; }
    .cover { text-align: center; padding: 48px 24px; border: 2px solid ${primary}; border-radius: 16px; page-break-after: always; }
    .cover h1 { font-size: 36px; margin: 16px 0 8px; color: #1c1917; }
    .cover p { color: #57534e; font-size: 15px; }
    .section { margin-bottom: 32px; }
    .section h2 { font-size: 22px; color: ${primary}; border-bottom: 1px solid #e7e5e4; padding-bottom: 6px; margin-bottom: 14px; }
    .card { border: 1px solid #e7e5e4; border-radius: 10px; padding: 12px 14px; margin-bottom: 10px; break-inside: avoid; }
    .meta { font-family: sans-serif; font-size: 12px; color: #78716c; }
    .reply { margin-top: 8px; padding-left: 10px; border-left: 3px solid ${primary}; font-style: italic; font-size: 14px; }
    .stats { display: flex; gap: 16px; justify-content: center; flex-wrap: wrap; margin-top: 24px; font-family: sans-serif; font-size: 13px; }
    .stat { border: 1px solid #e7e5e4; border-radius: 10px; padding: 10px 16px; min-width: 120px; }
    .stat strong { display: block; font-size: 18px; color: ${primary}; }
    @media print { .no-print { display: none !important; } }
  </style>
</head>
<body>
  <div class="no-print" style="background:#FAF8F5;padding:12px 20px;border-bottom:1px solid #e7e5e4;display:flex;justify-content:space-between;align-items:center;font-family:sans-serif;font-size:13px;">
    <span>Recordação do site <strong>${escapeHtml(w.nome_1)} &amp; ${escapeHtml(w.nome_2)}</strong> — use Imprimir &gt; Salvar como PDF.</span>
    <button onclick="window.print()" style="background:${primary};color:#fff;border:none;border-radius:999px;padding:8px 18px;cursor:pointer;font-weight:600;">Imprimir / Salvar PDF</button>
  </div>

  <div class="cover">
    <div style="width:130px;margin:0 auto;">${monogramSvg}</div>
    <h1>${escapeHtml(w.nome_1)} &amp; ${escapeHtml(w.nome_2)}</h1>
    <p>${escapeHtml(formatWeddingDate(w.data))}</p>
    <p style="max-width:520px;margin:18px auto 0;">${escapeHtml(w.mensagem_boas_vindas || "")}</p>
    <div class="stats">
      <div class="stat"><strong>${confirmedRsvps.length}</strong>Confirmações</div>
      <div class="stat"><strong>${approvedMessages.length}</strong>Recados</div>
      <div class="stat"><strong>${formatCurrency(totalGifts + totalGravata)}</strong>Presentes &amp; Gravata</div>
    </div>
  </div>

  ${w.historia_texto ? `<div class="section">
    <h2>${escapeHtml(w.historia_titulo || "Nossa História")}</h2>
    <p style="white-space:pre-line;">${escapeHtml(w.historia_texto)}</p>
  </div>` : ""}

  ${payload.linha_tempo.length > 0 ? `<div class="section">
    <h2>Cronograma do Grande Dia</h2>
    ${payload.linha_tempo.map((item) => `<div class="card">
      <strong>${escapeHtml(item.hora)} — ${escapeHtml(item.titulo)}</strong>
      ${item.local ? `<div class="meta">${escapeHtml(item.local)}</div>` : ""}
      ${item.descricao ? `<p style="margin:6px 0 0;">${escapeHtml(item.descricao)}</p>` : ""}
    </div>`).join("")}
  </div>` : ""}

  <div class="section">
    <h2>Livro de Recados (${approvedMessages.length})</h2>
    ${approvedMessages.length === 0
      ? "<p class='meta'>Nenhum recado aprovado ainda.</p>"
      : approvedMessages.map((m) => `<div class="card">
          <strong>${escapeHtml(m.nome)}</strong>
          <p style="margin:6px 0 0;">${escapeHtml(m.mensagem)}</p>
          ${(m.resposta ?? "") ? `<div class="reply">Resposta do casal: ${escapeHtml((m.resposta ?? ""))}</div>` : ""}
        </div>`).join("")}
  </div>

  <div class="section">
    <h2>Presentes &amp; Gravata Digital</h2>
    ${payload.contribuicoes.length + payload.gravata_contribuicoes.length === 0
      ? "<p class='meta'>Nenhuma contribuição registrada.</p>"
      : [
          ...payload.contribuicoes.map((c) => `<div class="card">
            <strong>${escapeHtml(c.nome_convidado)}</strong> — ${escapeHtml(c.nome_presente)} (${formatCurrency(c.valor + (c.valor_extra ?? 0))})
            ${c.mensagem ? `<p style="margin:4px 0 0;">"${escapeHtml(c.mensagem)}"</p>` : ""}
          </div>`),
          ...payload.gravata_contribuicoes.map((g) => `<div class="card">
            <strong>${escapeHtml(g.nome_convidado)}</strong> — Gravata Digital (${formatCurrency(g.valor)})
            ${g.mensagem ? `<p style="margin:4px 0 0;">"${escapeHtml(g.mensagem)}"</p>` : ""}
          </div>`),
        ].join("")}
  </div>
</body>
</html>`;
}

export function triggerTextDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

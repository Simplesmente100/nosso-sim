import { BookHeart, Download, FileJson, FileSpreadsheet, Printer } from "lucide-react";
import { useState } from "react";
import { dataService } from "../../services";
import {
  buildContributionsCsv,
  buildKeepsakeHtml,
  buildMessagesCsv,
  serializeFullExportJson,
  triggerTextDownload,
} from "../../utils/exportData";
import { useDashboard } from "./DashboardLayout";

export function DashboardExportPage() {
  const { wedding } = useDashboard();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function handleJsonBackup() {
    setBusy("json");
    setMessage("");
    try {
      const payload = await dataService.buildFullWeddingExport(wedding.id);
      const json = serializeFullExportJson(payload);
      triggerTextDownload(`backup-nosso-sim-${wedding.slug}.json`, json, "application/json;charset=utf-8");
      setMessage("Backup completo em JSON baixado com sucesso!");
    } finally {
      setBusy(null);
    }
  }

  async function handleKeepsakePrint() {
    setBusy("pdf");
    setMessage("");
    try {
      const payload = await dataService.buildFullWeddingExport(wedding.id);
      const html = buildKeepsakeHtml(payload);
      const win = window.open("", "_blank");
      if (win) {
        win.document.write(html);
        win.document.close();
      } else {
        triggerTextDownload(`recordacao-${wedding.slug}.html`, html, "text/html;charset=utf-8");
      }
      setMessage("Recordação do site pronta! Use Imprimir > Salvar como PDF para guardar para sempre.");
    } finally {
      setBusy(null);
    }
  }

  async function handleMessagesCsv() {
    setBusy("msg");
    try {
      const msgs = await dataService.getAllMessages(wedding.id);
      triggerTextDownload(`recados-${wedding.slug}.csv`, buildMessagesCsv(msgs), "text/csv;charset=utf-8");
      setMessage("Planilha de recados (CSV) baixada!");
    } finally {
      setBusy(null);
    }
  }

  async function handleContributionsCsv() {
    setBusy("contrib");
    try {
      const [gifts, gravata] = await Promise.all([
        dataService.getContributions(wedding.id),
        dataService.getGravataContributions(wedding.id),
      ]);
      triggerTextDownload(
        `presentes-e-gravata-${wedding.slug}.csv`,
        buildContributionsCsv(gifts, gravata),
        "text/csv;charset=utf-8"
      );
      setMessage("Planilha de presentes e gravata (CSV) baixada!");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-stone-900">Exportação de Dados &amp; Recordação</h1>
        <p className="text-sm text-stone-500">
          Salve uma cópia completa dos seus dados (backup / LGPD) ou gere o livro de recordações com todos os recados em PDF.
        </p>
      </div>

      {message && (
        <div className="px-4 py-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-stone-200 p-6 flex flex-col">
          <div className="w-10 h-10 rounded-xl bg-[#B08D57]/15 text-[#B08D57] flex items-center justify-center mb-4">
            <BookHeart className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-semibold text-stone-900 mb-1">Recordação do Site &amp; Livro de Recados (PDF)</h2>
          <p className="text-xs text-stone-600 mb-5 flex-1">
            Gera uma versão diagramada para impressão ou PDF com capa, monograma, nossa história, cronograma, todos os recados aprovados com respostas e agradecimentos de presentes.
          </p>
          <button
            type="button"
            disabled={busy !== null}
            onClick={handleKeepsakePrint}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#B08D57] text-white text-sm font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            {busy === "pdf" ? "Gerando recordação..." : "Abrir recordação para PDF / Impressão"}
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-6 flex flex-col">
          <div className="w-10 h-10 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center mb-4">
            <FileJson className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-semibold text-stone-900 mb-1">Backup Completo (JSON)</h2>
          <p className="text-xs text-stone-600 mb-5 flex-1">
            Exporta absolutamente tudo do casamento (configurações, eventos, linha do tempo, convidados, RSVPs, presentes, gravata, recados, checklist, orçamento e enquetes) em um único arquivo JSON.
          </p>
          <button aria-label="Baixar"
            type="button"
            disabled={busy !== null}
            onClick={handleJsonBackup}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {busy === "json" ? "Exportando..." : "Baixar backup completo (.json)"}
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-6 flex flex-col">
          <div className="w-10 h-10 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center mb-4">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <h2 className="text-base font-semibold text-stone-900 mb-1">Recados em Planilha (CSV)</h2>
          <p className="text-xs text-stone-600 mb-4 flex-1">
            Baixe todos os recados recebidos (aprovados, pendentes e ocultos) compatível com Excel e Google Sheets.
          </p>
          <button
            type="button"
            disabled={busy !== null}
            onClick={handleMessagesCsv}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full border border-stone-300 text-stone-700 text-xs font-medium hover:bg-stone-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar recados (.csv)
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-6 flex flex-col">
          <div className="w-10 h-10 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center mb-4">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <h2 className="text-base font-semibold text-stone-900 mb-1">Presentes &amp; Gravata Digital (CSV)</h2>
          <p className="text-xs text-stone-600 mb-4 flex-1">
            Relatório unificado de todas as contribuições via PIX da lista de presentes e da gravata digital.
          </p>
          <button
            type="button"
            disabled={busy !== null}
            onClick={handleContributionsCsv}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full border border-stone-300 text-stone-700 text-xs font-medium hover:bg-stone-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar contribuições (.csv)
          </button>
        </div>
      </div>
    </div>
  );
}

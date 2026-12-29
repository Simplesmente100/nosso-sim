import { Calculator, Check, Copy, PlusCircle, UtensilsCrossed } from "lucide-react";
import { useMemo, useState } from "react";
import { dataService } from "../../services";
import { formatCurrency } from "../../utils/format";
import {
  calculateBuffetQuantities,
  calculateWeddingCostEstimate,
  type BuffetStyle,
  type DrinkProfile,
  type WeddingRegion,
  type WeddingStyle
} from "../../utils/planning";
import { useDashboard } from "./DashboardLayout";

export function DashboardCalculatorsPage() {
  const { wedding, updateWeddingState } = useDashboard();
  const [tab, setTab] = useState<"custos" | "buffet">("custos");

  // Calculadora de custos
  const [convidadosCusto, setConvidadosCusto] = useState(120);
  const [regiao, setRegiao] = useState<WeddingRegion>("sudeste_capital");
  const [estiloCusto, setEstiloCusto] = useState<WeddingStyle>("classico");
  const [importing, setImporting] = useState(false);
  const [importMsg, setImportMsg] = useState("");

  // Calculadora de comidas e bebidas
  const [convidadosBuffet, setConvidadosBuffet] = useState(120);
  const [duracaoHoras, setDuracaoHoras] = useState(6);
  const [estiloBuffet, setEstiloBuffet] = useState<BuffetStyle>("jantar");
  const [perfilBebida, setPerfilBebida] = useState<DrinkProfile>("moderado");
  const [copiedBuffet, setCopiedBuffet] = useState(false);

  const costEstimate = useMemo(
    () =>
      calculateWeddingCostEstimate({
        convidados: convidadosCusto,
        regiao,
        estilo: estiloCusto
      }),
    [convidadosCusto, regiao, estiloCusto]
  );

  const buffetItems = useMemo(
    () =>
      calculateBuffetQuantities({
        convidados: convidadosBuffet,
        duracaoHoras,
        estilo: estiloBuffet,
        perfilBebida
      }),
    [convidadosBuffet, duracaoHoras, estiloBuffet, perfilBebida]
  );

  const handleImportToBudget = async () => {
    setImporting(true);
    setImportMsg("");
    try {
      await dataService.addBudgetItemsBatch(
        wedding.id,
        costEstimate.linhas.map((l) => ({
          categoria: l.categoria,
          descricao: `Estimativa: ${l.descricao}`,
          fornecedor: "",
          valor_previsto: l.valor,
          valor_contratado: 0,
          valor_pago: 0,
          vencimento: null,
          status: "orcando",
          notas: `Gerado pela calculadora (${convidadosCusto} convidados, estilo ${estiloCusto})`
        }))
      );
      if (wedding.orcamento_meta === 0) {
        const updated = await dataService.updateWedding(wedding.id, {
          orcamento_meta: costEstimate.total + costEstimate.reservaSugerida
        });
        updateWeddingState(updated);
      }
      setImportMsg("Estimativa importada com sucesso para o seu Planejador de Orçamento!");
    } finally {
      setImporting(false);
    }
  };

  const handleCopyBuffet = async () => {
    const text = [
      `Estimativa de Comidas, Bebidas e Doces — ${wedding.nome_1} & ${wedding.nome_2}`,
      `Convidados: ${convidadosBuffet} • Duração: ${duracaoHoras}h`,
      "",
      ...buffetItems.map((i) => `• ${i.nome}: ${i.quantidade} ${i.unidade} (${i.observacao})`)
    ].join("\n");
    await navigator.clipboard.writeText(text);
    setCopiedBuffet(true);
    window.setTimeout(() => setCopiedBuffet(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-stone-900">
          Calculadoras do Casamento
        </h1>
        <p className="text-sm text-stone-600 mt-1">
          Estime o investimento total da festa e as quantidades ideais de comidas, bebidas e doces.
        </p>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab("custos")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition ${
            tab === "custos"
              ? "bg-stone-900 text-white"
              : "bg-white border border-stone-200 text-stone-700 hover:bg-stone-50"
          }`}
        >
          <Calculator className="w-4 h-4" />
          Calculadora de Custos
        </button>
        <button
          type="button"
          onClick={() => setTab("buffet")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition ${
            tab === "buffet"
              ? "bg-stone-900 text-white"
              : "bg-white border border-stone-200 text-stone-700 hover:bg-stone-50"
          }`}
        >
          <UtensilsCrossed className="w-4 h-4" />
          Comidas, Bebidas & Doces
        </button>
      </div>

      {tab === "custos" ? (
        <div className="space-y-6">
          <div className="rounded-3xl bg-white border border-stone-200 p-6 grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="DashboardCalculatorsPage-1" className="block text-xs font-medium text-stone-600 mb-1">
                Número de convidados: <strong>{convidadosCusto}</strong>
              </label>
              <input id="DashboardCalculatorsPage-1"
                type="range"
                min={20}
                max={400}
                step={10}
                value={convidadosCusto}
                onChange={(e) => setConvidadosCusto(Number(e.target.value))}
                className="w-full accent-[#B08D57]"
              />
              <input
                type="number"
                min={10}
                max={1000}
                value={convidadosCusto}
                onChange={(e) => setConvidadosCusto(Math.max(10, Number(e.target.value) || 10))}
                className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="DashboardCalculatorsPage-b1" className="block text-xs font-medium text-stone-600 mb-1">Região / Cidade</label>
              <select id="DashboardCalculatorsPage-b1"
                value={regiao}
                onChange={(e) => setRegiao(e.target.value as WeddingRegion)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
              >
                <option value="sudeste_capital">Capitais do Sudeste (SP, RJ, BH)</option>
                <option value="sul_centro">Sul e Centro-Oeste</option>
                <option value="nordeste_norte">Nordeste e Norte</option>
                <option value="interior">Cidades do interior</option>
              </select>
            </div>
            <div>
              <label htmlFor="DashboardCalculatorsPage-b2" className="block text-xs font-medium text-stone-600 mb-1">Estilo da festa</label>
              <select id="DashboardCalculatorsPage-b2"
                value={estiloCusto}
                onChange={(e) => setEstiloCusto(e.target.value as WeddingStyle)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
              >
                <option value="intimista">Intimista / Mini Wedding</option>
                <option value="classico">Clássico tradicional</option>
                <option value="sofisticado">Sofisticado</option>
                <option value="luxo">Alto padrão / Luxo</option>
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div className="rounded-3xl bg-[#B08D57]/10 border border-[#B08D57]/30 p-5">
              <p className="text-xs text-[#8A6C3D] font-medium">Estimativa total</p>
              <p className="text-3xl font-semibold text-[#8A6C3D] mt-1">
                {formatCurrency(costEstimate.total)}
              </p>
            </div>
            <div className="rounded-3xl bg-white border border-stone-200 p-5">
              <p className="text-xs text-stone-500">Média por convidado</p>
              <p className="text-3xl font-semibold text-stone-900 mt-1">
                {formatCurrency(costEstimate.porConvidado)}
              </p>
            </div>
            <div className="rounded-3xl bg-white border border-stone-200 p-5">
              <p className="text-xs text-stone-500">Reserva sugerida (10%)</p>
              <p className="text-3xl font-semibold text-stone-900 mt-1">
                {formatCurrency(costEstimate.reservaSugerida)}
              </p>
            </div>
          </div>

          {importMsg && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
              {importMsg}
            </div>
          )}

          <div className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold text-stone-900">Divisão sugerida por categoria</h2>
              <button
                type="button"
                onClick={() => void handleImportToBudget()}
                disabled={importing}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#B08D57] text-white text-xs font-medium hover:bg-[#997845] disabled:opacity-50"
              >
                <PlusCircle className="w-4 h-4" />
                {importing ? "Importando..." : "Importar para o Orçamento"}
              </button>
            </div>
            <div className="divide-y divide-stone-100">
              {costEstimate.linhas.map((l) => (
                <div key={l.categoria} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-stone-900">
                      {l.categoria} <span className="text-xs text-stone-400">({l.percentual}%)</span>
                    </p>
                    <p className="text-xs text-stone-500">{l.descricao}</p>
                  </div>
                  <span className="text-sm font-semibold text-stone-900 shrink-0">
                    {formatCurrency(l.valor)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="rounded-3xl bg-white border border-stone-200 p-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="DashboardCalculatorsPage-b3" className="block text-xs font-medium text-stone-600 mb-1">Convidados</label>
              <input id="DashboardCalculatorsPage-b3"
                type="number"
                min={10}
                max={1500}
                value={convidadosBuffet}
                onChange={(e) => setConvidadosBuffet(Math.max(10, Number(e.target.value) || 10))}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="DashboardCalculatorsPage-b4" className="block text-xs font-medium text-stone-600 mb-1">Duração (horas)</label>
              <input id="DashboardCalculatorsPage-b4"
                type="number"
                min={2}
                max={12}
                value={duracaoHoras}
                onChange={(e) => setDuracaoHoras(Math.max(2, Math.min(12, Number(e.target.value) || 6)))}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="DashboardCalculatorsPage-b5" className="block text-xs font-medium text-stone-600 mb-1">Tipo de serviço</label>
              <select id="DashboardCalculatorsPage-b5"
                value={estiloBuffet}
                onChange={(e) => setEstiloBuffet(e.target.value as BuffetStyle)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
              >
                <option value="jantar">Jantar completo</option>
                <option value="coquetel">Coquetel volante</option>
                <option value="churrasco">Churrasco / Almoço</option>
                <option value="brunch">Brunch / Manhã</option>
              </select>
            </div>
            <div>
              <label htmlFor="DashboardCalculatorsPage-b6" className="block text-xs font-medium text-stone-600 mb-1">Perfil de bebidas</label>
              <select id="DashboardCalculatorsPage-b6"
                value={perfilBebida}
                onChange={(e) => setPerfilBebida(e.target.value as DrinkProfile)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
              >
                <option value="moderado">Consumo moderado</option>
                <option value="animado">Festa bem animada (+35%)</option>
                <option value="sem_alcool">Sem bebidas alcoólicas</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => void handleCopyBuffet()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-stone-300 bg-white text-stone-700 text-xs font-medium hover:bg-stone-50"
            >
              {copiedBuffet ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              {copiedBuffet ? "Lista copiada!" : "Copiar lista de quantidades"}
            </button>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {(["Comidas", "Doces & Bolo", "Bebidas"] as const).map((grupo) => (
              <div key={grupo} className="rounded-3xl bg-white border border-stone-200 p-5 space-y-3">
                <h3 className="font-semibold text-stone-900 border-b border-stone-100 pb-2">
                  {grupo}
                </h3>
                <div className="space-y-3">
                  {buffetItems
                    .filter((i) => i.grupo === grupo)
                    .map((item) => (
                      <div key={item.nome} className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-medium text-stone-800">{item.nome}</p>
                          <p className="text-xs text-stone-500">{item.observacao}</p>
                        </div>
                        <span className="shrink-0 px-2.5 py-1 rounded-full bg-[#B08D57]/12 text-[#8A6C3D] text-xs font-semibold">
                          {item.quantidade} {item.unidade}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// M34: verificação pós-publicação contra o site no ar e o Supabase real.
// Uso: npm run smoke:live            (usa https://nosso-sim-casamento.netlify.app)
//      SMOKE_URL=https://... npm run smoke:live
import { chromium } from "@playwright/test";

const BASE = (process.env.SMOKE_URL || "https://nosso-sim-casamento.netlify.app").replace(/\/$/, "");
const SAMPLE = "ana-e-bruno";
const results = [];

function record(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(`${ok ? "OK   " : "FALHA"} ${name}${detail ? ` — ${detail}` : ""}`);
}

async function check(name, fn) {
  try {
    const detail = await fn();
    record(name, true, detail || "");
  } catch (err) {
    record(name, false, err instanceof Error ? err.message.split("\n")[0] : String(err));
  }
}

const browser = await chromium.launch();
const context = await browser.newContext({ locale: "pt-BR", viewport: { width: 1366, height: 800 } });
const page = await context.newPage();
const consoleErrors = [];
page.on("pageerror", (e) => consoleErrors.push(e.message));

async function open(path) {
  await page.goto(`${BASE}/${path}`, { waitUntil: "networkidle", timeout: 45_000 });
}

await check("página inicial carrega", async () => {
  await open("");
  await page.getByRole("heading", { level: 1 }).waitFor({ timeout: 20_000 });
  const h1 = await page.getByRole("heading", { level: 1 }).innerText();
  return h1.replace(/\s+/g, " ");
});

await check("página inicial destaca lista sem taxa e 12 temas", async () => {
  await page.getByTestId("zero-fee-section").waitFor({ timeout: 10_000 });
  const text = await page.locator("body").innerText();
  if (!/12 temas elegantes/.test(text)) throw new Error("texto '12 temas' não encontrado");
  if (/5 temas elegantes/.test(text)) throw new Error("ainda diz '5 temas'");
});

await check("link 'Ver site exemplo' abre o site de Ana Clara & Bruno", async () => {
  await page.getByRole("link", { name: "Ver site exemplo (Ana & Bruno)" }).click();
  await page.waitForURL(new RegExp(`#/casal/${SAMPLE}`), { timeout: 15_000 });
  await page.getByText("Ana Clara").first().waitFor({ timeout: 20_000 });
  if (await page.getByRole("heading", { name: "Site não encontrado" }).count()) throw new Error("Site não encontrado");
  await page.getByTestId("sample-banner").waitFor({ timeout: 10_000 });
  return "com faixa 'Site de exemplo'";
});

for (const sub of ["historia", "evento", "padrinhos", "fotos", "presentes", "recados", "album", "gravata"]) {
  await check(`site exemplo: /${sub}`, async () => {
    await open(`#/casal/${SAMPLE}/${sub}`);
    await page.locator("main").first().waitFor({ timeout: 20_000 });
    if (await page.getByRole("heading", { name: "Site não encontrado" }).count()) throw new Error("Site não encontrado");
    if (sub === "recados") {
      await page.getByTestId("sample-site-notice").waitFor({ timeout: 10_000 });
      if (await page.getByRole("button", { name: "Enviar recado" }).count()) throw new Error("formulário de recado ativo no exemplo");
    }
  });
}

await check("site exemplo: confirmação de presença desativada com aviso", async () => {
  await open(`#/casal/${SAMPLE}/confirmar`);
  await page.getByTestId("sample-site-notice").waitFor({ timeout: 20_000 });
  if (await page.getByRole("button", { name: /Confirmar presença|Enviar confirmação/i }).count()) {
    throw new Error("formulário de RSVP ativo no exemplo");
  }
});

await check("imagens do site exemplo carregam", async () => {
  const res = await page.request.get(`${BASE}/exemplo/capa.svg`);
  if (!res.ok()) throw new Error(`capa.svg HTTP ${res.status()}`);
  await open(`#/casal/${SAMPLE}/fotos`);
  await page.locator("main img").first().waitFor({ timeout: 20_000 });
  const broken = await page.locator("main img").evaluateAll((imgs) =>
    imgs.filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.getAttribute("src"))
  );
  if (broken.length) throw new Error(`imagens quebradas: ${broken.join(", ")}`);
});

await check("busca sem termo lista sites publicados, incluindo o exemplo", async () => {
  await open("#/buscar");
  await page.getByTestId("search-results").waitFor({ timeout: 20_000 });
  const body = await page.locator("main").innerText();
  if (/Nenhum site encontrado para “”/.test(body)) throw new Error("mensagem de busca vazia");
  const links = await page.getByTestId("search-results").locator("a").count();
  if (!links) throw new Error("nenhum resultado");
  if (!(await page.getByTestId("search-results").locator(`a[href$="/casal/${SAMPLE}"]`).count())) {
    throw new Error("site exemplo não aparece na busca");
  }
  return `${links} site(s) listado(s)`;
});

await check("busca por nome encontra o exemplo", async () => {
  await page.getByRole("searchbox").fill("Ana Clara");
  await page.getByTestId("search-results").locator(`a[href$="/casal/${SAMPLE}"]`).waitFor({ timeout: 10_000 });
});

await check("página de entrar carrega", async () => {
  await open("#/entrar");
  await page.getByLabel(/E-mail/).first().waitFor({ timeout: 20_000 });
  await page.getByRole("button", { name: /Entrar/ }).first().waitFor({ timeout: 10_000 });
});

await check("página de criar site carrega", async () => {
  await open("#/criar");
  await page.getByLabel("Nome 1 *").waitFor({ timeout: 20_000 });
});

await check("site inexistente mostra 'Site não encontrado'", async () => {
  await open("#/casal/nao-existe-smoke-xyz");
  await page.getByRole("heading", { name: "Site não encontrado" }).waitFor({ timeout: 20_000 });
});

await check("aviso de armazenamento não é fixo sobre o conteúdo", async () => {
  await open(`#/casal/${SAMPLE}/confirmar`);
  const notice = page.getByTestId("storage-notice");
  if (await notice.count()) {
    const pos = await notice.evaluate((el) => getComputedStyle(el).position);
    if (pos === "fixed") throw new Error("aviso ainda é fixed");
  }
});

await check("cabeçalho do site do casal em 1366 px sem corte", async () => {
  await open(`#/casal/${SAMPLE}`);
  const brand = page.locator("header a").first();
  const cut = await brand.evaluate((el) =>
    Array.from(el.querySelectorAll("span")).some((s) => s.scrollWidth > s.clientWidth + 1)
  );
  if (cut) throw new Error("nomes cortados");
  const nav = page.getByRole("navigation", { name: "Navegação do casamento" }).first();
  const overflow = await nav.evaluate((el) => el.scrollWidth > el.clientWidth + 1);
  if (overflow) throw new Error("menu com rolagem horizontal");
});

await check("sem erros de JavaScript na página", async () => {
  if (consoleErrors.length) throw new Error(consoleErrors.slice(0, 3).join(" | "));
});

await browser.close();

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} verificações passaram em ${BASE}`);
process.exit(failed.length ? 1 : 0);

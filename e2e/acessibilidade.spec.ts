import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function audit(page: Page, name: string) {
  await page.waitForLoadState("networkidle").catch(() => undefined);
  await page.waitForTimeout(800);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"])
    .analyze();
  const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  const summary = results.violations.map(
    (v) => `${v.impact} ${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 4).map((n) => n.target.join(" ") + " :: " + (n.failureSummary ?? "").replace(/\s+/g, " ").slice(0, 140)).join(" | ")}`
  );
  console.log(`AXE ${name}: ${results.violations.length} violações, ${bad.length} sérias/críticas\n  ${summary.join("\n  ")}`);
  return bad;
}

async function loginDemo(page: Page) {
  await page.goto("/#/entrar");
  await page.getByRole("button", { name: /Entrar com 1 clique/ }).click();
  await expect(page).toHaveURL(/#\/painel/);
}

const publicPages: [string, string][] = [
  ["landing", "/"],
  ["criar", "/#/criar"],
  ["entrar", "/#/entrar"],
  ["buscar", "/#/buscar"],
  ["ajuda", "/#/ajuda"],
  ["blog", "/#/blog"],
  ["fornecedores", "/#/fornecedores"],
  ["casal-inicio", "/#/casal/ana-e-bruno"],
  ["casal-presentes", "/#/casal/ana-e-bruno/presentes"],
  ["casal-rsvp", "/#/casal/ana-e-bruno/confirmar"],
  ["casal-recados", "/#/casal/ana-e-bruno/recados"],
  ["casal-evento", "/#/casal/ana-e-bruno/evento"]
];

for (const [name, url] of publicPages) {
  test(`axe: ${name}`, async ({ page }) => {
    await page.goto(url);
    const bad = await audit(page, name);
    expect(bad.map((v) => v.id)).toEqual([]);
  });
}

const dashPages = ["", "/primeiros-passos", "/site", "/confirmacoes", "/presentes", "/recados", "/checklist", "/orcamento", "/fotos", "/conta"];
for (const p of dashPages) {
  test(`axe: painel${p || "/visao-geral"}`, async ({ page }) => {
    await loginDemo(page);
    await page.goto(`/#/painel${p}`);
    const bad = await audit(page, `painel${p}`);
    expect(bad.map((v) => v.id)).toEqual([]);
  });
}

test("axe: admin", async ({ page }) => {
  await loginDemo(page);
  await page.goto("/#/admin");
  const bad = await audit(page, "admin");
  expect(bad.map((v) => v.id)).toEqual([]);
});

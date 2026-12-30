import { expect, test, type Page } from "@playwright/test";

const DEMO_SLUG = "ana-e-bruno";

async function signupCouple(page: Page, slug: string) {
  await page.goto("/#/criar");
  await page.getByLabel("Nome 1 *").fill("Clara");
  await page.getByLabel("Nome 2 *").fill("Lucas");
  await page.getByLabel(/Endereço do site/).fill(slug);
  await page.getByLabel(/Data do casamento/).fill("2027-11-20");
  await page.getByLabel(/E-mail do casal/).fill(`${slug}@exemplo.com`);
  await page.getByLabel(/Senha/).fill("senha123");
  await page.getByRole("checkbox", { name: /Li e aceito/ }).check();
  await page.getByRole("button", { name: "Criar meu site de casamento" }).click();
  await expect(page.getByTestId("onboarding")).toBeVisible();
}

test("M01/M02: site exemplo abre e a busca sem termo lista os sites publicados", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Ver site exemplo (Ana & Bruno)" }).click();
  await expect(page.getByRole("heading", { name: "Site não encontrado" })).toHaveCount(0);
  await expect(page.getByText("Ana Clara").first()).toBeVisible();

  await page.goto("/#/buscar");
  await expect(page.getByTestId("search-results")).toBeVisible();
  await expect(page.getByRole("link", { name: /Ana Clara/ })).toBeVisible();
  await expect(page.getByText("Nenhum site encontrado para")).toHaveCount(0);
  await page.getByRole("searchbox").fill("zzzz-inexistente");
  await expect(page.getByTestId("search-empty")).toContainText("Nenhum site encontrado para “zzzz-inexistente”");
});

test("M03: site novo nasce como rascunho e o casal consegue pré-visualizar", async ({ page }) => {
  await signupCouple(page, "rascunho-e2e");
  await page.getByRole("button", { name: "Pular assistente e ir ao painel" }).click();
  await expect(page).toHaveURL(/#\/painel$/);
  await expect(page.getByText("Rascunho privado").first()).toBeVisible();
  await page.goto("/#/casal/rascunho-e2e");
  await expect(page.getByTestId("draft-banner")).toBeVisible();
});

test("M04/M05: casal novo sem local não vê clima de Brasília nem 'Local a definir'", async ({ page }) => {
  await signupCouple(page, "sem-local-e2e");
  await page.goto("/#/casal/sem-local-e2e");
  await expect(page.getByText("Clara").first()).toBeVisible();
  await expect(page.getByText(/Brasília/)).toHaveCount(0);
  await page.goto("/#/casal/sem-local-e2e/evento");
  await expect(page.getByText("Cerimônia").first()).toBeVisible();
  await expect(page.getByText("Local a definir")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Google Maps/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Waze/ })).toHaveCount(0);
  await expect(page.getByText(/Brasília/)).toHaveCount(0);
});

test("M06: cabeçalho do site do casal não corta nomes nem esconde itens sem indicação", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "menu de computador");
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto(`/#/casal/${DEMO_SLUG}`);
  const brand = page.locator("header a").first();
  await expect(brand).toBeVisible();
  const truncated = await brand.locator("span.truncate").evaluateAll((els) =>
    els.some((el) => (el as HTMLElement).scrollWidth > (el as HTMLElement).clientWidth + 1)
  );
  expect(truncated).toBe(false);
  await expect(brand).toContainText("Ana Clara");
  await expect(brand).toContainText("Bruno");
  const nav = page.getByRole("navigation", { name: "Navegação do casamento" }).first();
  const overflow = await nav.evaluate((el) => el.scrollWidth > el.clientWidth + 1);
  expect(overflow).toBe(false);
  const more = page.getByRole("button", { name: "Mais" });
  if (await more.isVisible()) {
    await more.click();
    await expect(more).toHaveAttribute("aria-expanded", "true");
  }
});

test("M07: aviso de armazenamento não cobre o conteúdo", async ({ page }) => {
  await page.goto(`/#/casal/${DEMO_SLUG}/confirmar`);
  const notice = page.getByTestId("storage-notice");
  await expect(notice).toBeVisible();
  const position = await notice.evaluate((el) => getComputedStyle(el).position);
  expect(position).not.toBe("fixed");
  await notice.getByRole("button", { name: "Entendi" }).click();
  await expect(notice).toHaveCount(0);
});

test("M12: página inicial destaca a lista sem taxa e fala em 12 temas", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("zero-fee-section")).toContainText("0%");
  await expect(page.getByRole("heading", { name: /12 temas elegantes/ })).toBeVisible();
});

import { expect, test, type Page } from "@playwright/test";

const DEMO_SLUG = "ana-e-bruno";

test.beforeEach(async ({ page }) => {
  // Fecha o aviso de armazenamento, que fica fixo no rodapé e pode cobrir botões.
  await page.addInitScript(() => {
    try {
      window.localStorage.setItem("nosso_sim_aviso_armazenamento_v1", "1");
    } catch {
      // ignore
    }
  });
});

async function loginDemo(page: Page) {
  await page.goto("/#/entrar");
  await page.getByRole("button", { name: /Entrar com 1 clique/ }).click();
  await expect(page).toHaveURL(/#\/painel/);
}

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
}

async function openMobileMenuIfNeeded(page: Page) {
  const btn = page.getByRole("button", { name: "Menu do painel" });
  if (await btn.isVisible()) {
    const link = page.getByRole("link", { name: "Convidados & RSVP" });
    if (!(await link.isVisible())) await btn.click();
  }
}

test("landing carrega com selo Beta e link para criar site", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("Beta", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Modo demonstração:")).toBeVisible();
  await expect(page.locator("main")).toHaveCount(1);
});

test("cadastro cria o site e abre o assistente de primeiros passos", async ({ page }) => {
  await signupCouple(page, "clara-e-lucas-e2e");
  await expect(page).toHaveURL(/#\/painel\/primeiros-passos/);
  await expect(page.getByTestId("onboarding")).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "Progresso dos primeiros passos" })).toBeVisible();
});

test("onboarding: percorre, pula, retoma e conclui", async ({ page }) => {
  await signupCouple(page, "onb-e2e");
  await expect(page.getByTestId("onboarding")).toBeVisible();

  // nomes
  await page.getByLabel("Nome 1", { exact: true }).fill("Clara");
  await page.getByRole("button", { name: /Salvar e continuar/ }).click();
  // data
  await expect(page.getByRole("heading", { name: "Data e horário" })).toBeVisible();
  await page.getByRole("button", { name: /Salvar e continuar/ }).click();
  // local
  await expect(page.getByRole("heading", { name: "Cidade e local" })).toBeVisible();
  await page.getByLabel("Cidade", { exact: true }).fill("Fortaleza, CE");
  await page.getByLabel("Local da cerimônia").fill("Igreja de Teste");
  await page.getByRole("button", { name: /Salvar e continuar/ }).click();
  // tema
  await expect(page.getByRole("heading", { name: "Tema do site" })).toBeVisible();
  await page.getByText("Botânico & Campo").click();
  await page.getByRole("button", { name: /Salvar e continuar/ }).click();
  // pix: pula este passo
  await expect(page.getByRole("heading", { name: "Chave PIX" })).toBeVisible();
  await page.getByRole("button", { name: "Pular este passo" }).click();

  // sai e retoma de onde parou
  await page.goto("/#/painel");
  await expect(page).toHaveURL(/#\/painel\/primeiros-passos/);
  await expect(page.getByRole("heading", { name: "Primeira lista de presentes" })).toBeVisible();
  await page.getByRole("button", { name: /Adicionar lista e continuar/ }).click();

  // publicar
  await expect(page.getByRole("heading", { name: "Publicar o site" })).toBeVisible();
  await expect(page.getByText("Chave PIX", { exact: false }).last()).toBeVisible();
  await page.getByRole("button", { name: "Concluir" }).click();
  await expect(page.getByTestId("onboarding-done")).toBeVisible();

  await page.goto("/#/painel");
  await expect(page).toHaveURL(/#\/painel$/);
  await expect(page.getByTestId("onboarding-card")).toBeVisible();

  await page.goto("/#/casal/onb-e2e/evento");
  await expect(page.getByText("Igreja de Teste").first()).toBeVisible();
});

test("onboarding pode ser pulado inteiro e retomado pelo painel", async ({ page }) => {
  await signupCouple(page, "pular-e2e");
  await page.getByRole("button", { name: "Pular assistente e ir ao painel" }).click();
  await expect(page).toHaveURL(/#\/painel$/);
  await expect(page.getByRole("link", { name: "Retomar assistente" })).toBeVisible();
  await page.getByRole("link", { name: "Retomar assistente" }).click();
  await expect(page.getByTestId("onboarding")).toBeVisible();
});

test("casal edita o site pelo painel", async ({ page }) => {
  await loginDemo(page);
  await page.goto("/#/painel/site");
  await page.getByRole("button", { name: "Textos & História" }).click();
  const msg = page.getByLabel("Mensagem de boas-vindas");
  await msg.fill("Mensagem editada pelo teste E2E");
  await page.getByRole("button", { name: "Salvar textos" }).click();
  await page.goto(`/#/casal/${DEMO_SLUG}`);
  await expect(page.getByText("Mensagem editada pelo teste E2E")).toBeVisible();
});

test("site público do casal mostra nomes e navegação", async ({ page }) => {
  await page.goto(`/#/casal/${DEMO_SLUG}`);
  await expect(page.getByRole("heading", { level: 1 }).first()).toContainText(/Ana/);
  await expect(page.locator("main")).toHaveCount(1);
  await page.goto(`/#/casal/${DEMO_SLUG}/presentes`);
  await expect(page.getByRole("heading", { name: "Presenteie os Noivos" })).toBeVisible();
});

test("convidado confirma presença (RSVP)", async ({ page }) => {
  await page.goto(`/#/casal/${DEMO_SLUG}/confirmar`);
  await page.getByLabel(/Nome completo|Seu nome/).first().fill("Convidado E2E RSVP");
  await page.getByRole("button", { name: "Confirmar Presença" }).click();
  await expect(page.getByRole("heading", { name: "Presença confirmada!" })).toBeVisible();
});

test("convidado envia recado", async ({ page }) => {
  await page.goto(`/#/casal/${DEMO_SLUG}/recados`);
  await page.getByLabel(/Seu nome/).fill("Tia E2E");
  await page.getByPlaceholder("Escreva seus votos para o casal...").fill("Felicidades ao casal! (teste E2E)");
  await page.getByRole("button", { name: "Enviar recado" }).click();
  await expect(page.getByText(/Recado enviado!/)).toBeVisible();
});

test("convidado presenteia via PIX", async ({ page }) => {
  await page.goto(`/#/casal/${DEMO_SLUG}/presentes`);
  await page.getByRole("button", { name: "Presentear" }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: /Copiar PIX Copia e Cola/ })).toBeVisible();
  await dialog.getByLabel("Seu nome *").fill("Padrinho E2E");
  await dialog.getByRole("button", { name: /Já fiz o PIX/ }).click();
  await expect(dialog.getByRole("heading", { name: "Muito obrigado pelo carinho!" })).toBeVisible();
});

test("RSVP fechado exige convidado da lista", async ({ page }) => {
  await loginDemo(page);
  await page.goto("/#/painel/confirmacoes");
  await page.getByRole("button", { name: "RSVP Fechado & Campos" }).click();
  await page.getByLabel("Ativar RSVP fechado").check();
  await page.getByRole("button", { name: "Salvar configurações de RSVP" }).click();
  await expect(page.getByText("Fechado (por lista)")).toBeVisible();

  await page.goto(`/#/casal/${DEMO_SLUG}/confirmar`);
  await expect(page.getByText(/Lista fechada/)).toBeVisible();
  await page.getByPlaceholder(/Ex.: Mariana, Família Oliveira/).fill("Família Oliveira");
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await page.getByRole("button", { name: /Família Oliveira/ }).first().click();
  await page.getByRole("button", { name: "Confirmar Presença" }).click();
  await expect(page.getByRole("heading", { name: "Presença confirmada!" })).toBeVisible();
});

test("site protegido por senha", async ({ page }) => {
  await loginDemo(page);
  await page.goto("/#/painel/site");
  await page.getByRole("button", { name: "Privacidade & Senha" }).click();
  await page.getByPlaceholder(/Defina uma senha/).fill("segredo123");
  await page.getByRole("button", { name: "Ativar senha" }).click();
  await expect(page.getByText("Senha ativada com sucesso!")).toBeVisible();

  // visitante sem sessão
  await page.evaluate(() => {
    const raw = window.localStorage.getItem("nosso_sim_demo_v2");
    if (raw) {
      const s = JSON.parse(raw);
      s.sessionUserId = null;
      window.localStorage.setItem("nosso_sim_demo_v2", JSON.stringify(s));
    }
  });
  await page.goto(`/#/casal/${DEMO_SLUG}`);
  await page.reload();
  await expect(page.getByText("Site Privado")).toBeVisible();
  await expect(page.getByText("Nossa História")).toHaveCount(0);
  await page.getByLabel(/senha/i).fill("errada");
  await page.getByRole("button", { name: "Entrar no site" }).click();
  await expect(page.getByText(/senha/i).filter({ hasText: /incorreta|inválida|errada/i }).first()).toBeVisible();
  await page.getByLabel(/senha/i).fill("segredo123");
  await page.getByRole("button", { name: "Entrar no site" }).click();
  await expect(page.getByText("Site Privado")).toHaveCount(0);
  await expect(page.locator("main")).toHaveCount(1);
});

test("painel lista as confirmações de presença", async ({ page }) => {
  await page.goto(`/#/casal/${DEMO_SLUG}/confirmar`);
  await page.getByLabel(/Nome completo|Seu nome/).first().fill("Lista Painel E2E");
  await page.getByRole("button", { name: "Confirmar Presença" }).click();
  await expect(page.getByRole("heading", { name: "Presença confirmada!" })).toBeVisible();

  await loginDemo(page);
  await page.goto("/#/painel/confirmacoes");
  await page.getByRole("button", { name: /^Confirmações/ }).click();
  await expect(page.getByText("Lista Painel E2E")).toBeVisible();
  await openMobileMenuIfNeeded(page);
});

test("feedback do beta é enviado e aparece no painel admin", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("beta-feedback-button").click();
  await page.getByLabel("Sua mensagem *").fill("Feedback de teste E2E");
  await page.getByRole("button", { name: "Enviar feedback" }).click();
  await expect(page.getByText(/Obrigado! Seu feedback foi enviado/)).toBeVisible();

  await loginDemo(page);
  await page.goto("/#/admin");
  await page.getByRole("button", { name: "Feedback do beta" }).click();
  await expect(page.getByText("Feedback de teste E2E")).toBeVisible();
});

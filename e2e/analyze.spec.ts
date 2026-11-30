import { test, expect } from "@playwright/test";

const GRADE_PATTERN = /Excelente|Bom|Regular|Ruim|Crítico/;
// Generous timeout: this hits the real /api/analyze pipeline, which fetches
// the target site, its /robots.txt, and the favicon fallback over the network.
const ANALYSIS_TIMEOUT = 25_000;

test.describe("Analyzing a site", () => {
  test("shows the full dashboard after submitting a URL", async ({ page }) => {
    await page.goto("/");
    await page.getByPlaceholder("https://exemplo.com").fill("https://example.com");
    await page.getByRole("button", { name: "Analisar" }).click();

    await expect(page.getByText(GRADE_PATTERN).first()).toBeVisible({
      timeout: ANALYSIS_TIMEOUT,
    });
    await expect(page.getByText("Como a página aparece ao ser compartilhada")).toBeVisible();
    await expect(page.getByText("SEO Básico", { exact: true })).toBeVisible();
    await expect(page.getByText("Técnico", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Exportar PDF" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Copiar resumo" })).toBeVisible();
  });

  test("clicking an example chip runs the analysis automatically", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "github.com" }).click();

    await expect(page.getByText(GRADE_PATTERN).first()).toBeVisible({
      timeout: ANALYSIS_TIMEOUT,
    });
  });

  test("the deep broken-link check reports a result", async ({ page }) => {
    // github.com is used here (rather than example.com) because it reliably
    // has internal links to sample — example.com intentionally has none.
    await page.goto("/");
    await page.getByPlaceholder("https://exemplo.com").fill("https://github.com");
    await page.getByRole("button", { name: "Analisar" }).click();
    await expect(page.getByText(GRADE_PATTERN).first()).toBeVisible({
      timeout: ANALYSIS_TIMEOUT,
    });

    const checkButton = page.getByRole("button", { name: /Verificar \d+ link/ });
    await expect(checkButton).toBeVisible();
    await checkButton.click();

    await expect(page.getByText(/problema/)).toBeVisible({ timeout: ANALYSIS_TIMEOUT });
  });
});

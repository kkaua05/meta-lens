import { test, expect } from "@playwright/test";

test.describe("Home page", () => {
  test("shows the hero, the form, and the feature cards", async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", { name: "Analise qualquer site em segundos" }),
    ).toBeVisible();
    await expect(page.getByPlaceholder("https://exemplo.com")).toBeVisible();
    await expect(page.getByRole("button", { name: "Analisar" })).toBeVisible();
    await expect(page.getByText("Pontuação transparente", { exact: true })).toBeVisible();
    await expect(page.getByText("Técnico e seguro", { exact: true })).toBeVisible();
  });

  test("example chips are available", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: "wikipedia.org" })).toBeVisible();
    await expect(page.getByRole("button", { name: "github.com" })).toBeVisible();
    await expect(page.getByRole("button", { name: "nextjs.org" })).toBeVisible();
  });
});

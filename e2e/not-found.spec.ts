import { test, expect } from "@playwright/test";

test("shows the custom 404 page for an unknown route", async ({ page }) => {
  const response = await page.goto("/esta-rota-definitivamente-nao-existe");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Página não encontrada" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Voltar ao início" })).toBeVisible();
});

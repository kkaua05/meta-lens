import { test, expect } from "@playwright/test";

test.describe("Form validation", () => {
  test("shows a client-side error when the URL field is empty", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Analisar" }).click();

    await expect(page.getByText("A URL é obrigatória.")).toBeVisible();
    await expect(page).toHaveURL("/");
  });

  test("shows a server error for a malformed URL", async ({ page }) => {
    await page.goto("/");
    await page.getByPlaceholder("https://exemplo.com").fill("isso nao e uma url valida");
    await page.getByRole("button", { name: "Analisar" }).click();

    await expect(page.getByText("Não foi possível analisar o site")).toBeVisible({
      timeout: 15_000,
    });
  });
});

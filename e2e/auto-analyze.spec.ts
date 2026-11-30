import { test, expect } from "@playwright/test";

test("auto-analyzes when the page is opened with ?url=", async ({ page }) => {
  await page.goto("/?url=https://example.com");

  await expect(page.getByText(/Excelente|Bom|Regular|Ruim|Crítico/).first()).toBeVisible({
    timeout: 25_000,
  });
  await expect(page.getByPlaceholder("https://exemplo.com")).toHaveValue("https://example.com");
});

import { expect, test } from "@playwright/test";

/**
 * testsprite-plans/08. `/s/[token]` oturum GEREKTİRMEZ ve gerçek sözleşme
 * metni çizer — token'ın kendisi yetki kanıtı. Geçersiz bir token'la hiçbir
 * belge parçası sızmamalı, ve sayfa `noindex` taşımalı.
 */
test.describe("Paylaşım bağlantısı", () => {
  test("geçersiz token içerik sızdırmaz (plan 08)", async ({ page }) => {
    await page.goto("/tr/s/gecersizTokenAbcdefghijklmnop");

    await expect(page.getByRole("heading", { name: "Bağlantı geçerli değil" })).toBeVisible();

    await expect(page.locator(".contract-desk")).toHaveCount(0);
    await expect(page.getByText("Kiraya Veren:")).toHaveCount(0);
    await expect(page.getByText("TARAFLAR")).toHaveCount(0);
  });

  test("paylaşım sayfası dizine girmiyor", async ({ page }) => {
    await page.goto("/tr/s/gecersizTokenAbcdefghijklmnop");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });
});

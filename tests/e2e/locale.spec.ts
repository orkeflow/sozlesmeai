import { expect, test } from "@playwright/test";

/**
 * testsprite-plans/05 + kök yönlendirme. Dil değiştirici `usePathname()`
 * (@/i18n/navigation) ile aynı sayfada kalır; `next/link` kullanılırsa dil
 * öneki kaybolur — bu test o regresyonu yakalar.
 */
test.describe("Dil", () => {
  test("kök adres varsayılan dile yönleniyor", async ({ page }) => {
    const response = await page.goto("/");
    expect(response?.url()).toContain("/tr");
    await expect(page).toHaveURL(/\/tr$/);
  });

  test("dil değiştirme bulunulan sayfada kalır (plan 05)", async ({ page }) => {
    await page.goto("/tr/about");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hakkımızda");

    await page.getByRole("button", { name: "İngilizce" }).click();

    await expect(page).toHaveURL(/\/en\/about$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("About");
  });

  test("her iki dilde canonical ve hreflang basılıyor", async ({ page }) => {
    await page.goto("/tr/about");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/tr\/about$/);
    await expect(page.locator('link[rel="alternate"][hreflang="tr"]')).toHaveCount(1);
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveCount(1);
  });
});

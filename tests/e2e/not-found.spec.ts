import { expect, test } from "@playwright/test";

/**
 * testsprite-plans/09. `[locale]` catch-all DEĞİL: iki segmentlik eşleşmeyen
 * bir adres `global-not-found.tsx`e düşer ve dilini proxy'nin bastığı
 * `x-next-intl-locale` başlığından çözer.
 */
test.describe("Bilinmeyen rota", () => {
  test("404 sayfası ve hızlı bağlantılar (plan 09)", async ({ page }) => {
    const response = await page.goto("/tr/xxx/yyy");
    expect(response?.status()).toBe(404);

    await expect(page.getByRole("heading", { name: "Bu sayfa yerinde görünmüyor" })).toBeVisible();
    await expect(page.getByText("Sık kullanılan sayfalar")).toBeVisible();

    for (const label of ["Nasıl çalışır", "Fiyatlandırma", "SSS", "Giriş yap"]) {
      await expect(page.getByRole("link", { name: label })).toBeVisible();
    }
    await expect(page.getByRole("link", { name: "Ana sayfaya dön" })).toBeVisible();
  });

  test("hata sayfası yanlış bir izleme iddiası yapmıyor", async ({ page }) => {
    await page.goto("/tr/xxx/yyy");
    const body = await page.locator("body").innerText();
    // İzleme altyapısı yok; "ekibimize bildirildi" cümlesi yanlış olurdu.
    expect(body).not.toMatch(/bildiril|ekibimiz/i);
  });
});

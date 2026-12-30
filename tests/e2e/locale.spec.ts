import { expect, test } from "@playwright/test";

/**
 * Tek dil (Türkçe): İngilizce sürüm 2026-10-02'de kaldırıldı. Eski /en
 * adresleri aynı yolun /tr karşılığına kalıcı yönlenir; dil değiştirici yok.
 */
test.describe("Dil", () => {
  test("kök adres varsayılan dile yönleniyor", async ({ page }) => {
    const response = await page.goto("/");
    expect(response?.url()).toContain("/tr");
    await expect(page).toHaveURL(/\/tr$/);
  });

  test("eski /en adresleri /tr'ye yönleniyor", async ({ page }) => {
    await page.goto("/en/about");
    await expect(page).toHaveURL(/\/tr\/about$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hakkımızda");

    await page.goto("/en");
    await expect(page).toHaveURL(/\/tr$/);
  });

  test("öneksiz genel adresler /tr'ye kalıcı yönleniyor", async ({ request }) => {
    for (const path of ["/about", "/guides/kira-sozlesmesi-hazirlama", "/guides?ref=x"]) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBe(308);
      expect(response.headers().location, path).toMatch(new RegExp(`/tr${path.replace("?", "\\?")}$`));
    }
    // Oturum isteyen rotalar kapsam dışı: geçici yönlenir.
    expect((await request.get("/dashboard", { maxRedirects: 0 })).status()).toBe(307);
  });

  test("dil değiştirici yok", async ({ page }) => {
    await page.goto("/tr");
    await expect(page.getByRole("button", { name: "İngilizce" })).toHaveCount(0);
  });

  test("canonical basılıyor, İngilizce alternatif yok", async ({ page }) => {
    await page.goto("/tr/about");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/tr\/about$/);
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveCount(0);
  });
});

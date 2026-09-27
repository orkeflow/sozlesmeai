import { expect, test } from "@playwright/test";

/**
 * Rehber ("guides") yüzeyinin duman testi — `smoke.spec.ts`in PUBLIC_ROUTES
 * listesine eklenmedi, çünkü o liste yalnızca durum kodu + `h1` varlığını
 * ölçüyor; rehber sayfalarının kendine özgü kontratı (S/C bloğu, tek eylem)
 * ayrı bir dosyayı hak ediyor. Metin `messages/tr.json` → `guides.*`ten
 * BİREBİR kopya (`helpers.ts`teki kural: seçiciler mesaj dosyasından kurulur).
 */
test.describe("Rehber", () => {
  test("/tr/guides 200 dönüyor ve h1 taşıyor", async ({ page }) => {
    const response = await page.goto("/tr/guides");
    expect(response?.status()).toBe(200);
    await expect(
      page.getByRole("heading", { level: 1, name: "Sözleşme rehberi" }),
    ).toBeVisible();
  });

  test("rehber detay sayfası sorguyu <h1> yapıyor ve tek eylemi taşıyor", async ({ page }) => {
    const response = await page.goto("/tr/guides/kira-sozlesmesinde-neler-olmali");
    expect(response?.status()).toBe(200);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Kira sözleşmesinde neler olmalı, kaç nüsha olmalı?",
      }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Kira sözleşmesi demosunu dene" })).toBeVisible();
  });
});

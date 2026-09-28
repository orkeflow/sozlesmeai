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

  // 2. parti (2026-09-28): beş yeni rehber sayfası eklendi; ikinci partiden
  // bir örnek + "ilgili rehberler" bağlantı bloğunun gerçekten render
  // olduğunu doğruluyor (guides.ts → `related`).
  test("2. parti rehber sayfası açılıyor ve ilgili rehber bağlantısı taşıyor", async ({ page }) => {
    const response = await page.goto("/tr/guides/sozlesmede-eksik-bilgi-bos-alan-ne-olur");
    expect(response?.status()).toBe(200);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Sözleşmede eksik bilgi ya da boş bırakılan alan olursa ne olur?",
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Kira sözleşmesinde neler olmalı, kaç nüsha olmalı?" }),
    ).toBeVisible();
  });
});

// Ticari niyet sayfası (2026-09-28) — `guides.spec.ts`e eklendi (ayrı bir
// dosya değil), plan C'nin kararı; rehber ailesinin bir üyesi olmasa da aynı
// "public surface" duman testi ailesinde.
test.describe("Yapay zeka ile sözleşme hazırlama (ticari sayfa)", () => {
  test("/tr/yapay-zeka-ile-sozlesme-hazirlama 200 dönüyor, h1 ve tek eylemi taşıyor", async ({
    page,
  }) => {
    const response = await page.goto("/tr/yapay-zeka-ile-sozlesme-hazirlama");
    expect(response?.status()).toBe(200);
    await expect(
      page.getByRole("heading", { level: 1, name: "Yapay zeka ile sözleşme hazırlama" }),
    ).toBeVisible();
    // `.first()`: navbar'ın kendi `/signup` düğmesi aynı metni taşıyor
    // (smoke.spec.ts'teki aynı desen — bkz. `nav.signup` === `about.cta.action`).
    await expect(page.getByRole("link", { name: "Hesap oluştur" }).first()).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Sözleşme rehberini incele" }),
    ).toBeVisible();
  });
});

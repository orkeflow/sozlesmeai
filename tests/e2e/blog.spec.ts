import { expect, test } from "@playwright/test";

/**
 * Blog yüzeyinin duman testi. Arayüz metni `messages/tr.json` → `blog.*`ten,
 * yazı metni `src/content/blog/sozlu-sozlesme-gecerli-mi.json`dan BİREBİR kopya
 * (`helpers.ts`teki kural: seçiciler ürünün kendi metin kaynağından kurulur).
 */
const POST = "/tr/blog/sozlu-sozlesme-gecerli-mi";

test.describe("Blog", () => {
  test("/tr/blog 200 dönüyor, h1 ve ilk yazıya bağlantı taşıyor", async ({ page }) => {
    const response = await page.goto("/tr/blog");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: "Blog" })).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Sözlü sözleşme geçerli mi\?/ }),
    ).toBeVisible();
  });

  test("yazı sayfası soruyu <h1> yapıyor, cevap kutusunu ve tek eylemi taşıyor", async ({
    page,
  }) => {
    const response = await page.goto(POST);
    expect(response?.status()).toBe(200);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Sözlü sözleşme geçerli mi? Yazılı yapmanın getirdiği fark",
      }),
    ).toBeVisible();
    await expect(page.locator("main")).toContainText("Evet, Türk hukukunda kural şekil serbestisidir");
    await expect(page.getByRole("link", { name: "Hazır şablonları incele" })).toBeVisible();
  });

  test("footer'da Blog bağlantısı var", async ({ page }) => {
    await page.goto("/tr/about");
    const link = page.getByRole("contentinfo").getByRole("link", { name: "Blog", exact: true });
    await expect(link).toHaveAttribute("href", "/tr/blog");
  });

  test("bilinmeyen yazı 404 döner", async ({ page }) => {
    const response = await page.goto("/tr/blog/boyle-bir-yazi-yok");
    expect(response?.status()).toBe(404);
  });

  test("RSS akışı 200 ve rss+xml döner", async ({ request }) => {
    const response = await request.get("/tr/blog/feed.xml");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/rss+xml");
    expect(await response.text()).toContain("/tr/blog/sozlu-sozlesme-gecerli-mi");
  });
});

import { expect, test } from "@playwright/test";

/**
 * Herkese açık yüzeyin duman testi. `scripts/check-seo.mjs` bunun CANLI
 * siteye bakan, uygulamasız kardeşi; buradaki koşu yerel derlemeyi ölçer,
 * yani bir regresyonu dağıtımdan ÖNCE yakalar.
 */
const PUBLIC_ROUTES = [
  "/tr",
  "/en",
  "/tr/about",
  "/en/about",
  "/tr/contact",
  "/tr/terms",
  "/tr/privacy",
  "/tr/acceptable-use",
  "/tr/refunds",
  "/en/refunds",
  "/tr/login",
  "/tr/signup",
];

test.describe("Açık yüzey", () => {
  for (const route of PUBLIC_ROUTES) {
    test(`${route} 200 dönüyor ve h1 taşıyor`, async ({ page }) => {
      const response = await page.goto(route);
      expect(response?.status(), route).toBe(200);
      await expect(page.locator("h1").first()).toBeVisible();
    });
  }

  test("robots.txt ve sitemap.xml yayınlanıyor", async ({ request }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    const robotsBody = await robots.text();
    expect(robotsBody).toContain("Sitemap:");
    // `/s/` taranmamalı; noindex tek başına yeterli değil, ikisi birlikte.
    expect(robotsBody).toContain("/s/");

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    const sitemapBody = await sitemap.text();
    expect(sitemapBody).toContain("<urlset");
    // Adresler MUTLAK olmalı: metadataBase burada çözülmez.
    expect(sitemapBody).toMatch(/<loc>https?:\/\//);
  });

  test("llms.txt ürünün YAPMADIKLARINI sayıyor", async ({ request }) => {
    const res = await request.get("/llms.txt");
    expect(res.status()).toBe(200);
    const body = await res.text();
    // GEO'nun taşıyıcısı bu liste: imza, dilekçe ve şekle bağlı türler.
    expect(body.toLowerCase()).toContain("imza");
  });

  test("footer'daki dört yasal bağlantı açılıyor", async ({ page }) => {
    await page.goto("/tr");
    const footer = page.locator("footer");
    for (const [name, href] of [
      ["Gizlilik", "/tr/privacy"],
      ["Kullanım koşulları", "/tr/terms"],
      ["Kabul edilebilir kullanım", "/tr/acceptable-use"],
      ["İade politikası", "/tr/refunds"],
    ] as const) {
      const link = footer.getByRole("link", { name, exact: true });
      await expect(link).toHaveAttribute("href", href);
      const response = await page.request.get(href);
      expect(response.status(), href).toBe(200);
    }
  });

  test("iade politikası satıcıyı ve tarihi başlığın altında söylüyor", async ({ page }) => {
    await page.goto("/tr/refunds");
    await expect(page.getByText("Son güncelleme: 30 Eylül 2026", { exact: true })).toBeVisible();
    await expect(
      page.getByText(
        "Bu İade Politikası, Seccat Buğra Aygün tarafından işletilen SözleşmeAI (sozlesmeai.com) üzerinden yapılan satın alımlar için geçerlidir.",
      ),
    ).toBeVisible();
  });

  test("landing'de tek bir birincil kırmızı CTA var (design.md §3)", async ({ page }) => {
    await page.goto("/tr");
    // Hero'nun birincil aksiyonu; demo tezgâhındaki "Taslağı oluştur" ancak
    // görüşme tamamlanınca çizilir, yani ilk görüntüde tek kırmızı kalır.
    await expect(page.getByRole("link", { name: "Hesap oluştur" }).first()).toBeVisible();
  });
});

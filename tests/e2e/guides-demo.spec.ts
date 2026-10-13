import { expect, test } from "@playwright/test";

import { demoSection, documentDesk } from "./helpers";

/**
 * Txt.md Faz 3: rehberlerdeki "Örnek demoyu dene" `/#product`a, yani problem
 * bölümüne gidiyordu. Artık `/tr?demo=<şablon>#demo`: demo görünür alanda,
 * "Hazır şablonla" sekmesi ve rehberin şablonu seçili açılır.
 * Slug'lar src/lib/seo/product-guides.ts, adlar messages/tr.json'dan.
 */
const GUIDES = [
  { slug: "kira-sozlesmesi-hazirlama", templateId: "rental", name: "Kira sözleşmesi" },
  { slug: "is-sozlesmesi-hazirlama", templateId: "employment", name: "İş sözleşmesi" },
  { slug: "bagimsiz-hizmet-sozlesmesi-hazirlama", templateId: "service", name: "Hizmet sözleşmesi" },
  { slug: "gizlilik-sozlesmesi-nda-hazirlama", templateId: "nda", name: "Gizlilik sözleşmesi (NDA)" },
];

test.describe("Rehberden demoya", () => {
  for (const guide of GUIDES) {
    test(`${guide.slug} → demo, ${guide.name} seçili`, async ({ page }) => {
      await page.goto(`/tr/guides/${guide.slug}`);
      await page.getByRole("link", { name: "Örnek demoyu dene" }).click();

      await expect(page).toHaveURL(new RegExp(`/tr\\?demo=${guide.templateId}#demo$`));
      const demo = demoSection(page);
      await expect(demo).toBeInViewport();
      await expect(demo.getByRole("tab", { name: "Hazır şablonla" })).toHaveAttribute("aria-selected", "true");
      await expect(demo.getByRole("button", { name: guide.name, exact: true })).toHaveAttribute("aria-pressed", "true");
      await expect(documentDesk(demo)).toBeVisible();
    });
  }

  test("parametresiz landing'de soru akışı varsayılan", async ({ page }) => {
    await page.goto("/tr");
    const demo = demoSection(page);
    await demo.scrollIntoViewIfNeeded();
    await expect(demo.getByRole("tab", { name: "Yapay zekâ ile" })).toHaveAttribute("aria-selected", "true");
  });
});

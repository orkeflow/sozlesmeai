import { expect, test } from "@playwright/test";

import { DOCUMENT_PACKS, PRICE_PDF_TRY, formatTry } from "../../src/lib/billing/price";

/**
 * Fiyat bölümü — belge paketleri (2026-10-14, design.md §6.8): üç kart
 * (Tek belge, Başlangıç, Profesyonel), kartlarda düğme yok, bölümde tek
 * kırmızı CTA. Rakamlar `src/lib/billing/price.ts`ten okunur — sayfadaki
 * rakam başka bir kaynaktan gelirse test kırılır. "Kredi" kelimesi ve abonelik
 * dili hiçbir yerde geçmez.
 */
const TIERS = [
  { name: "Tek belge", price: PRICE_PDF_TRY },
  { name: "Başlangıç", price: DOCUMENT_PACKS.find((p) => p.code === "starter")!.priceTry },
  { name: "Profesyonel", price: DOCUMENT_PACKS.find((p) => p.code === "pro")!.priceTry },
];

test.describe("Fiyatlandırma", () => {
  test("üç kart, fiyatlar price.ts ile aynı, kartlarda düğme yok", async ({ page }) => {
    await page.goto("/tr");
    const pricing = page.locator("#pricing");
    await pricing.scrollIntoViewIfNeeded();

    for (const tier of TIERS) {
      const card = pricing.getByRole("listitem").filter({
        has: page.getByRole("heading", { name: tier.name, exact: true }),
      });
      await expect(card).toHaveCount(1);
      const cardText = await card.innerText();
      expect(cardText).toContain(`${formatTry(tier.price)} ₺`);
      expect(cardText).not.toContain("$");
      expect(cardText).not.toContain("USD");
      expect(cardText).not.toContain("≈");
      await expect(card.locator("a, button")).toHaveCount(0);
    }

    // Bölümde yalnızca iki bağlantı: iade politikası ve tek kırmızı CTA.
    await expect(pricing.getByRole("link")).toHaveCount(2);
    await expect(pricing.getByRole("link", { name: "Ücretsiz başla" })).toHaveAttribute("href", "/tr/signup");
  });

  test("abonelik ve kredi dili yok; ödeme notu ve iade bağlantısı duruyor", async ({ page }) => {
    await page.goto("/tr");
    const pricing = page.locator("#pricing");
    await pricing.scrollIntoViewIfNeeded();

    const text = await pricing.innerText();
    expect(text).toContain("KDV dahil");
    expect(text).toContain("PDF");
    expect(text).not.toContain("/ay");
    expect(text.toLowerCase()).not.toContain("aylık abonelik");
    expect(text.toLowerCase()).not.toContain("kredi");
    expect(text).not.toContain("hediye");

    await expect(pricing.getByText("Ödemeler Lemon Squeezy üzerinden alınır.", { exact: false })).toBeVisible();
    await expect(pricing.getByRole("link", { name: "İade Politikası" })).toHaveAttribute("href", "/tr/refunds");
  });
});

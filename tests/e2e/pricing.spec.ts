import { expect, test } from "@playwright/test";

/**
 * testsprite-plans/10. Tek fiyat modeli (2026-09-20), sadeleştirilmiş kart
 * (2026-10-01): fiyat artık Paddle'dan canlı okunuyor, kartta sabit "$6.49"
 * veya türetilmiş "≈ TL" satırı yok. Abonelik dili hiçbir yerde görünmemeli.
 */
test.describe("Fiyatlandırma", () => {
  test("tek fiyat, sadeleştirilmiş kart (plan 10)", async ({ page }) => {
    await page.goto("/tr");
    const pricing = page.locator("#pricing");
    await pricing.scrollIntoViewIfNeeded();

    await expect(pricing.getByText("Belge başına")).toBeVisible();

    const text = await pricing.innerText();
    expect(text).not.toContain("/ay");
    expect(text.toLowerCase()).not.toContain("aylık abonelik");

    // Kart içeriği (başlık dahil, bölümün üst başlığı hariç — o kasıtlı olarak
    // "sözleşme" kelimesini taşımaya devam ediyor): TL/≈/sözleşme hiç geçmez.
    const card = pricing.getByRole("heading", { name: "Belge başına" }).locator("..");
    const cardText = await card.innerText();
    expect(cardText.toLowerCase()).not.toContain("sözleşme");
    expect(cardText).not.toContain("TL");
    expect(cardText).not.toContain("≈");
  });

  test("ödeme PDF'te ve Paddle üzerinden, paket yok", async ({ page }) => {
    await page.goto("/tr");
    const pricing = page.locator("#pricing");
    await pricing.scrollIntoViewIfNeeded();
    const text = await pricing.innerText();
    expect(text).toContain("PDF");
    expect(text).not.toContain("Sözleşme paketleri");
    expect(text).not.toContain("hediye");
    expect(text.toLowerCase()).not.toContain("kredi");

    // Kartın altındaki not (2026-09-30): Paddle + iade kuralı + politika bağlantısı.
    await expect(pricing.getByText("Ödemeler Paddle üzerinden alınır.", { exact: false })).toBeVisible();
    await expect(pricing.getByRole("link", { name: "İade Politikası" })).toHaveAttribute("href", "/tr/refunds");
  });
});

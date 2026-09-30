import { expect, test } from "@playwright/test";

/**
 * testsprite-plans/10. Tek fiyat modeli (2026-09-20) ve dolar etiketinden
 * TÜRETİLEN TL satırı. Abonelik dili hiçbir yerde görünmemeli.
 */
test.describe("Fiyatlandırma", () => {
  test("tek fiyat ve TL karşılığı (plan 10)", async ({ page }) => {
    await page.goto("/tr");
    const pricing = page.locator("#pricing");
    await pricing.scrollIntoViewIfNeeded();

    await expect(pricing.getByText("Bir sözleşme")).toBeVisible();
    // Paketler kaldırıldı (2026-09-26): etiket yalnızca kartta.
    await expect(pricing.getByText("$6.49")).toHaveCount(1);
    await expect(pricing.getByText("$6.49")).toBeVisible();

    // `try-display.ts` dolar etiketini ayrıştırır; ayrıştıramazsa satırı hiç
    // basmaz — burada basılıyor olması ayrıştırmanın çalıştığının kanıtı.
    await expect(pricing.getByText(/≈\s*[\d.,]+\s*TL/).first()).toBeVisible();

    const text = await pricing.innerText();
    expect(text).not.toContain("/ay");
    expect(text.toLowerCase()).not.toContain("aylık abonelik");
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

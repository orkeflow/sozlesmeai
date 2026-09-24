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
    // Etiket iki yerde geçiyor: kartın büyük fiyatı ve paket satırı.
    await expect(pricing.getByText("$4.99").first()).toBeVisible();

    // `try-display.ts` dolar etiketini ayrıştırır; ayrıştıramazsa satırı hiç
    // basmaz — burada basılıyor olması ayrıştırmanın çalıştığının kanıtı.
    await expect(pricing.getByText(/≈\s*[\d.,]+\s*TL/).first()).toBeVisible();

    const text = await pricing.innerText();
    expect(text).not.toContain("/ay");
    expect(text.toLowerCase()).not.toContain("aylık abonelik");
  });

  test("kredi paketleri sözleşme sayısıyla okunuyor", async ({ page }) => {
    await page.goto("/tr");
    const pricing = page.locator("#pricing");
    await pricing.scrollIntoViewIfNeeded();
    // Her paket satırı bir sözleşme sayısı taşır (tek fiyat 5 kredinin katı).
    await expect(pricing.getByText(/sözleşme/).first()).toBeVisible();
  });
});

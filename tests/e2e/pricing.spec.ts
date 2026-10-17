import { expect, type Page, test } from "@playwright/test";

import {
  PRICE_PDF_TRY,
  PRICE_SUBSCRIPTION_FIRST_MONTH_TRY,
  PRICE_SUBSCRIPTION_MONTHLY_TRY,
  RIGHTS_MAX_PER_ORDER,
  RIGHTS_QUICK_PICKS,
  formatTry,
  subscriptionPriced,
} from "../../src/lib/billing/price";

/**
 * Sözleşme hakkı + Aylık Sınırsız (2026-10-14, design.md §6.8). Önceki
 * modeller: tek fiyat "belge başına" kartı (2026-09-20 → 2026-10-14).
 *
 * Rakamlar `src/lib/billing/price.ts`ten okunur — testte fiyatın ikinci bir
 * kopyası olmasın. Beklenen metin `messages/tr.json`daki görünür metindir
 * (`pricing.*`, `billing.picker.*`).
 *
 * Sahibin kararları (2026-10-14) ve /lawyer hak-ve-abonelik §4.1: fiyat KDV
 * dahil, üstü çizili "eski fiyat" yok, "kredi"/"kontör" yok, "En avantajlı"
 * yok, bölümde tek kırmızı eylem; abonelik kartı açılışa hazır olana kadar yok.
 */

/** `billing.picker.total`: "{count} hak · toplam {total} ₺, KDV dahil". */
function totalLine(count: number): string {
  return `${count} hak · toplam ${formatTry(count * PRICE_PDF_TRY)} ₺, KDV dahil`;
}

async function pricingSection(page: Page) {
  await page.goto("/tr");
  const pricing = page.locator("#pricing");
  await pricing.scrollIntoViewIfNeeded();
  await expect(pricing.getByRole("heading", { name: "Sözleşme hakkı" })).toBeVisible();
  return pricing;
}

test.describe("Fiyatlandırma", () => {
  test("sözleşme hakkı kartı: birim fiyat KDV dahil, varsayılan 1 adet", async ({ page }) => {
    const pricing = await pricingSection(page);

    const card = pricing.getByRole("heading", { name: "Sözleşme hakkı" }).locator("..");
    const cardText = await card.innerText();
    expect(cardText).toContain(`${formatTry(PRICE_PDF_TRY)} ₺`);
    expect(cardText).toContain("/ sözleşme, KDV dahil");
    expect(cardText).not.toContain("$");
    expect(cardText).not.toContain("USD");
    expect(cardText).not.toContain("≈");

    await expect(pricing.getByText(totalLine(1))).toBeVisible();
    await expect(pricing.getByRole("link", { name: "1 sözleşme hakkı al" })).toHaveAttribute(
      "href",
      "/tr/billing?qty=1",
    );
  });

  test("hızlı seçim ve elle adet toplamı ve düğmeyi günceller", async ({ page }) => {
    const pricing = await pricingSection(page);
    const quick = pricing.getByRole("group", { name: "Hızlı adet seçimi" });

    for (const count of RIGHTS_QUICK_PICKS) {
      const button = quick.getByRole("button", { name: String(count), exact: true });
      await button.click();
      await expect(button).toHaveAttribute("aria-pressed", "true");
      await expect(pricing.getByText(totalLine(count))).toBeVisible();
      await expect(pricing.getByRole("link", { name: `${count} sözleşme hakkı al` })).toHaveAttribute(
        "href",
        `/tr/billing?qty=${count}`,
      );
    }

    const input = pricing.getByLabel("Adet", { exact: true });
    await input.fill("3");
    await expect(pricing.getByText(totalLine(3))).toBeVisible();
    await expect(pricing.getByRole("link", { name: "3 sözleşme hakkı al" })).toHaveAttribute(
      "href",
      "/tr/billing?qty=3",
    );

    // Geçersiz adet: uyarı çıkar, satın alma bağlantısı kalkar.
    for (const bad of ["0", String(RIGHTS_MAX_PER_ORDER + 1)]) {
      await input.fill(bad);
      await expect(pricing.getByText(`1 ile ${RIGHTS_MAX_PER_ORDER} arasında bir adet gir.`)).toBeVisible();
      await expect(pricing.getByRole("link", { name: /sözleşme hakkı al$/ })).toHaveCount(0);
      await expect(pricing.getByRole("button", { name: /sözleşme hakkı al$/ })).toBeDisabled();
    }
  });

  test("yasak ifadeler yok, tek kırmızı eylem", async ({ page }) => {
    const pricing = await pricingSection(page);
    const text = await pricing.innerText();
    const lower = text.toLocaleLowerCase("tr-TR");
    for (const banned of ["kredi", "kontör", "kdv hariç", "en avantajlı", "indirim", "hediye", "paket"]) {
      expect(lower, `"${banned}" fiyat bölümünde geçmemeli`).not.toContain(banned);
    }

    // Üstü çizili fiyat yok: ne <s>/<del> öğesi ne line-through stili.
    const struck = await pricing.evaluate((root) =>
      [root, ...root.querySelectorAll("*")].filter(
        (el) => el.matches("s, del, strike") || getComputedStyle(el).textDecorationLine.includes("line-through"),
      ).length,
    );
    expect(struck).toBe(0);

    // design.md §3: bölümde tek kırmızı eylem — hak kartının satın alma düğmesi.
    // Kırmızılık sınıf adından değil, o düğmenin hesaplanmış arka planından okunur.
    const cta = pricing.getByRole("link", { name: "1 sözleşme hakkı al" });
    const red = await cta.evaluate((el) => getComputedStyle(el).backgroundColor);
    const sameColor = await pricing.evaluate(
      (root, color) =>
        [...root.querySelectorAll("a, button")].filter((el) => getComputedStyle(el).backgroundColor === color)
          .length,
      red,
    );
    expect(sameColor).toBe(1);

    // Kartların altındaki not: sağlayıcı + iade kuralı + politika bağlantısı.
    await expect(pricing.getByText("Ödemeler Lemon Squeezy üzerinden alınır.", { exact: false })).toBeVisible();
    await expect(pricing.getByRole("link", { name: "İade Politikası" })).toHaveAttribute("href", "/tr/refunds");
  });

  test("Aylık Sınırsız kartı yalnızca açılışa hazır olduğunda", async ({ page }) => {
    const pricing = await pricingSection(page);
    const heading = pricing.getByRole("heading", { name: "Aylık Sınırsız" });

    if (!subscriptionPriced()) {
      await expect(heading).toHaveCount(0);
      const text = await pricing.innerText();
      expect(text).not.toContain("/ ay");
      // Satılmayan ürün anılmaz (sahibin kararı 2026-10-15): bölüm açıklaması,
      // alttaki not, SSS cevabı (kapalı `details` dahil — textContent) ve
      // /llms.txt `*RightsOnly` metnine düşer.
      expect(text.toLocaleLowerCase("tr-TR")).not.toContain("abone");
      const faq = (await page.locator("#faq").textContent()) ?? "";
      expect(faq.toLocaleLowerCase("tr-TR")).not.toContain("abone");
      const llms = await (await page.request.get("/llms.txt")).text();
      expect(llms.toLocaleLowerCase("tr-TR")).not.toContain("abone");
      const schemas = await page.locator('script[type="application/ld+json"]').allTextContents();
      for (const schema of schemas) {
        expect(schema).not.toContain('"category":"Subscription"');
      }
      return;
    }

    if (PRICE_SUBSCRIPTION_MONTHLY_TRY === null) throw new Error("Açık aboneliğin fiyatı eksik");
    await expect(heading).toBeVisible();
    const cardText = await heading.locator("..").innerText();
    expect(cardText).toContain(`${formatTry(PRICE_SUBSCRIPTION_MONTHLY_TRY)} ₺`);
    expect(cardText).toContain("/ ay, KDV dahil");
    // "Sınırsız" adının yanında adil kullanım satırı (/lawyer R4).
    expect(cardText).toContain("“Sınırsız”, PDF'i açılabilecek sözleşme sayısı içindir.");
    if (PRICE_SUBSCRIPTION_FIRST_MONTH_TRY !== null) {
      expect(cardText).toContain(
        `İlk ay ${formatTry(PRICE_SUBSCRIPTION_FIRST_MONTH_TRY)} ₺, sonra her ay ${formatTry(PRICE_SUBSCRIPTION_MONTHLY_TRY)} ₺ (KDV dahil).`,
      );
    }
    await expect(pricing.getByRole("link", { name: "Aboneliği incele" })).toHaveAttribute(
      "href",
      "/tr/billing#subscription",
    );

    // Kart görünüyorsa abonelik her yerde anılır: SSS, /llms.txt, JSON-LD.
    const faq = (await page.locator("#faq").textContent()) ?? "";
    expect(faq).toContain("aylık aboneliğin varsa");
    const llms = await (await page.request.get("/llms.txt")).text();
    expect(llms).toContain("adetli sözleşme hakkı ve aylık abonelik");
    const schemas = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(schemas.some((schema) => schema.includes('"category":"Subscription"'))).toBe(true);

    // Abonelik sözleşmesinin zorunlu içeriği: satıcı adresi ve telefonu (Abonelik Yön. 6/1-a).
    // Künye satırı (`dt`) yalnızca değer doluysa çizilir (documents.ts).
    await page.goto("/tr/terms");
    const labels = (await page.locator("main dt").allInnerTexts()).map((label) => label.trim());
    expect(labels).toContain("Adres");
    expect(labels).toContain("Telefon");
  });
});

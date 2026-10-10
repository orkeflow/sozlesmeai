import { type Locator, type Page } from "@playwright/test";

/**
 * Ortak adımlar. Seçiciler MESAJ DOSYASINDAKİ görünür metinlerden kuruluyor,
 * CSS sınıflarından değil — `messages/tr.json` bu ürünün tek metin kaynağı ve
 * bir kopya daha çıkarmak, çeviri değiştiğinde testin sessizce yanlış şeyi
 * ölçmesi demek olurdu. Tek istisna `.contract-desk`: A4 tezgâhının kendisini
 * işaret eden, `@media print` kurallarının da kullandığı kalıcı kanca.
 */

/** Landing'deki demo bölümü (design.md §6.5). */
export function demoSection(page: Page): Locator {
  return page.locator("#demo");
}

/** A4 belge tezgâhı — iddialar HTML kaynağına değil, çizilen belgeye bakar. */
export function documentDesk(scope: Locator | Page): Locator {
  return scope.locator(".contract-desk");
}

/** Demo bölümünü aç ve istenen sekmeye geç; panel çizilene kadar bekle. */
export async function openDemo(page: Page, tab: "Hazır şablonla" | "Yapay zekâ ile") {
  await page.goto("/tr");
  const demo = demoSection(page);
  await demo.scrollIntoViewIfNeeded();
  await demo.getByRole("tab", { name: tab }).click();
  return demo;
}

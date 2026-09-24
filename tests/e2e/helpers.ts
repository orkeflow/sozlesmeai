import { expect, type Locator, type Page } from "@playwright/test";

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

/**
 * `<p>başlık</p><dl>…</dl>` biçimindeki olgu grubunun listesi
 * (`demo-ai-panel.tsx` → `FactList`).
 */
export function factGroup(page: Page, title: string): Locator {
  return page.locator(`p:text-is("${title}") + dl`);
}

export async function factLabels(group: Locator): Promise<string[]> {
  return group.locator("dt").allInnerTexts();
}

/** Demo bölümünü aç ve istenen sekmeye geç; panel çizilene kadar bekle. */
export async function openDemo(page: Page, tab: "Hazır şablonla" | "Anlatarak") {
  await page.goto("/tr");
  const demo = demoSection(page);
  await demo.scrollIntoViewIfNeeded();
  await demo.getByRole("tab", { name: tab }).click();
  return demo;
}

/** YZ yolunu kira senaryosuyla başlat (örnek çip → "Başla"). */
export async function startRentalInterview(page: Page) {
  const demo = await openDemo(page, "Anlatarak");
  await demo.getByRole("button", { name: "Kira sözleşmesi" }).click();
  await demo.getByRole("button", { name: "Başla" }).click();
  await expect(factGroup(page, "İlk mesajından çıkarıldı")).toBeVisible();
  return demo;
}

/**
 * Sorulan soruyu cevapla. Motorun sırası sabit olduğu için soru metni
 * beklenen alanla eşleşiyor mu diye önce o doğrulanır — sıra kayarsa test
 * "yanlış cevabı doğru kutuya yazdı" diye değil, doğru yerden düşer.
 */
export async function answerQuestion(page: Page, question: string | RegExp, value: string) {
  const demo = demoSection(page);
  await expect(demo.getByText(question).last()).toBeVisible();
  const input = demo.locator("input").first();
  await input.fill(value);
  await demo.getByRole("button", { name: "Gönder" }).click();
}

/** Kira senaryosunun üç zorunlu sorusunu cevaplar; sonunda hazırlık %100. */
export async function completeRentalInterview(page: Page) {
  await answerQuestion(page, "Aylık kira bedeli ne kadar? Para birimiyle birlikte yaz.", "18.500 TL");
  await answerQuestion(page, "Kira hangi tarihte başlıyor?", "2026-10-01");
  await answerQuestion(page, "Kira süresi ne kadar?", "1 yıl");
}

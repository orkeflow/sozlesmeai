import { expect, test } from "@playwright/test";

import {
  answerQuestion,
  completeRentalInterview,
  demoSection,
  documentDesk,
  factGroup,
  factLabels,
  startRentalInterview,
} from "./helpers";

/**
 * testsprite-plans/01, 02, 03'ün yerel karşılığı. Demo YZ yolu senaryolu
 * (`src/lib/demo/scenarios.ts`) ama KARAR VEREN yarısı gerçek motor
 * (`src/lib/contracts/interview/`), dolayısıyla burada ölçülen şey taklit
 * değil: soru sırası, hazırlık yüzdesi ve "aynı şeyi iki kez sormama" kilidi.
 * Hiçbir ağ çağrısı yapılmaz, hiçbir sağlayıcı harcaması olmaz.
 */
test.describe("Landing demosu — YZ yolu", () => {
  test("olgu grupları cevaplarla karışmıyor (plan 01)", async ({ page }) => {
    await startRentalInterview(page);

    const extracted = factGroup(page, "İlk mesajından çıkarıldı");
    const seeded = ["Kiraya veren", "Kiracı", "Taşınmazın adresi", "Taşınmazın niteliği"];
    expect(await factLabels(extracted)).toEqual(seeded);

    await completeRentalInterview(page);

    // İlk mesajdan çıkarılanlar listesi BÜYÜMEDİ: `mergeInterviewStep` her
    // olguyu `ai_extraction` damgalıyor, kaynağa bakan bir filtre buraya
    // sonraki cevapları da koyar ve başlık yalan söylerdi.
    expect(await factLabels(extracted)).toEqual(seeded);

    const collected = factGroup(page, "Toplanan bilgiler");
    await expect(collected).toBeVisible();
    expect(await factLabels(collected)).toEqual(["Aylık kira", "Kira başlangıcı", "Kira süresi"]);
  });

  test("tarih, listede de belgedeki biçimde yazılıyor (plan 02)", async ({ page }) => {
    await startRentalInterview(page);
    await completeRentalInterview(page);

    const collected = factGroup(page, "Toplanan bilgiler");
    await expect(collected.locator("div", { has: page.getByText("Kira başlangıcı") })).toContainText(
      "1 Ekim 2026",
    );

    // Ham ISO hiçbir yerde görünmemeli: aynı ekranda iki tarih biçimi,
    // kullanıcıya cevabının başka bir şeye dönüştüğünü düşündürüyordu.
    await expect(demoSection(page)).not.toContainText("2026-10-01");
  });

  test("tam hazırlıkta taslak üretiliyor ve yer tutucu kalmıyor (plan 03)", async ({ page }) => {
    const demo = await startRentalInterview(page);
    await completeRentalInterview(page);

    await expect(demo.getByText("%100")).toBeVisible();

    await demo.getByRole("button", { name: "Taslağı oluştur" }).click();

    const desk = documentDesk(demo);
    await expect(desk).toContainText("Kira Sözleşmesi");
    await expect(desk).toContainText("Taraflar");
    // Önsöz bloğu "Rol: değer" düz metnini DEĞİL, etiket/değer satırı çizer
    // (document-model.ts → isPreamble + contract-document.tsx).
    await expect(desk).toContainText("Kiraya Veren");
    await expect(desk).toContainText("Ayşe Korkmaz");
    await expect(desk).toContainText("Kiracı");
    await expect(desk).toContainText("Mert Şahin");

    // Madde numaralandırması: `parties` önsöz olarak dışarıda kalır, sayılar
    // ondan sonra başlar (document-model.ts → isPreamble).
    await expect(desk).toContainText("1. Sözleşmenin Konusu");
    await expect(desk).toContainText("2. Kira Bedeli");
    await expect(desk).toContainText("4. Kira Süresi");

    // FR-04: uydurma yok, ama tohumlanmış senaryoda eksik de olmamalı.
    const rendered = await desk.innerText();
    expect(rendered).not.toContain("girilmedi");
    expect(rendered).not.toContain("{{");
  });

  test("soru sınırına takılmadan tek soruda ilerliyor", async ({ page }) => {
    const demo = await startRentalInterview(page);
    await expect(demo.getByText("1. soru / en fazla 12")).toBeVisible();
    await answerQuestion(page, "Aylık kira bedeli ne kadar? Para birimiyle birlikte yaz.", "18.500 TL");
    await expect(demo.getByText("2. soru / en fazla 12")).toBeVisible();
  });
});

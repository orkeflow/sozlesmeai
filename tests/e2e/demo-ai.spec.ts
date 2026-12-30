import { expect, test, type Locator, type Page } from "@playwright/test";
import { demoSection, documentDesk } from "./helpers";

async function begin(page: Page, purpose = "Bir taşınmaz kiralamak") {
  await page.goto("/tr");
  const demo = demoSection(page);
  await demo.scrollIntoViewIfNeeded();
  await expect(demo.getByRole("tab", { name: "Yapay zekâ ile" })).toHaveAttribute("aria-selected", "true");
  await demo.getByRole("radio", { name: purpose, exact: true }).click();
  await demo.getByRole("button", { name: "Devam et", exact: true }).click();
  await demo.getByRole("button", { name: "Evet, devam et" }).click();
  return demo;
}
async function answer(demo: Locator, label: string, value: string) {
  const panel = demo.locator("section").first();
  const input = panel.getByLabel(label, { exact: false });
  if (await input.evaluate(el => el.tagName === "SELECT")) await input.selectOption(value);
  else await input.fill(value);
  await panel.getByRole("button", { name: "Devam et", exact: true }).click();
}
async function rental(demo: Locator) {
  await answer(demo, "Kiraya veren", "Ayşe Korkmaz");
  await answer(demo, "Kiracı", "Mert Şahin");
  await answer(demo, "Aylık kira", "18500");
  await answer(demo, "Kira başlangıcı", "2026-10-01");
  await answer(demo, "Kira süresi", "1 yıl");
}
test("varsayılan soru akışı, son kontrol ve tarihin belgeye aktarılması", async ({ page }) => {
  const demo = await begin(page);
  await expect(demo).toContainText("Hazırlık");
  await expect(demo).toContainText("1. soru / en fazla 5");
  await expect(demo.getByRole("heading", { name: "Kiraya veren kim?" })).toBeVisible();
  await demo.screenshot({ path: "test-results/guided-desktop-question.png" });
  await rental(demo);
  await expect(demo.getByRole("heading", { name: "Bilgileri kontrol et" })).toBeVisible();
  await expect(demo).not.toContainText("soru / en fazla");
  await expect(demo.locator("aside")).toContainText("18.500 TL");
  await expect(demo.locator("aside")).not.toContainText("TRY");
  await expect(demo.locator("aside").getByText("1 Ekim 2026", { exact: true }).first()).toBeVisible();
  await expect(documentDesk(demo)).toHaveCount(0);
  await demo.screenshot({ path: "test-results/guided-desktop-review.png" });
  await demo.getByRole("button", { name: "Taslağı oluştur", exact: true }).click();
  await expect(documentDesk(demo)).toContainText("Ayşe Korkmaz");
  await expect(documentDesk(demo)).toContainText("18.500");
  await expect(documentDesk(demo)).toContainText("1 Ekim 2026");
});
test("sayaç yalnızca sorulan alanları sayar, odak cevap alanına geçer", async ({ page }) => {
  const demo = await begin(page);
  await expect(demo.getByRole("textbox", { name: "Kiraya veren", exact: false })).toBeFocused();
  await answer(demo, "Kiraya veren", "Ayşe Korkmaz");
  await expect(demo.getByRole("textbox", { name: "Kiracı", exact: false })).toBeFocused();
  await answer(demo, "Kiracı", "Mert Şahin");
  await expect(demo).toContainText("3. soru / en fazla 5");
});
test("örnek belge her amaçta dolu, onay ekranı amacı yeniden sormaz", async ({ page }) => {
  await page.goto("/tr");
  const demo = demoSection(page);
  for (const [purpose, sample] of [
    ["Bir hizmet vermek veya almak", "18.000 TL"], ["Bir taşınmaz kiralamak", "24.500 TL"],
    ["Bir çalışanı işe almak", "Selin Aydın"], ["Gizli bilgi paylaşmak", "3 yıl"],
  ]) {
    await demo.getByRole("radio", { name: purpose, exact: true }).click();
    await expect(documentDesk(demo)).toContainText(sample);
    await expect(documentDesk(demo)).not.toContainText("Eksik:");
    await expect(documentDesk(demo)).not.toContainText("[");
  }
  await demo.getByRole("button", { name: "Devam et", exact: true }).click();
  await expect(demo.getByRole("heading", { name: "Sözleşme türünü onayla" })).toBeVisible();
});
test("ertelenen zorunlu cevap son kontrolde tamamlanır", async ({ page }) => {
  const demo = await begin(page);
  await demo.getByRole("button", { name: "Bilmiyorum / Sonra tamamlayacağım" }).click();
  await answer(demo, "Kiracı", "Mert Şahin");
  await answer(demo, "Aylık kira", "18500");
  await answer(demo, "Kira başlangıcı", "2026-10-01");
  await answer(demo, "Kira süresi", "1 yıl");
  await expect(demo.getByRole("button", { name: "Taslağı oluştur", exact: true })).toBeDisabled();
  await demo.getByRole("button", { name: "Kiraya veren: Düzenle" }).first().click();
  await answer(demo, "Kiraya veren", "Yeni Kiraya Veren");
  await expect(demo.getByRole("heading", { name: "Bilgileri kontrol et" })).toBeVisible();
  await expect(demo.getByRole("button", { name: "Taslağı oluştur", exact: true })).toBeEnabled();
});
test("geri dönüş ve başlık düzeltmesi belgeye yansır", async ({ page }) => {
  const demo = await begin(page);
  await answer(demo, "Kiraya veren", "Eski İsim");
  await demo.getByRole("button", { name: "Geri", exact: true }).click();
  await expect(demo.getByRole("textbox", { name: "Kiraya veren", exact: false })).toHaveValue("Eski İsim");
  await rental(demo);
  await demo.getByRole("textbox", { name: "Sözleşme başlığı", exact: false }).fill("Ankara kira anlaşması");
  await expect(demo.getByRole("button", { name: "Taslağı oluştur", exact: true })).toBeDisabled();
  await demo.getByRole("button", { name: "Başlığı kaydet" }).click();
  await demo.getByRole("button", { name: "Taslağı oluştur", exact: true }).click();
  await expect(demo).toContainText("Ankara kira anlaşması");
  await expect(documentDesk(demo)).not.toContainText("Eski İsim");
});
for (const scenario of [
  { purpose: "Bir hizmet vermek veya almak", title: "Hizmet Sözleşmesi", answers: [["Hizmeti sağlayan", "Deniz Yılmaz"], ["Müşteri", "Örnek Ltd."], ["Ücret", "25000"], ["Ödeme şartları", "Aylık"], ["Sözleşme süresi", "1 yıl"]] },
  { purpose: "Bir çalışanı işe almak", title: "İş Sözleşmesi", answers: [["İşveren", "Örnek Ltd."], ["Çalışan", "Deniz Yılmaz"], ["Görev/unvan", "Tasarımcı"], ["Başlangıç tarihi", "2026-10-01"], ["Ücret", "45000"], ["Sözleşme tipi", "indefinite"], ["Çalışma saatleri", "Haftada 40 saat"]] },
  { purpose: "Gizli bilgi paylaşmak", title: "Gizlilik Sözleşmesi", answers: [["Bilgiyi açıklayan taraf", "Örnek Ltd."], ["Bilgiyi alan taraf", "Deniz Yılmaz"], ["Paylaşımın amacı", "Proje değerlendirmesi"], ["Gizli bilginin kapsamı", "Proje belgeleri"], ["Sözleşme süresi", "2 yıl"]] },
]) test(scenario.title + " örneği onayla tamamlanır", async ({ page }) => {
  const demo = await begin(page, scenario.purpose);
  for (const [label, value] of scenario.answers) await answer(demo, label, value);
  await expect(demo.getByRole("heading", { name: "Bilgileri kontrol et" })).toBeVisible();
  await demo.getByRole("button", { name: "Taslağı oluştur", exact: true }).click();
  await expect(documentDesk(demo)).toContainText("Deniz Yılmaz");
  await expect(demo.getByRole("heading", { name: "Taslağın hazır" })).toBeVisible();
});
test("amaç değişikliği eski türe ait cevapları kaldırır", async ({ page }) => {
  const demo = await begin(page);
  await answer(demo, "Kiraya veren", "Eski Kiraya Veren");
  await demo.getByRole("button", { name: "Amacımı değiştir" }).click();
  await demo.getByRole("radio", { name: "Gizli bilgi paylaşmak", exact: true }).click();
  await demo.getByRole("button", { name: "Devam et", exact: true }).click();
  await expect(demo).toContainText("Gizlilik sözleşmesi");
  await expect(demo).not.toContainText("Eski Kiraya Veren");
  await demo.getByRole("button", { name: "Evet, devam et" }).click();
  await expect(demo.getByLabel("Bilgiyi açıklayan taraf", { exact: false })).toBeVisible();
});
test("mobilde cevap özeti açılır ve klavye ile ilerlenir", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const demo = await begin(page);
  await demo.getByLabel("Kiraya veren", { exact: false }).fill("Ayşe Korkmaz");
  await demo.getByLabel("Kiraya veren", { exact: false }).press("Tab");
  await page.keyboard.press("Enter");
  await expect(demo.getByLabel("Kiracı", { exact: false })).toBeVisible();
  await demo.locator("details > summary").click();
  await expect(demo.locator("details")).toContainText("Ayşe Korkmaz");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await demo.screenshot({ path: "test-results/guided-mobile.png" });
});
test("demo dışındaki amaç gerçek uygulamaya yönlendirilir", async ({ page }) => {
  await page.goto("/tr");
  const demo = demoSection(page);
  await demo.getByRole("radio", { name: "Başka bir amaç", exact: true }).click();
  await expect(demo.getByRole("link", { name: "Kendi sözleşmeni oluştur" })).toHaveAttribute("href", "/tr/contracts/new");
});

test("para birimi ve tutar özetten değiştirilip belgeye aktarılır", async ({ page }) => {
  const demo = await begin(page);
  await rental(demo);
  await demo.getByRole("button", { name: "Aylık kira: Düzenle" }).first().click();
  const panel = demo.locator("section").first();
  await expect(panel.getByLabel("Aylık kira", { exact: false })).toHaveValue("18500");
  await panel.getByLabel("Para birimi", { exact: true }).selectOption("EUR");
  await panel.getByRole("button", { name: "Devam et", exact: true }).click();
  await demo.getByRole("button", { name: "Taslağı oluştur", exact: true }).click();
  await expect(documentDesk(demo)).toContainText("18.500 EUR");
});

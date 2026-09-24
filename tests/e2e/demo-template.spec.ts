import { expect, test } from "@playwright/test";

import { documentDesk, openDemo } from "./helpers";

/**
 * testsprite-plans/04. PRD FR-04'ün en görünür iddiası: zorunlu bir alan
 * boşaltıldığında belge bir isim UYDURMAZ, yumuşak yer tutucu basar.
 */
test.describe("Landing demosu — şablon yolu", () => {
  test("boş zorunlu alan uydurulmuyor (plan 04)", async ({ page }) => {
    const demo = await openDemo(page, "Hazır şablonla");
    const desk = documentDesk(demo);

    await expect(desk).toContainText("Ayşe Korkmaz");

    const landlord = demo.getByLabel(/Kiraya veren ad soyad/);
    await expect(landlord).toHaveValue("Ayşe Korkmaz");
    await landlord.fill("");

    await expect(desk).toContainText("[Kiraya veren ad soyad / unvan girilmedi]");
    await expect(desk).not.toContainText("Ayşe Korkmaz");
  });

  test("şablon değiştirmek belgeyi yeniden yazıyor", async ({ page }) => {
    const demo = await openDemo(page, "Hazır şablonla");
    const desk = documentDesk(demo);

    await expect(desk).toContainText("Kira");
    await demo.getByRole("button", { name: "Gizlilik sözleşmesi (NDA)" }).click();
    await expect(desk).not.toContainText("Kiraya Veren:");
  });
});

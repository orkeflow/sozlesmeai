import { expect, test } from "@playwright/test";

import { documentDesk, openDemo } from "./helpers";

/** Landing'deki örnek sözleşme vitrini (design.md §6.5). */
const SAMPLES = [
  ["Kira sözleşmesi", "Ayşe Korkmaz"],
  ["İş sözleşmesi", "Selin Aydın"],
  ["Hizmet sözleşmesi", "18.000"],
  ["Gizlilik sözleşmesi (NDA)", "Proje çizimleri"],
] as const;

test.describe("Örnek sözleşme vitrini", () => {
  test("her tür doldurulmuş belgeyi gösterir, giriş istemez", async ({ page }) => {
    const demo = await openDemo(page);
    const desk = documentDesk(demo);

    for (const [name, sample] of SAMPLES) {
      const button = demo.getByRole("button", { name, exact: true });
      await button.click();
      await expect(button).toHaveAttribute("aria-pressed", "true");
      await expect(desk).toContainText(sample);
      await expect(desk).not.toContainText("girilmedi");
      await expect(desk).not.toContainText("[");
      await expect(desk).not.toContainText("Eksik:");
    }
    await expect(demo.locator("input, select, textarea")).toHaveCount(0);
    await expect(demo.getByRole("link", { name: "Hesap oluştur" })).toHaveAttribute("href", "/tr/signup");
  });

  test("telefonda sayfa yana taşmaz", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const demo = await openDemo(page);
    await expect(documentDesk(demo)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});

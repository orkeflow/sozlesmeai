import { expect, test } from "@playwright/test";

/**
 * /contact formu (2026-09-26; e-posta 2026-12-11'den beri Gmail API). Yalnızca GÖNDERMEYEN yollar: boş
 * gönderimde alan hataları. Gerçek bir gönderim destek kutusuna e-posta atar ve
 * kotayı yakar — o yol elle doğrulanır (docs/email-google.md §5).
 */
test.describe("İletişim formu", () => {
  test("boş gönderim alan hatalarını gösterir, e-posta göndermez", async ({ page }) => {
    await page.goto("/tr/contact");
    await expect(page.getByRole("heading", { name: "Bize yaz" })).toBeVisible();

    await page.getByRole("button", { name: "Gönder", exact: true }).click();

    await expect(page.getByLabel(/Adın/)).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByLabel(/E-posta adresin/)).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByLabel(/Mesajın/)).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByText("Mesajın iletildi.")).toHaveCount(0);
  });

  test("destek adresi form yedeği olarak görünür kalır", async ({ page }) => {
    await page.goto("/tr/contact");
    await expect(page.locator('a[href^="mailto:"]').first()).toBeVisible();
  });
});

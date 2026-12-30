import { expect, test } from "@playwright/test";

/**
 * testsprite-plans/06 + 07.
 *
 * İkinci adım Supabase GoTrue'ya GERÇEK bir istek atar (var olmayan bir
 * hesapla), sağlayıcı maliyeti sıfırdır. Oturum açan bir test yok: bu depoda
 * paylaşılabilir bir test hesabı tutulmuyor ve kayıt e-posta doğrulaması
 * açıkken (2026-09-17'de doğrulandı) test içinde hesap açmak canlı veritabanına
 * silinemeyen kayıtlar bırakırdı (append-only etkinlik ve sayaç tabloları).
 */
test.describe("Kimlik doğrulama", () => {
  test("boş gönderim ve yanlış kimlik (plan 06)", async ({ page }) => {
    await page.goto("/tr/login");

    await page.getByRole("button", { name: "Giriş yap" }).click();

    await expect(page.getByLabel("E-posta")).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByLabel("Parola")).toHaveAttribute("aria-invalid", "true");
    await expect(page).toHaveURL(/\/tr\/login$/);

    await page.getByLabel("E-posta").fill("yok@ornek.test");
    await page.getByLabel("Parola").fill("YanlisParola123");
    await page.getByRole("button", { name: "Giriş yap" }).click();

    await expect(page.getByText("E-posta veya parola hatalı.")).toBeVisible();
    await expect(page).toHaveURL(/\/tr\/login$/);
  });

  test("oturumsuz panel erişimi girişe yönlenir (plan 07)", async ({ page }) => {
    await page.goto("/tr/dashboard");

    // `src/proxy.ts` iyimser kapısı hedefi `next` parametresinde taşır.
    await expect(page).toHaveURL("/tr/login?next=%2Ftr%2Fdashboard");
    await expect(page.getByRole("heading", { name: "Giriş yap" })).toBeVisible();

    // Panel içeriğinden hiçbir iz olmamalı.
    await expect(page.getByText("Nereden başlayalım?")).toHaveCount(0);
    await expect(page.getByRole("navigation")).toHaveCount(0);
  });

  test("korunan diğer rotalar da kapıdan geçiyor", async ({ page }) => {
    for (const path of ["/tr/archive", "/tr/settings", "/tr/admin", "/tr/style-guide"]) {
      await page.goto(path);
      await expect(page).toHaveURL(`/tr/login?next=${encodeURIComponent(path)}`);
    }
  });
});

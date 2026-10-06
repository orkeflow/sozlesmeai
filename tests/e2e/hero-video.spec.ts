import { expect, test } from "@playwright/test";

const video = (page: import("@playwright/test").Page) => page.getByLabel("SözleşmeAI hizmet sözleşmesi oluşturma demosu");

test("hero videosu sessizce otomatik oynar ve döngüye girer", async ({ page }) => {
  await page.goto("/tr");
  await expect.poll(() => video(page).evaluate((el: HTMLVideoElement) => el.paused)).toBe(false);
  await expect(video(page)).toHaveAttribute("muted", "");
  await expect(video(page)).toHaveAttribute("loop", "");
  await expect(page.locator("#hero-video-description")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /demo videosunu (oynat|duraklat)/i })).toHaveCount(0);
});

test("ekran dışındaki video durur ve geri dönünce devam eder", async ({ page }) => {
  await page.goto("/tr");
  await expect.poll(() => video(page).evaluate((el: HTMLVideoElement) => el.paused)).toBe(false);
  await page.locator("#demo").scrollIntoViewIfNeeded();
  await expect.poll(() => video(page).evaluate((el: HTMLVideoElement) => el.paused)).toBe(true);
  await video(page).scrollIntoViewIfNeeded();
  await expect.poll(() => video(page).evaluate((el: HTMLVideoElement) => el.paused)).toBe(false);
});

test("hareket azaltma tercihinde poster görünür ve video duraklar", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tr");
  await video(page).scrollIntoViewIfNeeded();
  await expect.poll(() => video(page).evaluate((el: HTMLVideoElement) => el.paused)).toBe(true);
  await expect(video(page)).toHaveAttribute("poster", "/videos/sozlesmeai-hero-poster.webp");
  await expect(page.getByRole("button", { name: /demo videosunu (oynat|duraklat)/i })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("video yüklenemezse kapak ve hata açıklaması kalır", async ({ page }) => {
  await page.route("**/videos/sozlesmeai-hero.mp4", (route) => route.abort());
  await page.goto("/tr");
  await expect(page.getByRole("status").filter({ hasText: "Video yüklenemedi." })).toBeVisible();
  await expect(page.locator('img[src="/videos/sozlesmeai-hero-poster.webp"]')).toBeVisible();
});

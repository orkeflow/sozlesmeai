import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright, bu depoda İKİNCİ test yolu — `testsprite-plans/` altındaki on
 * senaryo düzyazı olarak duruyordu ve yalnızca TestSprite bulutuyla
 * koşabiliyordu. Buradaki paket aynı on senaryonun yerel, sağlayıcısız
 * karşılığı: `npm run test:e2e` tek komutla koşar, hiçbir LLM çağrısı
 * yapmaz, hiçbir kredi harcamaz.
 *
 * `E2E_BASE_URL` verilirse (örn. https://sozlesmeai.com) dev sunucusu
 * başlatılmaz ve testler o adrese gider; verilmezse kendi dev sunucusunu
 * 3100'de ayağa kaldırır. Port bilerek 3000 DEĞİL: geliştiricinin elindeki
 * `next dev` süreci kapanmasın, testler onun derleme durumuna da bağlı
 * olmasın.
 */
const PORT = Number(process.env.E2E_PORT ?? 3100);
const externalBaseUrl = process.env.E2E_BASE_URL;
const baseURL = externalBaseUrl ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  /* Demo panelleri zamanlayıcıyla (REVEAL_MS) çiziliyor; ilk derleme de
     Turbopack'te yavaş. Varsayılan 30s dar kalıyor. */
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : 4,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : [["list"], ["html", { open: "never" }]],
  outputDir: "test-results",
  /* Rotaları önden derletir — gerekçe tests/e2e/global-setup.ts başında. */
  globalSetup: "./tests/e2e/global-setup.ts",

  use: {
    baseURL,
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "off",
  },

  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 } },
    },
  ],

  webServer: externalBaseUrl
    ? undefined
    : {
        command: `npm run dev -- --port ${PORT}`,
        url: `http://localhost:${PORT}/tr`,
        reuseExistingServer: !process.env.CI,
        timeout: 240_000,
        stdout: "ignore",
        stderr: "pipe",
      },
});

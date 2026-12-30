import { expect, test } from "@playwright/test";

/**
 * Güven rozetlerinin otomatik kanıtı (docs/trust-claims.md). Arayüzde ve
 * Gizlilik Politikası'nda yazan iki iddiayı yerel derleme üzerinde ölçer:
 *
 *  - "Reklam, profilleme veya üçüncü taraf izleme çerezi yok" (cookies.p2):
 *    tarayıcıya yazılan her çerez bilinen bir birinci taraf adıdır.
 *  - "Sayfa görüntülenirken üçüncü taraf sunuculara istek gönderilmez"
 *    (processors.p2): sayfanın yaptığı her istek aynı origin'e ya da projenin
 *    kendi Supabase'ine gider.
 *
 * Bu testlerden biri kırmızıya dönerse rozet ve Politika metni artık
 * doğru değildir: önce ya kodu geri al ya da metni /lawyer ile değiştir.
 */
const PAGES = [
  "/tr",
  "/tr/privacy",
  "/tr/signup",
  "/tr/guides/kira-sozlesmesi-hazirlama",
];

/** Birinci taraf çerezleri: dil tercihi, oturum (Supabase SSR), çalışma alanı tercihi. */
const FIRST_PARTY_COOKIE = /^(NEXT_LOCALE|active_workspace|sb-[a-z0-9]+-auth-token(\.\d+)?(-code-verifier)?)$/;

function isAllowedHost(url: URL, origin: URL): boolean {
  if (url.protocol === "data:" || url.protocol === "blob:") return true;
  if (url.host === origin.host) return true;
  // Projenin kendi kimlik doğrulama ve veritabanı uç noktası.
  return url.hostname.endsWith(".supabase.co");
}

test.describe("Güven iddiaları", () => {
  for (const route of PAGES) {
    test(`${route} üçüncü taraf isteği yapmıyor`, async ({ page, baseURL }) => {
      const origin = new URL(baseURL!);
      const foreign: string[] = [];
      page.on("request", (request) => {
        const url = new URL(request.url());
        if (!isAllowedHost(url, origin)) foreign.push(url.origin);
      });

      await page.goto(route);
      await page.waitForLoadState("networkidle");
      // Alt bölümlerdeki tembel yüklenen içerik de sayılsın.
      await page.mouse.wheel(0, 20000);
      await page.waitForLoadState("networkidle");

      expect([...new Set(foreign)], `${route} üçüncü taraf istekleri`).toEqual([]);
    });
  }

  /* Saklama süreleri ve "Kısaca" kutusu (2026-10-13): süreler sahibin kararı
     ve aylık imha işi (20261013120000) bunları uygular. Satır kaybolursa
     Politika ile veritabanı ayrışır. Metinler messages/tr.json'dan. */
  test("/tr/privacy Kısaca kutusu ve saklama tablosu görünüyor", async ({ page }) => {
    await page.goto("/tr/privacy");
    const summary = page.getByRole("region", { name: "Kısaca" });
    await expect(summary).toBeVisible();
    await expect(summary.getByRole("listitem")).toHaveCount(6);

    const retention = page.locator("section#retention");
    await expect(retention.getByRole("heading", { name: /Saklama süreleri/ })).toBeVisible();
    for (const label of [
      "Hesap ve profil bilgileri",
      "Ödeme ve cayma hakkı onayı kayıtları",
      "İşlem ve kullanım kayıtları",
      "Yapay zekâ kullanım ölçümleri",
      "İletişim formu, destek e-postaları ve gönderilen e-postaların kopyaları",
    ]) {
      await expect(retention.getByText(label, { exact: true })).toBeVisible();
    }
    await expect(retention.getByText(/aylık periyodik imhada silinir/).first()).toBeVisible();
  });

  test("yalnızca birinci taraf çerezleri yazılıyor", async ({ page, context }) => {
    for (const route of PAGES) {
      await page.goto(route);
      await page.waitForLoadState("networkidle");
    }
    const names = (await context.cookies()).map((cookie) => cookie.name);
    const unknown = names.filter((name) => !FIRST_PARTY_COOKIE.test(name));
    expect(unknown, "tanınmayan çerezler").toEqual([]);
  });
});

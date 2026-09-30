import { request } from "@playwright/test";

/**
 * Rotaları ISITIR ve bunun tek bir sebebi var: `next dev` derlemeyi TALEP
 * ANINDA yapıyor ve Next 16 aynı dizin için ikinci bir dev sunucusuna izin
 * vermiyor, yani dört Playwright işçisi tek bir derleyiciyi paylaşıyor. Soğuk
 * başlangıçta ilk istek 15-20 saniye sürüyor; ölçüldü: ısıtma olmadan
 * `/tr/terms`, `/tr/privacy`, `/tr/signup`, `robots.txt` ve `llms.txt`
 * paralel koşuda düşüyor, tek işçiyle hepsi geçiyor. Yani düşen şey ürün
 * değil, derleyici kuyruğu.
 *
 * `E2E_BASE_URL` ile canlı bir adrese bakıldığında da zararsız: sıralı,
 * yalnızca GET, hiçbir oturum ve hiçbir ödeme yok.
 */
const ROUTES = [
  "/tr",
  "/en",
  "/tr/about",
  "/en/about",
  "/tr/contact",
  "/tr/terms",
  "/tr/privacy",
  "/tr/acceptable-use",
  "/tr/refunds",
  "/en/refunds",
  "/tr/guides",
  "/tr/guides/kira-sozlesmesinde-neler-olmali",
  "/tr/guides/sozlesmede-eksik-bilgi-bos-alan-ne-olur",
  "/tr/blog",
  "/tr/blog/sozlu-sozlesme-gecerli-mi",
  "/tr/blog/boyle-bir-yazi-yok",
  "/tr/blog/feed.xml",
  "/tr/yapay-zeka-ile-sozlesme-hazirlama",
  "/en/yapay-zeka-ile-sozlesme-hazirlama",
  "/tr/login",
  "/tr/signup",
  "/tr/dashboard",
  "/tr/archive",
  "/tr/settings",
  "/tr/admin",
  "/tr/style-guide",
  "/tr/s/gecersizTokenAbcdefghijklmnop",
  "/tr/xxx/yyy",
  "/robots.txt",
  "/sitemap.xml",
  "/llms.txt",
];

export default async function globalSetup() {
  const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${process.env.E2E_PORT ?? 3100}`;
  const context = await request.newContext({ baseURL });
  for (const route of ROUTES) {
    // Durum kodu BURADA denetlenmez: iddialar testlerin işi, bu adım yalnızca
    // derleyiciyi önden çalıştırır. 404 bekleyen rotalar da listede.
    await context.get(route, { timeout: 120_000 }).catch(() => undefined);
  }
  await context.dispose();
}

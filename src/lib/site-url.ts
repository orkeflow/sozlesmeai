import "server-only";

import { headers } from "next/headers";

/**
 * Alan adı yapılandırılmamışsa düşülecek kök.
 *
 * Bir sabit, çünkü `siteOrigin()` canonical/hreflang/sitemap üretiyor ve
 * BOŞ DÖNEMEZ: env eksikse `metadataBase` kurulamaz ve Next göreli bir
 * metadata alanını çözemeyip DERLEMEYİ kırar (Next docs, generate-metadata.md
 * "Using a relative path ... without configuring a metadataBase will cause a
 * build error"). Yanlış bir origin'den tek korunma `check:seo`nun canonical
 * host kontrolü.
 */
const FALLBACK_ORIGIN = "https://sozlesmeai.com";

/** `NEXT_PUBLIC_SITE_URL`, sondaki eğik çizgiler kırpılmış; tanımsızsa null. */
function configuredOrigin(): string | null {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!configured) return null;
  return configured.replace(/\/+$/, "");
}

/**
 * Uygulamanın mutlak kökü — dışarıya verilen her geri dönüş adresinin tabanı.
 *
 * `NEXT_PUBLIC_SITE_URL` tanımlıysa O kazanır. Sebebi Supabase tarafında
 * öğrenildi: GoTrue bu değeri "Redirect URLs" allow-list'iyle karşılaştırıyor
 * ve eşleşmezse SESSİZCE atıp Dashboard'daki Site URL'e düşüyor (hata
 * döndürmüyor, e-posta yine gidiyor) — `Host` başlığından türetilen kök ise
 * her origin'de değişir (apex/www, preview dağıtımı, LAN IP, localhost) ve
 * hepsinin ayrı ayrı listede olması gerekir. Sabit bir env değeri bu sınıf
 * hatayı kökten kapatır.
 *
 * Host hiç yoksa `http://null/...` gibi reddedilecek bir dize üretmemek için
 * localhost'a düşülür.
 *
 * BURADA, `src/actions/auth.ts` içinde DEĞİL: aynı kuralı SEO kanonik kökü ve
 * e-posta dönüş adresleri paylaşıyor. İkinci bir kopya, yukarıdaki "sessizce
 * düşer" tuzağının ikinci bir kopyası olurdu. (Creem checkout'u 2026-09-23'e
 * kadar bunun ikinci tüketicisiydi; ödeme gömülü çerçeveye taşınınca
 * `success_url` gönderilmemeye başlandı — bkz. payments/creem/checkout.ts.)
 */
export async function getBaseUrl() {
  const configured = configuredOrigin();
  if (configured) return configured;

  const h = await headers();
  const host = h.get("host");
  if (!host) return "http://localhost:3000";

  const proto = h.get("x-forwarded-proto") ?? (process.env.NODE_ENV === "production" ? "https" : "http");
  return `${proto}://${host}`;
}

/**
 * Sitenin kanonik kökü — SEO metadata'sı için.
 *
 * `getBaseUrl()`DEN AYRI ve SENKRON, iki ayrı sebeple:
 *
 * 1) `headers()` bir "request-time API". `sitemap.ts`, `robots.ts` ve
 *    `generateMetadata` bunu çağırdığı anda rota statik olmaktan çıkar; her
 *    istekte yeniden üretilen bir sitemap tarayıcıya hiçbir şey kazandırmaz.
 * 2) Canonical'ın TANIMI gereği tek bir adresi olmalı. `Host` başlığından
 *    türetmek, `sozlesmeai.vercel.app` üstünden gelen isteğin kendini
 *    canonical ilan etmesi demektir — yani kopya içerik. Bu fonksiyon her
 *    zaman aynı kökü döndürür, isteği kim yaparsa yapsın.
 *
 * `sozlesmeai.vercel.app` KAPATILMIYOR (testsprite-api/* üretime oradan
 * vuruyor); kopya sorunu yönlendirmeyle değil, o host'un da `.com`u canonical
 * göstermesiyle çözülüyor — bu fonksiyonun sabit dönmesi tam olarak budur.
 */
export function siteOrigin(): string {
  return configuredOrigin() ?? FALLBACK_ORIGIN;
}

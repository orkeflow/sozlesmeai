import type { Metadata } from "next";

import { routing } from "@/i18n/routing";
import { siteOrigin } from "@/lib/site-url";
import { getActiveProductGuides, PRODUCT_GUIDES } from "@/lib/seo/product-guides";

/**
 * Canonical + hreflang üretimi — ARAMA MOTORUNA AÇIK rotalar için.
 *
 * NEDEN SAYFA BAŞINA, LAYOUT'TA DEĞİL: Next metadata'yı üst segmentten alta
 * SIĞ birleştiriyor; bir alan adını çocuk tanımlamazsa üsttekini AYNEN miras
 * alıyor (Next docs, generate-metadata.md "Inheriting fields"). `alternates`
 * kök layout'a konsaydı `/tr/about` kendini `canonical: /tr` olarak ilan
 * ederdi — sessiz, tarayıcıda görünmeyen, ancak Search Console'da aylar sonra
 * "kopya sayfa" olarak beliren bir hata. Her sayfa kendi yolunu verir.
 *
 * MUTLAK URL üretilir, `metadataBase`e göreli değil: aynı fonksiyon
 * `sitemap.ts` tarafından da okunuyor ve orada `metadataBase` diye bir şey
 * yok. Tek kaynak olmasının bedeli bir `${origin}` öneki.
 */

/**
 * Dizine girecek rotaların TAMAMI. Yollar iki dilde de aynı (`/tr/about`,
 * `/en/about`) — `routing.ts`te `pathnames` haritası yok ve eklemek ayrı bir
 * refactor. `""` landing.
 */
const STATIC_ROUTES = [
  "",
  "/about",
  "/contact",
  "/terms",
  "/privacy",
  "/acceptable-use",
  "/refunds",
  "/guides",
] as const;

/**
 * Public preparation guides were authorized on 2026-10-09. Private application
 * surfaces remain excluded; guides only describe preparation and product use.
 */
export type IndexableRoute = (typeof STATIC_ROUTES)[number] | (typeof PRODUCT_GUIDES)[number]["path"];

export const INDEXABLE_ROUTES: readonly IndexableRoute[] = [
  ...STATIC_ROUTES,
  ...getActiveProductGuides().map((guide) => guide.path),
];

/**
 * `https://site/tr/about` — tek bir dilin mutlak adresi.
 *
 * `locale` DARALTILMAMIŞ `string`, bilerek: `params`ten gelen değer bu projede
 * her yerde `string` (bkz. CLAUDE.md — `Locale`ı daraltmak her
 * `setRequestLocale(locale)` çağrısında bir cast'e mal olurdu). Geçersiz bir
 * locale zaten `[locale]/layout.tsx`teki `hasLocale` kontrolünde 404'e düşer.
 */
export function localeUrl(locale: string, path: IndexableRoute): string {
  return `${siteOrigin()}/${locale}${path}`;
}

/**
 * Bir rotanın her dildeki adresi, `hreflang` anahtarlarıyla.
 *
 * `x-default` varsayılan dile bağlanır (`routing.defaultLocale` = tr): dili
 * çözülemeyen ziyaretçi Türkçeye düşer, ki ürünün ana pazarı orası.
 */
export function localeLanguages(path: IndexableRoute): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const locale of routing.locales) {
    languages[locale] = localeUrl(locale, path);
  }
  languages["x-default"] = localeUrl(routing.defaultLocale, path);
  return languages;
}

/** `generateMetadata` içine doğrudan serilecek `alternates` bloğu. */
export function localeAlternates(locale: string, path: IndexableRoute): Metadata["alternates"] {
  return {
    canonical: localeUrl(locale, path),
    languages: localeLanguages(path),
  };
}

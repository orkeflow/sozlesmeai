import type { Metadata } from "next";

import { routing } from "@/i18n/routing";
import { siteOrigin } from "@/lib/site-url";
import { GUIDE_SLUGS, type GuideSlug } from "@/components/guides/guides";
import { BLOG_SLUGS } from "@/lib/blog/posts";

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
 * Sabit (rehber DIŞI) rotalar. Yollar iki dilde de aynı (`/tr/about`,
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
  "/blog",
  // Ticari niyet sayfası (2026-09-28, docs/seo/keywords.md C grubu) — rehber
  // DEĞİL, bu yüzden `GUIDE_SLUGS`ten türemiyor, burada elle listeleniyor.
  "/yapay-zeka-ile-sozlesme-hazirlama",
] as const;
export type StaticRoute = (typeof STATIC_ROUTES)[number];

/**
 * Bir rehberin URL'i, `guides.ts`teki `GuideSlug` birleşiminden ÜRETİLEN bir
 * şablon-değişmez tip — elle yazılmış bir ikinci liste değil. `GUIDE_SLUGS`
 * tek kaynak: sitemap, hreflang, canonical ve `check-seo.mjs`in elle aynalanan
 * kopyası hep oradan besleniyor (yeni bir rehber eklemek `guides.ts`teki
 * diziye bir slug eklemek demek).
 */
export type GuideRoute = `/guides/${GuideSlug}`;

/**
 * Bir blog yazısının URL'i. Slug'lar JSON'dan geldiği için (bkz.
 * `src/lib/blog/posts.ts`) literal bir birleşim yok — `string`. Tek kaynak yine
 * tek: `BLOG_SLUGS`; `check-seo.mjs` aynı listeyi `src/content/blog/*.json`
 * dosya adlarından okuyor, elle aynalamıyor.
 */
export type BlogRoute = `/blog/${string}`;

/**
 * Dizine girecek rotaların TAMAMI. Burada olmayan her şey `robots.ts`te
 * kapalı ve ilgili layout'ta `noindex`.
 */
export type IndexableRoute = StaticRoute | GuideRoute | BlogRoute;

export const INDEXABLE_ROUTES: readonly IndexableRoute[] = [
  ...STATIC_ROUTES,
  ...GUIDE_SLUGS.map((slug): GuideRoute => `/guides/${slug}`),
  ...BLOG_SLUGS.map((slug): BlogRoute => `/blog/${slug}`),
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

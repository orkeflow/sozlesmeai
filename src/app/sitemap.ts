import type { MetadataRoute } from "next";

import { routing } from "@/i18n/routing";
import { GUIDE_MODIFIED_AT } from "@/lib/seo/product-guides";
import {
  INDEXABLE_ROUTES,
  localeLanguages,
  localeUrl,
  type IndexableRoute,
} from "@/lib/seo/alternates";

/**
 * `/sitemap.xml`.
 *
 * TEK DOSYA, `[locale]` ALTINDA DEĞİL — ve bu bir tercih değil, zorunluluk:
 * metadata route handler'ına Next hiçbir argüman geçmiyor (`GET()` parametresiz
 * üretiliyor) ve `next/root-params` Route Handler'larda çalışmıyor. Yani
 * `[locale]` altındaki bir sitemap hangi dilde olduğunu ÖĞRENEMEZ. Dil bilgisi
 * bunun yerine her kaydın `alternates.languages` alanında taşınıyor.
 *
 * MUTLAK URL ZORUNLU: sitemap sayfa render'ından ayrı çalıştığı için
 * `metadataBase` burada erişilebilir değil, Next `<loc>` ve her `hreflang`
 * href'ini HAM basıyor. `localeUrl()` zaten mutlak dönüyor.
 *
 * `lastModified` BİLEREK YOK: elde yalnızca "son dağıtım zamanı" var,
 * içeriği değişmemiş bir sayfaya her derlemede yeni bir tarih basmak Google'a
 * yanlış bilgi vermek olur ve alanın tamamen yok sayılmasına yol açar.
 */

/** Tarayıcıya "bu sayfa ne kadar önemli" sinyali; landing 1, yasal metinler en düşük. */
const PRIORITY: Partial<Record<IndexableRoute, number>> = {
  "": 1,
  "/about": 0.6,
  "/contact": 0.5,
  "/terms": 0.3,
  "/privacy": 0.3,
  "/acceptable-use": 0.3,
  "/refunds": 0.3,
  "/guides": 0.7,
};

const CHANGE_FREQUENCY: Partial<Record<IndexableRoute, MetadataRoute.Sitemap[number]["changeFrequency"]>> = {
  "": "weekly",
  "/about": "monthly",
  "/contact": "yearly",
  "/terms": "yearly",
  "/privacy": "yearly",
  "/acceptable-use": "yearly",
  "/refunds": "yearly",
  "/guides": "monthly",
};

export default function sitemap(): MetadataRoute.Sitemap {
  return INDEXABLE_ROUTES.flatMap((path) =>
    routing.locales.map((locale) => ({
      url: localeUrl(locale, path),
      changeFrequency: CHANGE_FREQUENCY[path] ?? "monthly",
      priority: PRIORITY[path] ?? 0.7,
      ...(path.startsWith("/guides/") ? { lastModified: GUIDE_MODIFIED_AT } : {}),
      alternates: { languages: localeLanguages(path) },
    })),
  );
}

import type { MetadataRoute } from "next";

import { routing } from "@/i18n/routing";
import {
  INDEXABLE_ROUTES,
  localeLanguages,
  localeUrl,
  type IndexableRoute,
  type StaticRoute,
} from "@/lib/seo/alternates";
import { GUIDES } from "@/components/guides/guides";
import { BLOG_POSTS } from "@/lib/blog/posts";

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
 * `lastModified` yalnızca rehber sayfalarında basılır, kendi `updatedAt`
 * alanlarından (`GUIDES`) — diğer her rota için hâlâ BİLEREK YOK: elde
 * yalnızca "son dağıtım zamanı" var, içeriği değişmemiş bir sayfaya her
 * derlemede yeni bir tarih basmak Google'a yanlış bilgi vermek olur ve
 * alanın tamamen yok sayılmasına yol açar.
 */

/**
 * Tarayıcıya "bu sayfa ne kadar önemli" sinyali; landing 1, yasal metinler en
 * düşük. Yalnızca SABİT rotalar için tam bir `Record` — rehber detay
 * sayfalarının hepsi aynı varsayılanı paylaşır (`GUIDE_PRIORITY`/
 * `GUIDE_CHANGE_FREQUENCY`), böylece yeni bir rehber `guides.ts`teki listeye
 * bir slug eklemekle sitemap'e otomatik doğru değerle girer — bu dosyaya
 * dokunmaya gerek kalmaz.
 */
const STATIC_PRIORITY: Record<StaticRoute, number> = {
  "": 1,
  "/about": 0.6,
  "/contact": 0.5,
  "/terms": 0.3,
  "/privacy": 0.3,
  "/acceptable-use": 0.3,
  "/refunds": 0.3,
  "/guides": 0.6,
  "/blog": 0.6,
  // Ticari niyet sayfası — landing'in hemen altında, rehberlerle aynı ağırlık.
  "/yapay-zeka-ile-sozlesme-hazirlama": 0.7,
};
const GUIDE_PRIORITY = 0.6;

const STATIC_CHANGE_FREQUENCY: Record<StaticRoute, MetadataRoute.Sitemap[number]["changeFrequency"]> = {
  "": "weekly",
  "/about": "monthly",
  "/contact": "yearly",
  "/terms": "yearly",
  "/privacy": "yearly",
  "/acceptable-use": "yearly",
  "/refunds": "yearly",
  "/guides": "weekly",
  // Hafta içi her gün yeni yazı (bkz. `.claude/skills/blog-post`).
  "/blog": "daily",
  "/yapay-zeka-ile-sozlesme-hazirlama": "monthly",
};
const GUIDE_CHANGE_FREQUENCY: MetadataRoute.Sitemap[number]["changeFrequency"] = "monthly";

function isStaticRoute(path: IndexableRoute): path is StaticRoute {
  return path in STATIC_PRIORITY;
}

function priorityFor(path: IndexableRoute): number {
  return isStaticRoute(path) ? STATIC_PRIORITY[path] : GUIDE_PRIORITY;
}

function changeFrequencyFor(path: IndexableRoute): MetadataRoute.Sitemap[number]["changeFrequency"] {
  return isStaticRoute(path) ? STATIC_CHANGE_FREQUENCY[path] : GUIDE_CHANGE_FREQUENCY;
}

/**
 * Rehber/yazı yolu -> kendi `updatedAt`i. Sabit rotalarda anahtar yok — tek
 * istisna `/blog`: indeksin içeriği en yeni yazıyla değiştiği için onun tarihini
 * taşır (uydurma bir "derleme zamanı" değil, gerçek bir içerik değişikliği).
 */
const GUIDE_UPDATED_AT: Partial<Record<IndexableRoute, string>> = Object.fromEntries([
  ...GUIDES.map((guide) => [`/guides/${guide.slug}`, guide.updatedAt]),
  ...BLOG_POSTS.map((post) => [`/blog/${post.slug}`, post.updatedAt]),
  ...(BLOG_POSTS.length > 0
    ? [["/blog", BLOG_POSTS.map((post) => post.updatedAt).sort().at(-1)]]
    : []),
]);

export default function sitemap(): MetadataRoute.Sitemap {
  return INDEXABLE_ROUTES.flatMap((path) =>
    routing.locales.map((locale) => {
      const lastModified = GUIDE_UPDATED_AT[path];
      return {
        url: localeUrl(locale, path),
        changeFrequency: changeFrequencyFor(path),
        priority: priorityFor(path),
        ...(lastModified ? { lastModified } : {}),
        alternates: { languages: localeLanguages(path) },
      };
    }),
  );
}

import type { MetadataRoute } from "next";

import { routing } from "@/i18n/routing";
import { siteOrigin } from "@/lib/site-url";

/**
 * `/robots.txt`.
 *
 * ⚠️ BU DOSYA `src/app/` KÖKÜNDE DURMAK ZORUNDA, `src/app/[locale]/` altında
 * DEĞİL. Next'in `get-metadata-route.js` dosyası uzantıyı `page === "/robots"`
 * KESİN EŞİTLİĞİYLE ekliyor; `[locale]` altına konursa sayfa `/[locale]/robots`
 * olur, `.txt` hiç eklenmez ve dosya `/tr/robots` adresinden servis edilir —
 * yani `/robots.txt` 404 kalmaya devam eder. Kök layout'un `[locale]` altında
 * olması bunu engellemiyor: metadata dosyaları Route Handler'a derleniyor ve
 * layout gerektirmiyor (aynı sebeple `src/app/favicon.ico` de çalışıyor).
 *
 * `src/proxy.ts` matcher'ı (`.*\..*`) nokta içeren yolları dışladığı için
 * `/robots.txt` next-intl'in dil yönlendirmesine takılmaz.
 */

/**
 * Locale önekinden SONRAKİ kapalı yollar.
 *
 * Neden tek tek yazılıyor: robots.txt eşleşmesi ÖNEK tabanlı ve bu uygulamada
 * her yol `/tr` ya da `/en` ile başlıyor. Çıplak `/dashboard` yazmak
 * `/tr/dashboard`ı KAPATMAZ — joker karaktere güvenmek yerine her dil için
 * gerçek önek üretiliyor.
 */
const PRIVATE_PATHS = [
  "/dashboard",
  "/contracts",
  "/archive",
  "/settings",
  "/billing",
  "/templates",
  "/admin",
  "/s/",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/auth-code-error",
  "/style-guide",
] as const;

/**
 * Yapay zekâ tarayıcıları — GEO'nun (Generative Engine Optimization) teknik
 * yarısı.
 *
 * Bunlar `*` kuralına DAHİL DEĞİL, çünkü robots.txt'te bir bot yalnızca
 * KENDİSİNE EN ÖZEL eşleşen grubu okur: `User-agent: GPTBot` diye bir blok
 * varsa o bot `*` bloğunu tamamen yok sayar. Bu yüzden her birine aynı
 * `disallow` listesi ayrıca veriliyor — aksi hâlde `/s/` altındaki sözleşme
 * metinleri bu botlara açık kalırdı.
 *
 * Existing training-crawler permissions are retained as a separate product
 * choice. GPTBot training permission does not control OAI-SearchBot search
 * access, and Google-Extended does not control Google Search inclusion.
 * Crawling permission alone does not guarantee indexing or citation.
 */
const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "meta-externalagent",
  "CCBot",
] as const;

export default function robots(): MetadataRoute.Robots {
  const origin = siteOrigin();

  const disallow = [
    "/api/",
    ...routing.locales.flatMap((locale) => PRIVATE_PATHS.map((path) => `/${locale}${path}`)),
  ];

  return {
    rules: [
      { userAgent: "*", allow: "/", disallow },
      { userAgent: [...AI_CRAWLERS], allow: "/", disallow },
    ],
    sitemap: `${origin}/sitemap.xml`,
    // `host` BİLEREK YOK: yalnızca Yandex'in okuduğu, standart dışı bir
    // direktif ve çıplak alan adı bekliyor — `siteOrigin()` ise şema taşıyan
    // bir URL döndürüyor. Kanonik host bilgisini zaten her sayfadaki
    // `rel=canonical` taşıyor.
  };
}

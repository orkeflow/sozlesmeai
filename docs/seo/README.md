# SEO / GEO / AEO

Ajan: `.claude/agents/seo-geo-aeo.md` — komut: `/seo`
Denetim: `npm run check:seo` (`scripts/check-seo.mjs`)

## Dosyalar

| Dosya | Ne |
| --- | --- |
| `keywords.md` | Niş anahtar kelime defteri; gözlem tabanlı, hacim rakamı yok |
| `log.md` | Koşu günlüğü, en yeni en üstte |
| `state.json` | Ajanın makine tarafından okuduğu durum |

## Kod tarafı

| Yer | İş |
| --- | --- |
| `src/app/robots.ts` | Tarama izinleri + AI tarayıcıları (GEO'nun teknik yarısı) |
| `src/app/sitemap.ts` | Adres listesi + hreflang |
| `src/app/llms.txt/route.ts` | Üretken motorlara ürün özeti ve "ne YAPMAZ" listesi |
| `src/lib/seo/alternates.ts` | `INDEXABLE_ROUTES` + canonical/hreflang üretimi |
| `src/lib/seo/noindex.ts` | Oturum arkası yüzeyler için `noindex` |
| `src/components/seo/structured-data.tsx` | Organization / WebSite / SoftwareApplication / FAQPage / Breadcrumb |
| `src/app/[locale]/opengraph-image.tsx` | Sosyal paylaşım görseli |
| `src/lib/social.ts` | Sosyal profiller: footer ikonları + `Organization.sameAs` (tek liste) |

**Yeni genel bir sayfa eklenirse** `INDEXABLE_ROUTES` güncellenir — sitemap,
hreflang ve denetim scripti o tek listeden besleniyor.

## Bu iş neye dayanıyor

Üç harf üç ayrı işi anlatıyor: **SEO** sonuç listesinde çıkmak, **AEO** AI
Overview / sesli asistanda cevap olarak seçilmek (`FAQPage` + net soru–cevap),
**GEO** ChatGPT/Perplexity/Claude'un kaynak göstermesi (`robots.txt` izinleri +
`/llms.txt` + alıntılanabilir metin).

## Bilinmesi gereken iki tuzak

1. **`NEXT_PUBLIC_SITE_URL` canonical'ı belirler ve derleme anında gömülür.**
   Üretimde yanlışsa her sayfa kendini başka bir alan adı ilan eder, Google
   asıl alan adını kopya sayar ve buradaki işin tamamı boşa gider.
   `check:seo` bunu ayrı bir kontrol olarak yakalar.
2. **`/[locale]/s/[token]` gerçek sözleşme metni taşıyor ve oturum istemiyor.**
   Hem `robots.txt`te kapalı hem sayfada `noindex` — ikisi de gerekli, çünkü
   `Disallow` yalnızca taramayı engeller, dışarıdan bağlantı verilen bir adres
   yine de dizine girebilir.

## Kapsam dışı

- **Bing Webmaster kurulumu ve eski GoDaddy park sayfasının indeksten
  temizlenmesi** — ayrı bir oturuma bırakıldı (2026-09-23). Bing için env:
  `BING_SITE_VERIFICATION` (kök layout'ta okunuyor, boşsa etiket basılmaz).

## Google Search Console (2026-10-10'dan beri doğrulanmış)

- Mülk: **URL öneki `https://sozlesmeai.com/`**, sahibin Google hesabında.
  Yöntem: **HTML etiketi** — `GOOGLE_SITE_VERIFICATION` Vercel'de `sozlesmeai`
  **projesinin** Production env'inde; `src/app/[locale]/layout.tsx`
  `metadata.verification.google` olarak basıyor. Etiketi kaldırmak doğrulamayı
  düşürür.
- ⚠️ Değişken **proje düzeyinde** olmalı. Takım düzeyindeki "Shared" env bir
  projeye bağlanmadıkça hiçbir projeye ulaşmaz — ilk denemede bu yüzden etiket
  basılmadı. Env değişikliği yalnızca yeni deploy'da (Redeploy) devreye girer.
- Kontrol: `curl -s https://sozlesmeai.com/tr | grep google-site-verification`.
- `sitemap.xml` 2026-10-10'da gönderildi (12 adres).
- **Rehber/blog içerik bölümü** — 2026-09-27/28'de açıldı, **2026-10-01'de
  sahibin kararıyla tamamen kaldırıldı** (sitede hukuki bilgi veren içerik
  kalmayacak). `keywords.md` B ve C grupları bu yüzden hedefsiz; geri açılmaz.


---

_The sections below were moved verbatim from `CLAUDE.md` on 2026-09-29._

## SEO / GEO / AEO

Added 2026-09-23, when the live site was measured and found to have **no search infrastructure at all**: `/robots.txt` and `/sitemap.xml` both 404, no canonical, no hreflang, no OpenGraph, no structured data — and `/[locale]/s/[token]`, which renders real contract text with no session, was **indexable**. Three letters, three jobs: **SEO** is appearing in the result list, **AEO** is being picked as the answer in AI Overviews (carrier: `FAQPage` plus clean Q&A blocks), **GEO** is ChatGPT/Perplexity/Claude *citing* the product (carrier: AI-crawler rules in `robots.txt`, `/llms.txt`, quotable prose).

- **`robots.ts` and `sitemap.ts` must sit at `src/app/`, not under `[locale]`.** For robots this is load-bearing: Next appends the extension on a `page === "/robots"` **exact equality** (`get-metadata-route.js`), so under `[locale]` the page is `/[locale]/robots`, never gets `.txt`, and `/robots.txt` stays a 404. The sitemap has a different reason — a metadata Route Handler is generated with **no arguments at all** and `next/root-params` does not work in Route Handlers, so a sitemap under `[locale]` cannot know which locale it is. One locale-agnostic file, languages carried per entry in `alternates.languages`. Sitemap URLs must be **absolute**: `metadataBase` is not resolved there and Next prints `<loc>` raw.
- **`alternates` is set per page and deliberately NOT in the root layout.** Next shallow-merges metadata and a child that omits a key inherits the parent's value *verbatim*, so a layout-level `alternates` would make `/tr/about` declare its canonical as `/tr` — silent, invisible in the browser, surfacing months later as "duplicate page". The corollary is the other half of the same trap: a page setting `alternates: { canonical }` **wipes the inherited `languages`**, so `localeAlternates()` (`src/lib/seo/alternates.ts`) always returns both together. `INDEXABLE_ROUTES` there is the single list feeding the sitemap, the hreflang set **and** `check:seo` — a new public route is one edit.
- **`noindex` and `Disallow` are both required and neither replaces the other.** `Disallow` stops crawling, but an address linked from outside can still be indexed (title only); the page-level `noindex` is the instruction from the page itself. The one that matters is `/[locale]/s/[token]`: contract text, no session, the token *is* the authorization. `src/lib/seo/noindex.ts` also covers the `(app)`/`(auth)`/`(admin)` group layouts — route groups are transparent to metadata, so one export per group covers every page beneath it.
- **`meta.*` is metadata-only; visible copy is a separate key.** The title was rewritten to lead with the head term and name the four templates without changing a word on screen. Where the two collide — `about.title` and `contact.title` are the pages' `<h1>` — the search title lives in a separate `metaTitle` key rather than lengthening a correct heading.
- **Structured data writes no new sentences.** Every field in `src/components/seo/structured-data.tsx` is read from the message files; a schema asserting something not on screen violates Google's own policy and is exactly how a "guaranteed valid contract" claim would sneak past design.md §1 / PRD FR-07. `FAQPage` reads `FAQ_ITEMS` exported from `faq-section.tsx`, so schema and screen cannot diverge. **`Offer.price` is parsed from the on-screen price label** via `usdAmountFromLabel()` — writing the number here would have been the **third** hand-synced price copy — and an unparseable label means the `offers` block is not emitted at all.
- **`/llms.txt` is a Route Handler, not a static file** (`src/app/llms.txt/route.ts`): links must be absolute and hardcoding the origin in `public/` would be a second copy of the site root. It carries no price, only a link to `/#pricing`. Its **"Ne YAPMAZ" list is the load-bearing half** — the only place that tells a model the product does not sign anything, does not write petitions, and does not produce the form-bound contract types.
- **`siteOrigin()` is separate from `getBaseUrl()` and synchronous.** `getBaseUrl()` reads the `Host` header, which is right for auth redirects and **wrong for canonical** (it would let a request arriving via `sozlesmeai.vercel.app` declare itself canonical), and it is a request-time API, which would turn `sitemap.ts` and `robots.ts` dynamic.
- **`npm run check:seo` is the gate**, shaped like the others: plain Node, GET only, no app, no DB, no credit. It mirrors `INDEXABLE_ROUTES` and the robots rules **by hand**, for the same reason `check-pdf.mjs` mirrors the Chromium flags. Two of its checks are the point of the file: **canonical host** (catches a wrong `NEXT_PUBLIC_SITE_URL` in production, the single setting that silently voids all of this) and **noindex on `/s/`**.
- The agent is `.claude/agents/seo-geo-aeo.md` (`/seo`), notebook `docs/seo/`. Hard limits are in the agent file: no legal-guarantee wording, no targeting **dilekçe** or **e-imza** (both cancelled, not deferred — and "yapay zeka ile dilekçe" is a *common* competitor term, which is why the ban is explicit), no price figures, no edits to the factual claims on `/terms`, `/privacy`, `/about`.
- **Current state (since 2026-10-09):** `/guides` is back as **product preparation guides**: `src/lib/seo/product-guides.ts`, `productGuides.*`, `src/components/guides/product-guide-view.tsx`, listed in `INDEXABLE_ROUTES`. They explain template fields, examples and the workflow, and they give no legal information. The blog and the commercial page stay removed. The paragraph that follows is history.
- **Guides, blog and `/yapay-zeka-ile-sozlesme-hazirlama` were removed on 2026-10-01** (owner's decision: no page on the site gives legal information; the product is positioned as a template-based, AI-assisted document editor, and on the landing "hukuk" appears only in the single footer line "Hukuki danışmanlık değildir."). Pages, components, messages, specs, the `blog-post` skill and `check:blog` are deleted, not noindexed. Do not reintroduce them. The history below is kept for context only. ~~Guides (`/[locale]/guides/[slug]`, 2026-09-27; second batch 2026-09-28) are where the long-tail keywords live.~~ Ten question-shaped guides, each with 2–3 `related` links from `keywords.md` group B, spec in `src/components/guides/guides.ts` (the `legal/documents.ts` pattern, full message paths), text under `guides.*` in both message files, `GUIDE_SLUGS` feeding `INDEXABLE_ROUTES` so sitemap, hreflang and `check:seo` pick new guides up by themselves; `Article` + per-page `FAQPage` read from the same messages. **They make legal claims, so a guide edit is a `/lawyer` read**: every cited article is `verified` in `docs/legal/statutes.md` (2026-09-27, via Lexpera — mevzuat.gov.tr was unreachable, re-check there). **`/yapay-zeka-ile-sozlesme-hazirlama`** (2026-09-28) is the one commercial-intent page (keywords.md group C): a static route in `STATIC_ROUTES`, template list from `getActiveTemplates()`, its own `FAQPage` from `AI_DRAFTING_FAQ_ITEMS`, no price, no competitor names. **A daily cloud routine** (`trig_01Gj4BC2R7QaigeMw7UjmuNb`, 07:00 TR) runs this agent and may only open a `seo/daily-*` PR — never push to main or deploy; a guide draft in that PR needs a `/lawyer` read before merge. Deposit and lease-term/termination guides are deliberately absent until the `rental` deposit and term clauses (see Open items) is fixed — a correct guide would contradict the product's own template.
- **Still open:** Bing verification (Google Search Console was verified 2026-10-10 — see "Google Search Console" above), the stale GoDaddy parking-page entry in the index. Measured 2026-09-23: the `kira sözleşmesi örneği` SERP is ten law-firm blogs giving away Word files, so the head terms are the wrong axis for a paid product.

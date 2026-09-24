# SEO koşu günlüğü

En yeni en üstte.

## 2026-09-23 — altyapı kuruldu

Başlangıç durumu ölçüldü: `/robots.txt` 404, `/sitemap.xml` 404, hiçbir sayfada
canonical/hreflang/OG/JSON-LD yok, `/[locale]/s/[token]` dizine girebilir
durumda, `<title>` markasız ve anahtar kelimesiz.

Yapılanlar:

- `robots.ts` + `sitemap.ts` (hreflang'li, 10 adres), `/llms.txt`.
- Sayfa başına canonical + `hreflang` tr/en/x-default; kök `metadataBase`,
  `title.template`, OpenGraph, Twitter kartı, arama konsolu doğrulama yuvaları.
- **`noindex`:** paylaşım sayfası (`/s/[token]`) ve `(app)`/`(auth)`/`(admin)`
  grupları. Paylaşılan sözleşme metni artık dizine giremez.
- JSON-LD: Organization, WebSite, SoftwareApplication+Offer, **FAQPage**
  (landing, 5 soru — ekrandaki SSS ile tek kaynaktan), BreadcrumbList.
  `Offer.price` ekrandaki `$4.99` etiketinden ayrıştırılıyor, koda yazılmıyor.
- OG görseli (`[locale]/opengraph-image.tsx`, derleme anında üretiliyor).
- `meta.title` yeniden yazıldı: "Sözleşmeni anlat, taslağın hazır olsun" (38
  krk, markasız, anahtar kelimesiz) → "Sözleşme hazırlama — kira, iş, NDA,
  hizmet · SözleşmeAI" (55 krk). Ekranda görünen hiçbir metin değişmedi.
- `/about` ve `/contact` için `metaTitle` anahtarı eklendi — `title` görünür
  `<h1>` olduğu için arama başlığı ondan ayrıldı.
- `npm run check:seo` yazıldı ve yeşile çekildi (10 sayfa + robots + sitemap +
  varlıklar).

Bulgular:

- **`kira sözleşmesi örneği` SERP'i ücretsiz Word indiren hukuk bürolarının
  elinde** — ilk 10 sonucun tamamı. Baş terimlerle doğrudan yarışmak yanlış
  eksen; bkz. `keywords.md` A grubu.
- Türkçe rakipler: LegalEngine, Lextum, SonKarar, Attornaid.
- "dilekçe" terimi bu alanda çok geçiyor ama ürün onu **iptal etmişti** —
  ajan tanımına yasak olarak yazıldı.

Açık kalanlar: Search Console/Bing doğrulaması, GoDaddy park sayfası indeks
temizliği, üretim `NEXT_PUBLIC_SITE_URL` değeri, rehber içerik bölümü.

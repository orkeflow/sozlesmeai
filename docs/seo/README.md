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

- **Google Search Console / Bing Webmaster kurulumu ve eski GoDaddy park
  sayfasının indeksten temizlenmesi** — ayrı bir oturuma bırakıldı (2026-09-23).
  Doğrulama anahtarları için env: `GOOGLE_SITE_VERIFICATION`,
  `BING_SITE_VERIFICATION` (kök layout'ta okunuyor, boşsa etiket basılmaz).
- **Rehber/blog içerik bölümü** — anahtar kelimelerin gideceği sayfalar henüz
  yok; `keywords.md` B grubunun tamamı buna bağlı. Yeni rota açmak bir ürün
  kararı, ajan kendiliğinden yapmaz.

# SEO koşu günlüğü

En yeni en üstte.

## 2026-09-27 — rehber ("guides") bölümü: ilk beş sayfa, yerelde yeşil, DEPLOY EDİLMEDİ

Kullanıcı onayladı: yeni bir rota TÜRÜ (`/guides`, `/guides/[slug]`) — ajan
tanımının "yeni rota ürün kararıdır, sor" kuralı bu onayla karşılandı, plan
`~/.claude/plans/seo-geo-ve-aeo-snazzy-whistle.md`de yazılı.

**Neden:** `docs/seo/keywords.md` B grubu (soru biçimli, AEO'ya en uygun
kelimeler) 2026-09-23'ten beri "koyacak sayfa yok" notuyla bekliyordu — tek
pazarlama sayfası ve beş soruluk landing SSS'si dışında bir yüzey yoktu.

**Kelime seçimi (WebSearch ile SERP niyeti ölçülerek, bu oturumda):**

| Kelime | SERP gözlemi | Sonuç |
| --- | --- | --- |
| kira sözleşmesinde neler olmalı / kaç nüsha | Sigorta + emlak portalları + tek avukatlık bürosu; SaaS rakip yok | hedeflendi |
| belirli süreli iş sözleşmesi ne zaman yazılı olmalı | Tamamı avukatlık bürosu + bir dergipark makalesi; SaaS rakip YOK, düşük rekabet | hedeflendi |
| gizlilik sözleşmesi (NDA) nedir | İlk 10'da 3 doğrudan SaaS rakibi (birsozlesme, evrakai, sozlesmatik) — bu grupta tek istisna | hedeflendi |
| serbest çalışan hizmet sözleşmesi nasıl yapılır | Jotform (indirilebilir şablon) + muhasebe/hukuk blogları; karışık niyet | hedeflendi |
| araç satış sözleşmesi noterde mi yapılmalı | İkinci el platformları + sigorta şirketleri; tamamı "evet zorunlu" diyor | hedeflendi (yalnızca bilgilendirici) |

**Bilerek dışlandı: depozito.** Canlı `rental` şablonunun `deposit` maddesi
TBK m.342'ye aykırı (`docs/legal/state.json` → `liveDefects`) — bu soruyu
doğru cevaplayan bir rehber ürünün kendi şablonuyla çelişirdi. Şablon
düzeltilene kadar ertelendi, `keywords.md`ye "elendi (geçici)" olarak yazıldı.

**İnşa edilenler:**

- `src/components/guides/guides.ts` — bildirimsel içerik şeması,
  `src/components/legal/documents.ts`in aynı deseni (TAM mesaj yolları,
  cross-product riski yok). `GUIDE_SLUGS` tek kaynak.
- `src/app/[locale]/(site)/guides/{page.tsx,[slug]/page.tsx}` —
  `generateStaticParams`, sayfa başına `localeAlternates()`, `notFound()` ile
  bilinmeyen slug 404.
- `src/lib/seo/alternates.ts` — `IndexableRoute` artık `StaticRoute |
  GuideRoute` (şablon-değişmez tip, `GuideSlug`ten türer); `INDEXABLE_ROUTES`
  rehber yollarını `GUIDE_SLUGS`ten otomatik üretir.
- `src/app/sitemap.ts` — sabit rotalar için tam `Record`, rehberler için tek
  varsayılan öncelik/sıklık (yeni bir rehber eklemek bu dosyaya dokunmayı
  gerektirmez); `lastModified` İLK KEZ basılıyor, yalnızca rehberlerde,
  kendi `updatedAt`lerinden (dosyanın kendi yorumundaki "eklendiğinde geri
  gelir" notu karşılandı).
- `src/components/seo/structured-data.tsx` — `GuideStructuredData`:
  `Article` + sayfaya özgü `FAQPage`, ikisi de `guides.ts`teki aynı `faq`
  dizisinden (ekranla şema aynı kaynak). `BreadcrumbStructuredData` hiç
  değişmedi — `IndexableRoute` genişleyince otomatik çalıştı.
- `messages/{tr,en}.json` → `guides.*` — 5 sayfa × (title, metaTitle,
  metaDescription, teaser, answer, 3 bölüm, 3 S/C, 1 CTA) + paylaşılan
  `guides.disclaimer`/`guides.detail.*`/`guides.index.*`. Tüm `metaTitle`
  (+" · SözleşmeAI" son eki) ve `metaDescription` uzunlukları `check-seo.mjs`
  eşiklerine göre elle ölçüldü (script ile), hepsi 25–65 / 70–165 aralığında.
- `footer.links.guides` eklendi ("Kurumsal" sütunu, `/guides`); navbar'a
  DOKUNULMADI (design.md §6.1 dört öğede sabit).
- `/llms.txt`e "Rehber" bölümü + 5 sayfa bağlantısı eklendi; "Ne YAPMAZ"
  listesi zaten araç satışını kapsıyordu, değişmedi.
- `scripts/check-seo.mjs`teki elle aynalanan `INDEXABLE_ROUTES` güncellendi
  (`GUIDE_SLUGS` yorumla `guides.ts`e bağlandı).
- `tests/e2e/guides.spec.ts` (yeni, 2 test) + `global-setup.ts`ye iki rehber
  rotası ısıtma listesine eklendi.

**Atıflar — hepsi `docs/legal/statutes.md`de `repo-asserted`, yenisi
YAZILMADI:** TBK m.12 (şekil serbestisi), HMK m.200 (nüsha/ispat — o dosyada
bizzat bu rehber için not düşülmüştü), İş K. m.8/1, m.8/2, m.11/1 (yazılı
şekil şartı), 2918 sayılı Kanun m.20/d (araç satışı noter şartı). Hiçbiri
`verified` değil; `/lawyer` ajanının bağımsız denetimi hâlâ açık iş
(`state.json`).

**Kapılar — hepsi yerelde yeşil:**

- `npx tsc --noEmit` temiz (`.next/types` `npm run build` ile üretildikten
  sonra).
- `npm run lint` temiz.
- `npm run check:i18n` — 1239 anahtar tr/en tutarlı.
- `npm run check:templates` — etkilenmedi, 4 şablon değişmedi.
- `npm run build` — 77 sayfa, `/[locale]/guides` ve `/[locale]/guides/[slug]`
  derlendi.
- `npm run check:seo -- --url http://localhost:3200` (temiz `next build` +
  `next start`, `NEXT_PUBLIC_SITE_URL` o porta eşitlenerek) — **22 sayfa
  (11 rota × 2 dil), robots, sitemap, varlıklar yeşil.** Bir tuzak: ilk iki
  deneme hâlâ `localhost:3000` gösterdi çünkü ARKA PLANDA kalmış bir önceki
  `next start` süreci (`taskkill /IM node.exe` sonrası düzeldi) — `@next/env`
  ilk process.env anlık görüntüsünü modül düzeyinde önbelleğe alıyor, yeni
  bir `npm run build` bu süreç canlıyken env değişikliğini görmüyor.
- `npm run test:e2e` — **34/34** (32 mevcut + 2 yeni `guides.spec.ts`), cold
  `.next` sonrası.
- JSON-LD elle curl ile okundu: `Article` + sayfaya özel `FAQPage` +
  `BreadcrumbList` üçü de doğru alanlarla basılıyor, ekrandaki metinle birebir.

**Deploy edilmedi.** `docs/deploy-vercel.md`deki prosedür ayrı bir oturuma
bırakıldı; canlıda `robots.txt`/`llms.txt` hâlâ eski hâlini sunuyor
(doğrulandı, bu koşuda).

**GEO/watched query gözlemi (canlı):** `robots.txt` AI tarayıcı kuralları
(`GPTBot`, `ClaudeBot`, `PerplexityBot`, …) hâlâ doğru servis ediliyor.
`yapay zeka ile sözleşme hazırlama` SERP'inde yeni bir rakip görüldü:
**Korunum** (korunum.com) — `state.json.observedCompetitors`e eklendi.
LegalEngine'in "Yapay Zeka ile Dilekçe ve Sözleşme Hazırlama" başlıklı
içeriği hâlâ üstte; ürünün dilekçe yasağı gerekçesini bir daha doğruluyor.

## 2026-09-24 — altyapı canlıya çıktı, canonical host doğrulandı

23 Eylül'de kurulan her şey commit edilmemiş ve dağıtılmamış hâlde duruyordu;
canlı site hâlâ eski derlemeyi sunuyordu (`check:seo` üretimde 101 sorun
buluyordu — robots 404, hiçbir sayfada canonical yok). Üç commit ayrıldı
(ikonlar / SEO / gömülü ödeme) ve `vercel deploy --prod` ile yayına alındı.

**Asıl bulgu — `NEXT_PUBLIC_SITE_URL` OKUNAMIYOR.** Vercel'de bu projenin altı
üretim değişkeninin hepsi `type: sensitive`, ve bu tip bir kez yazılır, bir
daha hiçbir yerden okunamaz: `vercel env pull` değerin yerine düz metin
`[SENSITIVE]` yazıyor, `/v9/.../env?decrypt=true` ve API'nin işaret ettiği
tekil `/v1/.../env/:envId` uç noktası boş dönüyor, pano da göstermiyor.
Takım düzeyinde zorunlu görünüyor — `type: "encrypted"` ile yazma denemesi
oluşturmadan düştü. Yani "üretimdeki canonical doğru mu?" sorusunun okuyarak
cevabı yok; tek yol değeri üzerine yazmak ya da dağıtıp canlı HTML'den
ölçmek. Değer `https://sozlesmeai.com` olarak yeniden yazıldı ve dağıtımdan
sonra ölçüldü.

Ölçüm (canlı, https://sozlesmeai.com): **`check:seo` yeşil** — 10 sayfa,
robots, sitemap, varlıklar; sitemap'teki 10 adresin hepsi 200. Elle
doğrulananlar: `/tr` canonical'ı `https://sozlesmeai.com/tr`, `<title>`
yeni anahtar kelimeli sürüm, `/tr/s/<token>` üzerinde
`robots: noindex, nofollow`, `/robots.txt` 200 ve oturum arkası yolları
kapatıyor.

Açık kalanlar değişmedi: Search Console/Bing doğrulaması, GoDaddy park
sayfası indeks temizliği, rehber içerik bölümü, Supabase Auth allow-list.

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

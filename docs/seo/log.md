# SEO koşu günlüğü

En yeni en üstte.

## 2026-12-31 — Search Console okundu, rehber soruları başlık oldu, öneksiz adresler 308

Ölçüm (canlı): `check:seo` yeşil; sahibin kiti 12 sayfada 0 kırmızı, 6 sarı.
Bakılan 7 WebSearch sorgusunun hiçbirinde site yok (araç ABD merkezli, Google
Türkiye sırası değil).

**Search Console, son 3 ay:** 2 tıklama, 19 gösterim, ortalama konum 35,2.
Görünen tek sorgu "sözleşme hazırlama programı" (7 gösterim, 0 tıklama). Marka
ve konu ayrımı yapılamaz, veri çok az. Dizin raporu (16.11.2026): 13 sayfa
dizinde, 58 değil (33'ü 404, 12'si yönlendirme, 4'ü standart sayfası seçilmemiş
kopya, 3'ü robots, 5'i "keşfedildi", 1'i "tarandı"). Adres listeleri okunmadı.

**Bulgu, düzeltildi:** Google `/about`, `/guides`, `/privacy`,
`/acceptable-use` gibi `/tr` öneksiz adresleri gösteriyor. Bunlar `/tr/…`ye
**307** (geçici) gidiyor; kök 2026-10-11'de 308 yapılmıştı, alt sayfalar
kapsam dışı kalmıştı. Olası neden bu. Sahibin onayıyla `src/proxy.ts` artık
öneksiz genel adresleri 308 ile yönlendiriyor (test: `locale.spec.ts`).

Yapılanlar:

- Rehber soruları `<dt>` yerine `<h3>`; her rehbere, bilinmeyen bilgi için ürünün
  koddan doğrulanan davranışını anlatan bir soru (form boş zorunlu alanla belge
  oluşturmaz; görüşmede "Bilmiyorum" ile geçilir, taslak zorunlular tamamlanınca).
- Hizmet rehberinin H1'i "freelance" kelimesini taşıyor.
- Ana sayfa SSS: "Yapay zekâ ile sözleşme nasıl hazırlanır?"
- `GUIDE_MODIFIED_AT` 2026-12-31 (dört rehberin metni de değişti).
- Ajan tanımı, `state.json`, `keywords.md`: silinmiş sayfalar, `en.json` ve eski
  fiyat yeri temizlendi.

## 2026-10-16 — Hak/abonelik yayını ve iade sayfasının meta açıklaması

Hak/abonelik sürümü `main`'e gönderilip yayınlandı (`3e32384`); canlı E2E
70/70 geçti. İlk `check:seo`, `/tr/refunds` meta açıklamasını fazla uzun
buldu. Yalnızca `legal.refunds.metaDescription` kısaltıldı (127 karakter,
`0575b4f`); iade koşulları ve onay metinleri bu düzeltmede değiştirilmedi.

Son Production: `dpl_9dtYXvtxJPhFGzn66sgxxeCabx53`, `https://sozlesmeai.com`.
Vercel build/types, `check:i18n`, canlı `check:seo` (7 sayfa; sitemap'teki
12 adresin tamamı 200) ve son canlı smoke 14/14 geçti.

## 2026-10-12 — 2026-10-11'in üç kaydı canlıya çıktı, canlıda yeşil

`feat/footer-instagram` `main`'e birleştirildi (`3987870`) ve `vercel deploy --prod`
ile yayınlandı (`dpl_G99bW8oq5gQC1BgTs7tnGYrWU9w5`). Öncesinde dalda build, lint,
`check:i18n`, `check:templates` ve `test:e2e` (57/57) yeşildi. Aşağıdaki üç
"DEPLOY EDİLMEDİ" kaydı bu deploy'la yayına girdi. Canlıda: `check:seo` OK
(sitemap 12 adres, hepsi 200), `E2E_BASE_URL=https://sozlesmeai.com npm run
test:e2e` 57/57, `/` → `/tr` 308, rehber sayfasında `BreadcrumbList` ve
Organization logosu `apple-icon.png` yayında.

**www yönlendirmesi kapandı (sahip, Vercel paneli).** İlk denemede yön tersti:
apex 307 ile www'ye gidiyordu (canonical döngüsü + Lemon Squeezy webhook'u
yönlendirmeyi takip etmez); geri alındı. Ölçülen son durum: `sozlesmeai.com/tr`
200; `www.sozlesmeai.com/*` **308** ile aynı yolun www'siz adresine.
`sozlesmeai.vercel.app` bilerek Production'da kalıyor (canonical çözüyor).

**Search Console alan adı mülkü (`sozlesmeai.com`) doğrulandı** (GoDaddy otomatik
akışı, TXT `EJ38…`). Site haritası orada da görünüyor: Başarılı, 12 sayfa, canlı
`sitemap.xml`'deki 12 adresle aynı. URL öneki mülkü (`https://sozlesmeai.com/`)
ve onun TXT'si (`sN29…`) kalıyor.

**Bing Webmaster kuruldu** (sahip, "Import from Google Search Console" ile; doğrulama
ve site haritası GSC'den geldi, DNS'e dokunulmadı). `robots.txt` bingbot'u
engellemiyor, `Sitemap:` satırı var; bingbot UA ile `/tr` 200.

## 2026-10-11 — site yapısı ve iç bağlantı denetimi, DEPLOY EDİLMEDİ

Bağlantılar bileşen kodundan sayıldı, canlı HTML taramasıyla doğrulandı (12
dizine giren sayfa). Yetim sayfa yok; her sayfa ana sayfadan ≤ 2 tık.

Bulgular ve yapılanlar (sahip onayladı):

- **Footer'ın "Nasıl çalışır / Fiyatlandırma / SSS" bağlantıları 11 sayfada
  ölüydü**: düz `#pricing` her sayfada basılıyordu → `/tr/about#pricing`.
  Artık `Link href="/#…"`.
- **Rehber dizini yalnızca 5 sayfadan bağlantı alıyordu** (ana sayfa + 4
  rehber). Footer'a "Rehberler" eklendi → 11 (kendisi hariç hepsi). Tek tek
  rehberler 5'te kaldı (ana sayfa, dizin, 3 kardeş).
- Ana sayfa SSS'sindeki "hazırlık rehberlerinde" `/guides`a bağlandı
  (`t.rich`); `FAQPage` aynı cevabı `t.markup` ile düz metin okuyor.
- **Görünür kırıntı yolu**: rehber sayfasında son basamak eksikti, `/guides`ta
  hiç yoktu. `src/components/seo/breadcrumbs.tsx` görünür yolu ve
  `BreadcrumbList`i aynı props'tan basıyor; etiket `nav.breadcrumbLabel`.
  Hakkımızda/iletişim/yasal sayfalarda yalnızca şema (2 basamak) — bilinçli.
- **Büyük harfli yollar 200 dönüyordu** (`/tr/ABOUT`, canonical doğruydu).
  `src/proxy.ts` küçük harfe 308 veriyor; `/[locale]/s/` (token büyük/küçük
  harfe duyarlı) hariç.

Bilerek değiştirilmedi: İngilizce slug'lar (`/about`, `/terms`…) ve `/tr`
öneki — taşıma maliyeti etkisinden büyük; fiyat/SSS ana sayfa çapası olarak
kalıyor (ayrı fiyat sayfası fiyat rakamını çoğaltırdı).

Kapılar: `check:i18n`, `tsc`, `eslint`, `build`, `test:e2e` 57/57 yeşil;
`next start` üzerinde tarama + yönlendirmeler doğrulandı.

## 2026-10-11 — JSON-LD denetimi ve tamamlama, DEPLOY EDİLMEDİ

Kural değişmedi: ekranda olmayan değer şemaya yazılmaz.

Hatalar (düzeltildi):

- **`Organization.logo` beyaz wordmark'tı** (`public/brand/sozlesmeai-logo.png`,
  şeffaf zeminde beyaz). Google logoyu beyaz zeminde gösterir → yalnızca
  kırmızı "AI" kalırdı. Artık `/apple-icon.png` (180×180, koyu kare zemin).
  `docs/brand-assets.md`'ye not düşüldü.
- **Rehberlerde görünen tarih elle yazılmıştı** (`productGuides.dateLabel`,
  yayın ve güncelleme için aynı anahtar), şema ise `GUIDE_*_AT` sabitlerinden
  okuyordu. Ekran artık aynı sabitlerden `getFormatter().dateTime` ile basıyor;
  anahtar silindi.

Eklenenler: `Organization.contactPoint` (destek e-postası, `/contact`ta
görünüyor); Offer'a `url` (`#pricing`), `description` (kartın tagline'ı),
`priceSpecification.valueAddedTaxIncluded: true` (kartta "KDV dahil");
`/guides` → `CollectionPage` + `ItemList` (ekrandaki 4 rehber, aynı kaynak);
`/about` → `AboutPage`, `/contact` → `ContactPage` (`WebPageStructuredData`).

Bilerek eklenmedi: `VideoObject` (zorunlu `uploadDate` sayfada yok), `HowTo`
(Google kaldırdı), `aggregateRating`/`Review` (sitede yok — `SoftwareApplication`
bu yüzden zengin sonuç almaz), `SearchAction`, ücretsiz ikinci `Offer`,
`Person`/`founder`.

Kapılar: `check:i18n`, `tsc`, `eslint`, `build`, `test:e2e` 57/57 yeşil.
Yerel `check:seo`'daki 35 sorunun hepsi derlemeye gömülü
`NEXT_PUBLIC_SITE_URL=localhost:3000` kaynaklı host uyuşmazlığı; JSON-LD
ayrıştırma/@type hatası yok. Deploy sonrası Rich Results Test'te
`/tr`, `/tr/guides`, bir rehber ve `/tr/contact` denenecek.

## 2026-10-11 — canlı denetim (www/https/yönlendirme) + üç küçük düzeltme, DEPLOY EDİLMEDİ

Canlıda ölçüldü (`curl`/`openssl`): http→https 308 (apex+www), TLS geçerli
(Let's Encrypt, 2026-12-21'e kadar, apex ve www ayrı sertifika), HSTS var,
sitemap'teki 12 adres 200 ve canonical kendisi, eski rehber/blog/ticari
adresler 404, `/tr/login`/`/tr/signup` `noindex`.

Bulgular ve yapılanlar:

- **`/` → `/tr` 307 idi** (next-intl locale algılaması). `src/proxy.ts`te
  `/en` dalının yanına kalıcı (308) kök yönlendirmesi eklendi.
- **Ana sayfa `<title>`'ında "sözleşme" kelimesi yoktu** ("Kira, iş, NDA,
  hizmet şablonları — belge editörü"). Sahibin onayıyla `meta.title` →
  "Sözleşme hazırla: kira, iş, NDA, hizmet şablonları · SözleşmeAI" (63 krk).
- Hizmet rehberinin `metaTitle`ı "Freelance hizmet sözleşmesi hazırlama
  rehberi" oldu (sahibin hedef araması "freelance hizmet sözleşmesi"). H1 ve
  slug değişmedi.
- Rehber `Article` JSON-LD'sine `author` (Organization) eklendi.

Sahibe kalan (kodla yapılamaz):

- **`www.sozlesmeai.com` apex'e yönlenmiyor**, 200 dönüyor (canonical apex'i
  gösterdiği için kopya değil). Vercel → Domains → www → "Redirect to
  sozlesmeai.com" (308).
- GSC'ye DNS TXT ile **Alan adı mülkü**; Bing Webmaster (GSC'den içe aktar,
  `BING_SITE_VERIFICATION`); GSC'de "Sayfalar" raporu + `/tr` ve dört rehber
  için URL Denetimi. WebSearch `site:` sorgusunda site görünmedi — WebSearch
  Google değil, indeks durumu GSC'den okunmalı.

Ölçülemeyen / açık: PageSpeed API kotası doluydu (ana sayfa ≈960 KB JS
açılmış, 6 font preload — Lighthouse ile ölçülmeden değiştirilmedi);
`(site)` sayfaları `cache-control: private, no-store` ile her istekte
render ediliyor (`/tr` statik), kök nedeni araştırılmadı.

Kapılar: `check:i18n`, `tsc`, `eslint`, `build`, `test:e2e` 57/57 yeşil;
`next start` üzerinde `/` → 308 `/tr` ve iki yeni `<title>` doğrulandı.

## 2026-09-28 — rehber 2. parti (5 sayfa) + ticari niyet sayfası, yerelde yeşil, DEPLOY EDİLMEDİ

**Önce bayat durum düzeltildi.** `docs/seo/state.json` hâlâ "1. parti deploy
edilmedi" diyordu; oysa `git log` ve canlı `check:seo`/`curl` ölçümü 1. partinin
(commit `66c2287`, `b1a0f1b`) `https://sozlesmeai.com`de **canlı** olduğunu
doğruladı (22 sayfa, `/llms.txt` rehber bölümünü taşıyor, `/robots.txt` AI
tarayıcı kurallarını taşıyor). `state.json` bu koşuda yeniden yazıldı.

Kullanıcı onayı: plan `~/.claude/plans/seo-geo-ve-aeo-snazzy-whistle.md`
bölüm "1. seo-geo-aeo ajanı (A, B, C)" — ikinci rehber partisi VE tek yeni
ticari niyet rotası (`/yapay-zeka-ile-sozlesme-hazirlama`) bu onayla
karşılandı ("yeni rota = ürün kararı" kuralı).

**A. Beş yeni rehber sayfası** (`src/components/guides/guides.ts` →
`GUIDE_SLUGS` 5→10). WebSearch ile SERP niyeti ölçülerek seçildi
(gerekçe ve gözlem `docs/seo/keywords.md` B grubunda):

| Slug | Kelime | SERP gözlemi | Sonuç |
| --- | --- | --- | --- |
| `tasinmaz-satis-vaadi-ile-satis-arasindaki-fark` | taşınmaz satış vaadi ile satış farkı | İlk 10 tamamı hukuk bürosu blogu, SaaS rakip yok | hedeflendi |
| `is-sozlesmesinde-deneme-suresi-ne-kadar-olabilir` | iş sözleşmesinde deneme süresi | İlk 10 tamamı hukuk bürosu blogu, SaaS rakip yok | hedeflendi |
| `gizlilik-sozlesmesi-ihlali-cezai-sart-ne-olur` | NDA ihlali / cezai şart | Hukuk bürosu blogları + bir madde bankası sitesi, doğrudan SaaS rakip yok | hedeflendi |
| `serbest-calisan-sozlesmesinde-fikri-mulkiyet-nasil-devredilir` | serbest çalışan fikri mülkiyet devri | Çoğunlukla hukuk bürosu/yayın sitesi + bir şablon indirme sitesi | hedeflendi |
| `sozlesmede-eksik-bilgi-bos-alan-ne-olur` | sözleşmede eksik bilgi/boş alan | **Zayıf SERP sinyali** — sorgu doğal bir kalıba tam oturmuyor, sonuçlar kısmen alakasız; yine de ürünün FR-04 farkını anlatan tek konu olduğu için hedeflendi | hedeflendi (zayıf sinyal, not düşüldü) |

**Bilerek dışlandı (her iki partide de): depozito ve kira süresi/fesih.**
Canlı `rental` şablonunun `deposit` maddesi TBK m.342'ye, `term` maddesi TBK
m.347/1'e aykırı (`docs/legal/state.json` → `liveDefects`). Bu iki konuyu
doğru cevaplayan bir rehber ürünün kendi şablonuyla çelişirdi.

**Atıflar — yalnızca zaten `verified` satırlara dayanıyor: TBK m.12, HMK
m.200, FSEK m.52.** Üç rehberde dayanılan kural (taşınmaz satış vaadinin
resmî şekli — TBK m.237 civarı; deneme süresi azami sınırı — İş K. m.15;
cezai şartın genel hükümleri — TBK m.179 vd.) `docs/legal/statutes.md`de
henüz satır olarak yok ya da `repo-asserted`; bu üç rehberin metni madde
numarası VERMEDEN yazıldı, talimat gereği ("cite only if verified").
`freelanceIpTransfer` ve `missingFieldsInContract` FSEK m.52 / TBK m.12 /
HMK m.200 üzerinden tamamen `verified` atıflara dayanıyor. `/lawyer`
denetimi hâlâ ayrı bir iş (`docs/seo/state.json` açık madde).

**Her NDA şablonu metnine karşı bir gerçeklik kontrolü yapıldı:** şablon
kaynağı (`src/lib/contracts/templates/nda.ts`) okunmadan önce taslak metin
"hazır NDA şablonunda cezai şart maddesi var" diyordu — yanlış olurdu.
Kaynağa bakınca `remedies` maddesinin yalnızca durdurma + zarar giderimi
talebini düzenlediği, önceden belirlenmiş bir cezai şart TUTARI içermediği
görüldü; rehber metni buna göre düzeltildi. Aynı kontrol iş sözleşmesi
şablonunda (`employment.ts`) deneme süresi için yapıldı: şablonun `term`
maddesi yasal deneme süresini genel olarak anıyor ama bir süre alanı yok
(`interview/registry.ts`teki `probation_period` yalnızca "anlatarak" yolunda
var) — rehber metni bu ayrımı yansıtıyor.

**B. Ticari niyet sayfası** (`src/app/[locale]/(site)/yapay-zeka-ile-sozlesme-hazirlama/page.tsx`,
`src/components/commercial/{ai-drafting-view.tsx,ai-drafting-faq.ts}`).
Hedeflenen kelimeler ve gözlem `docs/seo/keywords.md` C grubunda:

- **`yapay zeka ile sözleşme hazırlama`** — 2026-09-23/27/28 üç kez ölçüldü,
  rakipler yerleşik (LegalEngine, Lextum, SonKarar, Attornaid, Korunum,
  EvrakAI). Sayfanın birincil H1/metaTitle'ı bu.
- **`online sözleşme hazırlama`** — 2026-09-28 ölçüldü, SERP **kirli**:
  sonuçların çoğu e-imza platformu (imzala.org, paperzero, isodeck) ve genel
  şablon sitesi; yalnızca ikisi doğrudan rakip. Korunum'un kendi kopyası
  "hatasız" iddiası taşıyor — bizim için örnek değil, tersine bir uyarı
  (design.md §1'in tam karşıtı). Sayfa bu kelimeyi yalnızca gövde metninde
  ikincil olarak taşıyor, H1/metaTitle değil.

İçerik: "Nasıl çalışır" (6 madde — eksik bilgiyi sırayla sorar, uydurmaz, aynı
şeyi iki kez sormaz, önizleme=PDF, şekil şartı uyarısı, hesapsız demo), hazır
şablon listesi `getActiveTemplates()` ile (elle yazılmadı — CLAUDE.md "Ready
templates" kuralı), kendi SSS bloğu (`FAQPage`, 5 soru), ilgili rehberlere
bağlantı, TEK birincil eylem (navbar'ın kırmızı `/signup`u; sayfanın kendi
kapanışı `secondary` — `about-view.tsx`/`guide-view.tsx` ile aynı desen).

**Resmî şekle tabi türler için dil bilinçli seçildi.** `docs/legal/state.json`
açık maddesi kodun bugün `/draft`te form-bound bir reddi GARANTİ ETMEDİĞİNİ
kaydediyor; bu yüzden sayfa "ürün bu türleri üretmez" DEMİYOR, "hazır şablonu
yok, sözleşme ekranı gereken şekli hatırlatan bir uyarı gösterir" diyor
(`aiDrafting.templates.formNote`, `faq.items.formBound`). Fiyat rakamı yok
(`/#pricing`e link), rakip adı yok, garanti dili yok.

**C. GEO + iç linkleme.**

- Her rehbere `related: GuideSlug[]` alanı eklendi (`guides.ts`); `guide-view.tsx`
  FAQ'ün altına 2-3 "ilgili rehber" bağlantısı basıyor, başlığı elle
  kopyalamadan `getGuideBySlug` ile okuyarak (bir rehberin başlığı değişirse
  bağlantı metni kendiliğinden güncellenir).
- `guides-index-view.tsx`e ticari sayfaya giden bir çağrı kutusu eklendi
  (`guides.index.commercialNote`/`commercialCta`); `ai-drafting-view.tsx`
  dört rehbere geri bağlanıyor + `/guides`e dönüş linki. Landing'e bölüm
  EKLENMEDİ (design.md §6 numaralandırmasını kaydırırdı); footer'a da yeni
  bir madde eklenmedi — plan C'nin kararı, yalnızca mevcut footer "Rehber"
  linki kaldı.
- `/llms.txt`e beş yeni rehber bağlantısı + ticari sayfa bağlantısı eklendi
  ("Sayfalar" ve "Rehber" bölümleri). "Ne YAPMAZ" listesine DOKUNULMADI.
- `scripts/check-seo.mjs`teki elle aynalanan `GUIDE_SLUGS`/`INDEXABLE_ROUTES`
  güncellendi; `tests/e2e/global-setup.ts` ısıtma listesine yeni rehber +
  ticari sayfa (tr/en) eklendi; `tests/e2e/guides.spec.ts`e 2. parti rehber
  testi ve ticari sayfa duman testi eklendi (ayrı dosya değil, plan C'nin
  kararı).

**GEO gözlemi — 6 örnek soru, WebSearch (Perplexity/AI Overview tarzı):**

| Soru | Kaynak gösterilen siteler | sozlesmeai.com göründü mü |
| --- | --- | --- |
| yapay zeka ile sözleşme hazırlama | Lextum, LegalEngine, Sonkarar, Attornaid, Korunum, ("1600+ tür" iddiası Lextum'a ait) | Hayır |
| yapay zeka ile sözleşme nasıl hazırlanır | Aynı beşli + EvrakAI, Yandex özet makalesi | Hayır |
| kira sözleşmesinde nelerin bulunması gerekir, kaç nüsha | turkiyesigorta, sahibinden, hepsiemlak (x2), mghukuk, fibasigorta, kultavukatlik, ibf, ozdipi | Hayır — **1. partinin kira rehberi bu sorguda henüz kaynak gösterilmiyor** (beklenen: sayfa 1 gün önce yayına girdi, indeksleme/otorite zamanı gerekir) |
| NDA sözleşmesi ihlal edilirse ne olur | goney, hukukvebilisim (x2), 42kraft, tedarikzinciriportali, a1appp, hukukizeka, lawinsider | Hayır |
| taşınmaz satış vaadi sözleşmesi ile satış sözleşmesi farkı | mihci, barandogan, kulacoglu, mapfre, ongoren, capa, ekinhukuk, senellaw, bahariye | Hayır (rehber henüz deploy edilmedi) |
| online sözleşme hazırlama | lebibyalkin, imzala.org (x2), jotform, sign.plus, paperzero, **korunum**, **sözleşmatik**, isodeck | Hayır |

**Sonuç: sozlesmeai.com hiçbir örnekte kaynak olarak gösterilmedi** — beklenen,
1. partinin canlıya çıkışından yalnızca bir gün geçti ve round-2 içeriği henüz
deploy bile edilmedi. Bu tablo bir başarısızlık değil, bir başlangıç noktası
ölçümü; bir sonraki koşuda (deploy + birkaç gün indeksleme sonrası) tekrar
ölçülmeli.

`robots.txt` AI tarayıcı kuralları (`GPTBot`, `OAI-SearchBot`, `ChatGPT-User`,
`ClaudeBot`, `Claude-User`, `Claude-SearchBot`, `PerplexityBot`,
`Perplexity-User`, ayrıca `Google-Extended`/`Applebot-Extended`/
`meta-externalagent`/`CCBot`) canlıda doğru servis ediliyor — `curl -A GPTBot`
ile doğrulandı, hepsi ayrı bir `User-agent` bloğunda `Allow: /` +
oturum-arkası yolların `Disallow`u.

**Kapılar — hepsi yerelde yeşil:**

- `rm tsconfig.tsbuildinfo && npx tsc --noEmit` — temiz.
- `npm run lint` — temiz.
- `npm run check:i18n` — 1375 anahtar tr/en tutarlı (1239 → 1375, +136 yeni
  anahtar: 5 rehber × ~24 + `aiDrafting` namespace'i + birkaç çapraz-link
  anahtarı).
- `npm run check:templates` — etkilenmedi, 4 şablon değişmedi.
- `npm run build` — 89 sayfa, `/[locale]/yapay-zeka-ile-sozlesme-hazirlama`
  dâhil derlendi.
- `npm run check:seo -- --url http://localhost:3211` (temiz `next build` +
  `next start`, `NEXT_PUBLIC_SITE_URL` o porta eşitlenerek, önce
  `tasklist`/`taskkill` ile eski `node.exe` süreçleri temizlenerek) — **34
  sayfa (17 rota × 2 dil) yeşil**, sitemap 34/34 200. Yeni sayfaların
  `<title>`/meta description uzunlukları elle hesaplanmıştı (apostrof
  yerine `’` tipografik işareti kullanılarak — `b1a0f1b`de kullanılan aynı
  teknik), otomatik denetim de doğruladı, ek düzeltme gerekmedi.
- JSON-LD elle curl ile okundu: ticari sayfada `Organization`+`WebSite` +
  `BreadcrumbList` + kendi `FAQPage`i (5 soru, ekrandakiyle birebir); yeni
  rehberde `Article`+`FAQPage`+`BreadcrumbList` + üç "ilgili rehber" linki.
- `npm run test:e2e` — **36/36** (34 mevcut + 2 yeni: 2. parti rehber testi,
  ticari sayfa duman testi), cold `.next` sonrası. Bir tuzak tekrar
  yaşanmadı ama not: yeni ticari sayfanın kapanış CTA'sı "Hesap oluştur"
  metnini navbar'ın `/signup` düğmesiyle PAYLAŞIYOR (`about.cta.action` ile
  aynı desen) — testte `smoke.spec.ts`teki gibi `.first()` kullanıldı,
  aksi hâlde strict-mode ihlali verirdi.

**Deploy edilmedi.** `docs/deploy-vercel.md`deki prosedür ana oturuma
bırakıldı; bu ajan commit/deploy yapmaz.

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

---
name: blog-post
description: SözleşmeAI blogu için bir yazı yaz — docs/blog/topics.md'den sıradaki konuyu seç, TR+EN JSON'u src/content/blog/ altına yaz, yalnızca verified kanun maddelerine atıf yap, contract-lawyer ile hukuki okumadan geçir, kapıları koş ve bir PR aç. Hafta içi bulut rutini bunu çalıştırır; elle de çağrılabilir. Asla main'e push etmez, asla merge ya da deploy etmez.
---

# Blog yazısı — tek koşu

Bu skill hafta içi her sabah bir bulut rutini tarafından çalıştırılır. Çıktısı
**bir PR**'dır; yayına almak (merge + `vercel deploy --prod`) insanın işidir.
Metin hukuki iddia taşır: aşağıdaki sınırlar pazarlık konusu değildir.

## 0. Hazırlık

1. `CLAUDE.md`'nin "SEO / GEO / AEO" bölümünü (kurallar) ve `docs/seo/README.md`'deki aynı başlıklı bölümü (gerekçeler), `docs/blog/topics.md`'yi ve
   `docs/legal/statutes.md`'yi oku.
2. Bugünün tarihini al (`TZ=Europe/Istanbul date +%F`). Bugün hafta sonuysa dur.
3. `git fetch origin` — `origin/main`'de ya da açık bir PR'da (`gh pr list --search "blog/"`)
   aynı slug zaten varsa o konuyu atla.

## 1. Konu seç

`docs/blog/topics.md` → **Sıradaki** listesinin en üstünden başla; **Yasak
konular** listesine değen ya da doğrulanmamış bir hükmün tam metnine dayanan
konuyu atla (gerekçeyi PR gövdesine yaz). Liste boşsa `docs/seo/keywords.md` B
grubundan ve canlı SERP'ten yeni bir soru-biçimli konu üret; mevcut rehberlerin
(`src/components/guides/guides.ts`) sorusunu tekrarlama.

`WebSearch` ile sorguyu arat: ilk sonuçlar kim (hukuk bürosu blogu, şablon
indirme sitesi, SaaS)? Niyet "ücretsiz Word dosyası indir" ise konuyu zayıf
say. Gözlemi PR gövdesine iki satırla yaz. **Hacim rakamı uydurma.**

## 2. Yaz

Dosya: `src/content/blog/<slug>.json` — şekil için mevcut bir yazıyı örnek al
(`sozlu-sozlesme-gecerli-mi.json`). Şema `src/lib/blog/posts.ts`'te (zod).

- **slug** Türkçe, ASCII, tireli; dosya adıyla aynı. `publishedAt` = `updatedAt` = bugün.
- **TR ve EN birlikte**, aynı iddiaları taşır; bölüm ve SSS `id`'leri iki dilde aynı.
- **title** = sorunun kendisi (`<h1>`). **metaTitle** ≤52 karakter (layout
  " · SözleşmeAI" ekliyor). **metaDescription** 90–165 karakter.
- **answer**: 40–60 kelime, sorunun doğrudan cevabı — AI Overview'in alıntılayacağı blok.
- **sections**: 3–6 bölüm; gerekiyorsa `bullets`. Gövde toplam 600–1600 kelime.
  Son bölümde ürüne **olgusal** bir bağ kurulabilir, satış dili değil.
- **faq**: 3–5 soru; `FAQPage` şemasının kaynağı, ekranda da basılır.
- **cta**: `"/#demo"` (yalnızca kira ve hizmet — demo senaryoları bunlar) ya da `"/#templates"`.
- **relatedGuides**: 1–3 gerçek rehber slug'ı; **relatedPosts**: varsa ilgili eski yazılar.
- Düz metin: HTML, markdown, `{{token}}` yok.

### Hukuki sınırlar

- Madde numarası **yalnızca** `docs/legal/statutes.md`'de `verified` satırlar için
  (`TBK m.12` TR'de, `TBK art. 12` EN'de; kanun kısaltması numaranın hemen önünde).
  Kullandığın her satırı `citations`'a satır kimliğiyle yaz (`"TBK 12"`, `"İş K. 8/2"`).
  Doğrulanmamış bir kuralı anlatman gerekiyorsa **numara vermeden** anlat.
- HMK m.200'ün eşik **tutarını asla yazma**. Hiçbir fiyat/ücret rakamı yok.
- Garanti dili yok ("hatasız", "garantili", "avukat onaylı", "guaranteed"...).
  Dilekçe, e-imza, yetkili mahkeme yok. Resmî şekle bağlı türler için ürün vaadi yok.
- Emredici hükmün olduğu yerde koşullu yaz: yanlış bir kesinlik, hiç yazmamaktan kötüdür.

## 3. Kaydet

- `src/lib/blog/posts.ts`: yeni JSON için bir import satırı ekle ve `RAW_POSTS`'a koy.
- `docs/blog/topics.md`: konuyu **Sıradaki**'nden çıkar, **Yayımlananlar**'a ekle.
- Başka hiçbir dosyaya dokunma: sitemap, hreflang, `/llms.txt`, RSS ve `check:seo`
  yazı listesini kendiliğinden okur.

## 4. Hukuki okuma

`contract-lawyer` alt ajanını çağır: "Şu blog yazısını (`src/content/blog/<slug>.json`,
TR ve EN) oku. Her hukuki iddia statutes.md ile uyumlu mu, verified olmayan bir
kurala numara verilmiş mi, emredici bir hükme aykırı ya da yanıltıcı bir cümle var
mı? Dosyayı düzenleme; bulguları madde madde listele." Bulguları düzelt. Düzeltilemeyen
bir bulgu varsa PR'ı **taslak** aç ve gövdeye yaz.

## 5. Kapılar — hepsi yeşil olmalı

```bash
npm ci
npm run check:blog
npm run check:i18n
rm -f tsconfig.tsbuildinfo && npx tsc --noEmit
npm run lint
npm run build
```

`check:blog` kırmızıysa **metni düzelt**, betiği değil. Bir kapı düzeltilemiyorsa
PR'ı taslak aç, hatanın çıktısını gövdeye koy.

## 6. PR

```bash
git switch -c blog/<YYYY-MM-DD>-<slug>
git add src/content/blog/<slug>.json src/lib/blog/posts.ts docs/blog/topics.md
git commit -m "content(blog): <TR başlık>"
git push -u origin HEAD
gh pr create --base main --title "Blog: <TR başlık>" --body "<gövde>"
```

PR gövdesi: konu ve neden seçildiği (SERP gözlemi), `citations` listesi,
contract-lawyer özeti, kapı sonuçları, atlanan konular ve gerekçeleri, ve son
satırda **"Birleştirdikten sonra `vercel deploy --prod` gerekir — Vercel'de Git
entegrasyonu yok."**

## Asla

- `main`'e push, merge, `vercel` komutu, veritabanı işlemi.
- `messages/*.json`, şablonlar, `/terms`, `/privacy`, `/about`, `/llms.txt`'nin
  "Ne YAPMAZ" listesi; `scripts/check-blog.mjs`'i gevşetmek.
- Aynı gün ikinci bir yazı.

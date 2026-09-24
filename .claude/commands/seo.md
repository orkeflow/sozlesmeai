---
description: SEO/GEO/AEO günlük koşusu — denetle, düzelt, niş anahtar kelime ara
argument-hint: "[audit | fix | keywords | geo]  (boş bırakılırsa tam koşu)"
---

`seo-geo-aeo` ajanını çalıştır. Argüman: `$ARGUMENTS`

Argüman boşsa **tam koşu** yap (ajan tanımındaki 1–6 adımlarının hepsi).
Aksi hâlde yalnızca istenen kısmı:

| Argüman | Yapılacak |
| --- | --- |
| `audit` | Yalnızca `npm run check:seo`. Düzeltme yok, rapor var. |
| `fix` | Denetimi çalıştır ve **yalnızca kırmızıları** düzelt. Kelime araştırması yok. |
| `keywords` | Yalnızca 3–5. adımlar: SERP gözlemi + yeni aday + `docs/seo/keywords.md`. |
| `geo` | Yalnızca 4. adım: AI tarayıcı erişimi, `/llms.txt`, üretken motor alıntısı. |

Her durumda ajan tanımındaki **Sınırlar** bölümü geçerli. Özellikle: hukuki
garanti iddiası yok, dilekçe/e-imza hedeflenmez, fiyat rakamı yazılmaz,
`messages/*.json`'a dokunulduysa `check:i18n` + `tsc` çalıştırılır.

Koşu bitince `docs/seo/log.md`'ye bir giriş eklemeyi unutma.

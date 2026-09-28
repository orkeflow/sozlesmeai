# Blog — konu defteri

`.claude/skills/blog-post` her koşuda bu dosyayı okur: **Sıradaki** listesinin en
üstündeki uygun konuyu alır, yazıyı yazar, konuyu **Yayımlananlar** tablosuna
taşır. Rutin hafta içi her gün (Pzt–Cum, 07:00 İstanbul) çalışır ve her yazı
bir PR olarak gelir; birleştirmek ve `vercel deploy --prod` insan işidir.

## Yasak konular — yazılmaz, hedeflenmez

Bu liste ürünün kurallarından türetilmiştir (CLAUDE.md). Bir konu bu listeye
değiyorsa **atla**, başka konu seç; PR'da neden atlandığını yaz.

- **Kira depozitosu (güvence bedeli) ve kira süresi / fesih / tahliye.** Canlı
  `rental` şablonunun `deposit` ve `term` maddeleri TBK m.342 ve m.347/1 ile
  çelişiyor (CLAUDE.md "Open items"); doğru bir yazı ürünün kendi şablonuyla
  çelişir. Şablon düzeltilince bu madde kalkar.
- **Dilekçe** (her türü) — iptal edilmiş yetenek.
- **E-imza / online imza / dijital imza** — iptal edilmiş yetenek.
- **Resmî şekle bağlı türlerde ürün vaadi** (taşınmaz satışı, araç satışı,
  kefalet, limited pay devri): yalnızca bilgilendirici yazı; "SözleşmeAI ile
  hazırla" denmez, doğru makama yönlendirilir.
- **Fiyat, ücret, kredi rakamı** — fiyat yalnızca `/#pricing`'de yazar.
- **Yetkili mahkeme / yetki sözleşmesi önerisi** — şablonlarda bilerek yok.
- Rakip ürün adı, hukuki garanti dili ("hatasız", "garantili", "avukat onaylı").

## Atıf kuralı

Madde numarası yalnızca `docs/legal/statutes.md`'de **`verified`** olan
satırlara verilir; diğer her hukuki kural **numarasız** anlatılır ya da hiç
anlatılmaz. `npm run check:blog` bunu zorunlu kılar. Bir konu doğrulanmamış
bir hükmün *tam metnine* dayanıyorsa (ör. bir süre, bir oran, bir tavan) ve
numarasız anlatım yanıltıcı olacaksa: konuyu atla ve PR gövdesinde "önce
/lawyer ile doğrulanmalı: <madde>" diye not düş.

## Sıradaki (öncelik sırasıyla)

Her satır: önerilen slug · soru · dayanabileceği verified satırlar · not.

1. `is-sozlesmesi-yazili-yapilmazsa-ne-olur` · İş sözleşmesi yazılı yapılmazsa ne olur? · İş K. 8/1, 8/3 · 8/3'teki iki aylık yazılı belge yükümlülüğü.
2. `eser-sozlesmesi-ile-vekalet-sozlesmesi-farki` · Eser sözleşmesi ile vekâlet sözleşmesi arasındaki fark nedir? · TBK 470, 502 · Serbest çalışanlar için sonuç/emek ayrımı.
3. `hizmet-sozlesmesi-ile-is-sozlesmesi-farki` · "Hizmet sözleşmesi" iş sözleşmesi midir? · TBK 393, 470, 502 · Bağımlılık ölçütü.
4. `sozlesmede-taraf-bilgileri-nasil-yazilir` · Sözleşmede taraf bilgileri nasıl yazılır? · — (numarasız) · Gerçek kişi / şirket ayrımı, eksik bilgi.
5. `sozlesme-kac-nusha-olmali` · Sözleşme kaç nüsha yapılmalı, kimde kalmalı? · HMK 200 · Nüsha sayısı kuralı olmadığını açıkça söyle.
6. `yazilim-gelistirme-sozlesmesinde-fikri-haklar` · Yazılım geliştirme sözleşmesinde kaynak kodun hakları kime ait? · FSEK 52 · Hakların tek tek sayılması.
7. `gizlilik-sozlesmesi-ne-kadar-sure-gecerli` · Gizlilik sözleşmesi ne kadar süre geçerli olur? · TBK 12 · Süre maddesinin tarafların kararı olduğu; numarasız.
8. `ikinci-el-arac-alirken-sozlesme` · İkinci el araç alırken yazılı sözleşme yeter mi? · 2918 SK 20/d · Yalnızca bilgilendirici; ürün vaadi yok.
9. `sozlesmede-teslim-tarihi-nasil-yazilir` · Sözleşmede teslim tarihi ve gecikme nasıl düzenlenir? · — (numarasız) · Temerrüt hükümleri doğrulanmamış; numarasız.
10. `freelance-calisirken-odeme-kosullari` · Serbest çalışırken ödeme koşulları sözleşmeye nasıl yazılır? · TBK 470 · Taksit, avans, teslim-onay.
11. `belirli-sureli-ve-belirsiz-sureli-is-sozlesmesi-farki` · Belirli süreli ile belirsiz süreli iş sözleşmesinin farkı nedir? · İş K. 11/1, 8/2
12. `sozlesmede-degisiklik-nasil-yapilir` · İmzalanmış bir sözleşmede değişiklik nasıl yapılır? · TBK 12 · Ek protokol; şekle bağlı türlerde aynı şekil.
13. `whatsapp-yazismasi-sozlesme-sayilir-mi` · WhatsApp yazışması sözleşme sayılır mı? · TBK 12, HMK 200 · İspat tarafı dikkatle; doğrulanmamış delil hükümlerine numara verme.
14. `kefil-olmadan-once-bilinmesi-gerekenler` · Kefil olmadan önce neler bilinmeli? · — (TBK 583/584 henüz repo-asserted) · Önce /lawyer; doğrulanmadan numarasız ve yalnızca genel.
15. `sozlesme-imzalamadan-once-kontrol-listesi` · Sözleşme imzalamadan önce neleri kontrol etmelisiniz? · TBK 12, HMK 200
16. `danismanlik-sozlesmesi-nasil-yapilir` · Danışmanlık sözleşmesi nasıl yapılır? · TBK 502
17. `tasarim-isi-icin-sozlesme` · Logo / tasarım işi için sözleşmede nelere dikkat edilmeli? · TBK 470, FSEK 52
18. `is-sozlesmesinde-gizlilik-maddesi` · İş sözleşmesine gizlilik maddesi eklenebilir mi? · İş K. 8/1 · Rekabet yasağı hükümleri doğrulanmamış; numarasız.
19. `sozlesmede-bos-birakilan-tutar` · Sözleşmede tutar boş bırakılırsa ne olur? · TBK 12 · Rehberle çakışmamak için pratik örneklere odaklan.
20. `ingilizce-sozlesme-turkiyede-gecerli-mi` · İngilizce yazılmış bir sözleşme Türkiye'de geçerli mi? · TBK 12 · Dil şartı hükümleri doğrulanmamış; dikkatli ve numarasız.

Liste bitmeden yenilerini ekle: `docs/seo/keywords.md` B grubu ve canlı SERP
gözlemi (WebSearch) kaynaktır; hacim rakamı uydurulmaz.

## Yayımlananlar

| Tarih | Slug | Dayandığı verified satırlar | PR |
| --- | --- | --- | --- |
| 2026-09-28 | `sozlu-sozlesme-gecerli-mi` | TBK 12, HMK 200, İş K. 8/1, İş K. 8/2, 2918 SK 20/d, FSEK 52 | ilk yazı, blog altyapısıyla birlikte |

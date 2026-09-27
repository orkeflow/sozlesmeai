# Anahtar kelime defteri

`seo-geo-aeo` ajanının biriktirme listesi. **Elle de düzenlenebilir.**

**Hacim rakamı YOK, bilerek.** Bu projede anahtar kelime aracı aboneliği yok;
uydurulmuş bir "aylık 12.000 arama" sayısı, olmayan bir ölçümün yerine geçer ve
karar bozar. Bunun yerine **gözlemlenen SERP** yazılıyor: kim çıkıyor, ne tür
sayfa çıkıyor, niyet ne. Bir araç alınırsa sütun eklenir.

**Durum:** `aday` · `izleniyor` · `hedefleniyor` · `elendi`

---

## A. Baş terimler — hacim yüksek, dönüşüm zor

⚠️ **Bu grubun tamamı bir strateji bulgusudur, bir hedef listesi değil.**
2026-09-23'te ölçüldü: `kira sözleşmesi örneği word indir` SERP'inin ilk on
sonucunun tamamı **ücretsiz .docx/.pdf indirten hukuk bürosu blogları**
(kadimhukuk, ayboga.av.tr, buken.av.tr, baf.av.tr, reformavukatlik…). Arayanın
niyeti "bir dosya indir", "bir hizmete abone ol" değil. $4.99'luk bir ürün bu
niyetle doğrudan yarışamaz.

| Kelime | Niyet | Gözlem | Durum |
| --- | --- | --- | --- |
| kira sözleşmesi örneği | ücretsiz dosya | İlk 10 sonuç hukuk bürosu blogu, hepsi Word indiriyor | elendi (doğrudan) |
| kira sözleşmesi örneği word indir | ücretsiz dosya | Aynı | elendi |
| iş sözleşmesi örneği | ücretsiz dosya | Benzer desen bekleniyor, ölçülmedi | aday |
| gizlilik sözleşmesi örneği | ücretsiz dosya | Ölçülmedi | aday |
| hizmet sözleşmesi örneği | ücretsiz dosya | Ölçülmedi | aday |

**Çıkarım:** bu terimler ancak *kıyas* içeriğiyle kazanılabilir — "örnek
indirmekle doldurulmuş sözleşme arasındaki fark" gibi. Doğrudan "biz de örnek
veriyoruz" demek, ücretsizle ücretli karşılaştırmasına girmek olur.

---

## B. Soru biçimli uzun kuyruk — AEO'nun asıl sahası

Üretken motorların ve AI Overview'in cevap aradığı biçim. Ürünün burada
söyleyecek gerçek bir şeyi var: eksik bilgiyi sorması, uydurmaması, şekil
şartlarını bilmesi.

**2026-09-27 — ilk beş rehber sayfası yayında** (`/guides`,
`src/components/guides/guides.ts`). Aşağıdaki tablo WebSearch ile SERP niyeti
ölçülerek güncellendi; hiçbiri "hedef sayfa" sütununda `/guides/...` yoksa
hâlâ `aday`.

| Kelime | Niyet | SERP gözlemi (2026-09-27) | Hedef sayfa | Durum |
| --- | --- | --- | --- | --- |
| kira sözleşmesinde neler olmalı / kaç nüsha olmalı | bilgi | İlk 10: sigorta şirketi blogları (turkiyesigorta, fibasigorta), emlak portalları (hepsiemlak, ekonomist), bir avukatlık bürosu (kultavukatlik). Hiçbiri SaaS/ürün değil — saf bilgi niyeti, ücretsiz dosya indirme değil. Cevap ortak: iki nüsha, biri her tarafa. | `/tr/guides/kira-sozlesmesinde-neler-olmali` | hedefleniyor |
| belirli süreli iş sözleşmesi ne zaman yazılı olmalı | bilgi | İlk 10 tamamı avukatlık bürosu blogu (mihci, ozdipi, esyhukuk, cukurpartners) + bir dergipark akademik makalesi. Rakip SaaS YOK bu sorguda — niş, düşük rekabetli, ürünün "şekil şartını bilme" farkının tam oturduğu yer. | `/tr/guides/belirli-sureli-is-sozlesmesi-ne-zaman-yazili-olmali` | hedefleniyor |
| gizlilik sözleşmesi (NDA) nedir, neler içerir | bilgi | İlk 10'da ÜÇ doğrudan rakip SaaS/şablon sitesi çıktı: birsozlesme.com, evrakai.com, sozlesmatik.com — bu tek sorguda "aday" listesindeki diğer dördünden farklı olarak SaaS rekabeti gerçek. Kalan sonuçlar avukatlık bürosu ve Vikipedi. | `/tr/guides/gizlilik-sozlesmesi-nda-nedir` | hedefleniyor |
| serbest çalışan hizmet sözleşmesi nasıl yapılır | bilgi + çözüm | Jotform (şablon indirme), muhasebe/hukuk blogları (figopara, mukellef, gurses.av.tr), bir İngilizce hukuk terimi sitesi. Ticari niyet karışık: hem "örnek indir" hem "nasıl yazılır" isteyen sorgu — rehberin sonunda demo CTA'sı bu yüzden uygun. | `/tr/guides/serbest-calisan-hizmet-sozlesmesi-nasil-yapilir` | hedefleniyor |
| araç satış sözleşmesi noterde mi yapılmalı | bilgi | İlk 10: ikinci el araç platformları (otokoç, birarabam), sigorta şirketleri (allianz, sigortam.net), bir noterlik rehberi sitesi. Tamamı "evet, noterde zorunlu" diyor — ürünün **üretmediği** bir türde dürüst, alıntılanabilir bir cevap; rehberin CTA'sı bu yüzden `/#templates`e (ürünün gerçekten yaptığı türlere) yönleniyor. | `/tr/guides/arac-satis-sozlesmesi-noterde-mi-yapilmali` | hedefleniyor |
| taşınmaz satış vaadi ile satış arasındaki fark | bilgi | Ölçülmedi bu koşuda. Aynı gerekçe geçerli (TBK m. 237, tapuda resmî senet) — ikinci parti adayı. | — | aday |
| depozito kaç kira bedeli olabilir | bilgi | **Bilerek dışlandı** (bu koşu). Canlı `rental` şablonunun `deposit` maddesi TBK m.342'ye aykırı (`docs/legal/state.json` → `liveDefects`, CLAUDE.md "Open items") — bu soruyu doğru cevaplayan bir rehber, ürünün kendi şablonuyla çelişirdi. Şablon `clause`-modda düzeltilene kadar hedeflenmez. | — | elendi (geçici) |

**İkinci parti adayları** (bu koşuda seçilmedi, sıradaki parti için not
düşüldü): taşınmaz satış vaadi/satış farkı (yukarıda), iş sözleşmesi
feshinde ihbar süresi (yalnızca genel bilgi — rental'daki TBK 347/1
defektiyle karışmasın diye ayrı, kira dışı bir tür), NDA süresi ne kadar
olmalı (bu koşuda `ndaBasics` rehberinin S/C bloğuna zaten bir soru olarak
girdi, ayrı sayfa gerekmiyor).

---

## C. Ürün ve rakip terimleri — asıl dönüşüm buradan

2026-09-23'te `yapay zeka ile sözleşme hazırlama` SERP'inde görülen Türkçe
rakipler: **LegalEngine**, **Lextum**, **SonKarar**, **Attornaid**, ayrıca
genel amaçlı **Jotform AI**. Lextum "1600+ sözleşme türü" iddia ediyor.

| Kelime | Niyet | Not | Durum |
| --- | --- | --- | --- |
| yapay zeka ile sözleşme hazırlama | hizmet | Ana ticari terim; rakipler yerleşik | izleniyor |
| online sözleşme hazırlama | hizmet | Ölçülmedi | aday |
| sözleşme hazırlama programı | hizmet | Ölçülmedi | aday |
| türkçe sözleşme yazma yapay zeka | hizmet | Dar, niyeti net | aday |
| lextum alternatifi / legalengine alternatifi | kıyas | Rakip adı geçen sorgular; dürüst kıyas mümkün | aday |

**Ürünün gerçek farkı — kopyada kullanılacak olan bu:** eksik bilgiyi *sorması*
ve uydurmaması, aynı şeyi iki kez sormaması, önizleme ile PDF'in tek modelden
beslenmesi, şekil şartı uyarısı, hesap açmadan denenebilen demo. Rakiplerin
"1600 şablon" iddiasıyla sayı yarışına girmek yanlış eksen.

---

## D. YASAK — hedeflenemez

Ürünün yapmadığı şeyler. SERP'te sık geçmeleri bunu değiştirmez.

| Kelime | Neden yasak |
| --- | --- |
| dilekçe hazırlama, dava dilekçesi, yapay zeka dilekçe | Dilekçeler **iptal edildi** (ertelenmedi). "Yapay Zeka ile Dilekçe ve Sözleşme Hazırlama" başlıklı rakip içerikleri var; yine de hedeflenemez. |
| e-imza, online imzalama, dijital imza | Elektronik imza kapsam dışı ve planlanmıyor. |
| avukat onaylı sözleşme, hukuki geçerli sözleşme garantisi | Hukuki garanti iddiası; design.md §1 / PRD FR-07. |
| tapu satış sözleşmesi hazırla, noter araç satış sözleşmesi hazırla | Bu türler **üretilmiyor**. Yalnızca bilgilendirici biçim hedeflenebilir. |

---

## İzlenen sorgular (her koşuda bakılır)

- `sozlesmeai`
- `sözleşmeai`
- `yapay zeka ile sözleşme hazırlama`
- `site:sozlesmeai.com`

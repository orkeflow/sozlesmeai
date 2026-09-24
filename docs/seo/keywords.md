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

| Kelime | Niyet | Neden uygun | Durum |
| --- | --- | --- | --- |
| kira sözleşmesi kaç nüsha olmalı | bilgi | Her şablonun `final_provisions` maddesi tam olarak bunu düzenliyor (HMK m. 200) | aday |
| kira sözleşmesinde neler olmalı | bilgi | Görüşme motorunun zorunlu alan listesiyle birebir örtüşüyor | aday |
| belirli süreli iş sözleşmesi ne zaman yazılı olmalı | bilgi | `written_mandatory` uyarısının dayanağı (İş K. m. 8/2, 11/1) | aday |
| gizlilik sözleşmesi nedir ne işe yarar | bilgi | NDA şablonu var | aday |
| serbest çalışan sözleşmesi nasıl yapılır | bilgi + çözüm | Hizmet sözleşmesi şablonu; ticari niyet yüksek | aday |
| araç satış sözleşmesi noterde mi yapılır | bilgi | Ürün bunu **üretmiyor**, bilgilendiriyor — dürüst ve alıntılanabilir cevap | aday |
| taşınmaz satış vaadi ile satış arasındaki fark | bilgi | Aynı gerekçe (TBK m. 237, tapuda resmî senet) | aday |
| depozito kaç kira bedeli olabilir | bilgi | Kira şablonunun `deposit_amount` alanı | aday |

**Bu grup Faz 4'e (rehber sayfaları) bağlı.** Bugün koyacak sayfa yok; landing
SSS'si yalnızca beş soru taşıyor.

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

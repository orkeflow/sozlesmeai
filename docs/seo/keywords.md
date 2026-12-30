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
niyeti "bir dosya indir", "bir hizmete abone ol" değil. Ücretli bir ürün bu
niyetle doğrudan yarışamaz.

| Kelime | Niyet | Gözlem | Durum |
| --- | --- | --- | --- |
| kira sözleşmesi örneği | ücretsiz dosya | İlk 10 sonuç hukuk bürosu blogu, hepsi Word indiriyor | elendi (doğrudan) |
| kira sözleşmesi örneği word indir | ücretsiz dosya | Aynı | elendi |
| iş sözleşmesi örneği | ücretsiz dosya | Benzer desen bekleniyor, ölçülmedi | aday |
| gizlilik sözleşmesi örneği | ücretsiz dosya | Ölçülmedi | aday |
| hizmet sözleşmesi örneği | ücretsiz dosya | Ölçülmedi | aday |

**Çıkarım:** bu terimler bu sitede hedeflenmez (blog ve kıyas sayfası yok).
Doğrudan "biz de örnek
veriyoruz" demek, ücretsizle ücretli karşılaştırmasına girmek olur.

---

## B. Soru biçimli uzun kuyruk — AEO'nun asıl sahası

Üretken motorların ve AI Overview'in cevap aradığı biçim. Ürünün burada
söyleyecek gerçek bir şeyi var: eksik bilgiyi sorması, uydurmaması, şekil
şartlarını bilmesi.

**2026-10-01'de bu bölümü hedefleyen rehber sayfaları kaldırıldı** (sahibin
kararı: blog ya da hukuki bilgi veren sayfa yok). Aşağıdaki satırlar yalnızca
SERP gözlemi olarak tutuluyor; içlerindeki rehber metni, FAQ ve CTA notları o
tarihteki sayfaları anlatır. Bugün `/guides` altında yalnızca dört ürün hazırlık
rehberi var: `kira-sozlesmesi-hazirlama`, `is-sozlesmesi-hazirlama`,
`bagimsiz-hizmet-sozlesmesi-hazirlama`, `gizlilik-sozlesmesi-nda-hazirlama`.
Güncel hedefler E bölümünde.

Depozito ve kira süresi/fesih sorguları o dönemde `rental` şablonundaki açık
kayıtlar (`docs/legal/state.json` → `liveDefects`) yüzünden dışlanmıştı.

| Kelime | Niyet | SERP gözlemi (2026-09-27) | Hedef sayfa | Durum |
| --- | --- | --- | --- | --- |
| kira sözleşmesinde neler olmalı / kaç nüsha olmalı | bilgi | İlk 10: sigorta şirketi blogları (turkiyesigorta, fibasigorta), emlak portalları (hepsiemlak, ekonomist), bir avukatlık bürosu (kultavukatlik). Hiçbiri SaaS/ürün değil — saf bilgi niyeti, ücretsiz dosya indirme değil. Cevap ortak: iki nüsha, biri her tarafa. | — | hedefsiz (sayfa 2026-10-01'de kaldırıldı) |
| belirli süreli iş sözleşmesi ne zaman yazılı olmalı | bilgi | İlk 10 tamamı avukatlık bürosu blogu (mihci, ozdipi, esyhukuk, cukurpartners) + bir dergipark akademik makalesi. Rakip SaaS YOK bu sorguda — niş, düşük rekabetli, ürünün "şekil şartını bilme" farkının tam oturduğu yer. | — | hedefsiz (sayfa 2026-10-01'de kaldırıldı) |
| gizlilik sözleşmesi (NDA) nedir, neler içerir | bilgi | İlk 10'da ÜÇ doğrudan rakip SaaS/şablon sitesi çıktı: birsozlesme.com, evrakai.com, sozlesmatik.com — bu tek sorguda "aday" listesindeki diğer dördünden farklı olarak SaaS rekabeti gerçek. Kalan sonuçlar avukatlık bürosu ve Vikipedi. | — | hedefsiz (sayfa 2026-10-01'de kaldırıldı) |
| serbest çalışan hizmet sözleşmesi nasıl yapılır | bilgi + çözüm | Jotform (şablon indirme), muhasebe/hukuk blogları (figopara, mukellef, gurses.av.tr), bir İngilizce hukuk terimi sitesi. Ticari niyet karışık: hem "örnek indir" hem "nasıl yazılır" isteyen sorgu — rehberin sonunda demo CTA'sı bu yüzden uygun. | — | hedefsiz (sayfa 2026-10-01'de kaldırıldı) |
| araç satış sözleşmesi noterde mi yapılmalı | bilgi | İlk 10: ikinci el araç platformları (otokoç, birarabam), sigorta şirketleri (allianz, sigortam.net), bir noterlik rehberi sitesi. Tamamı "evet, noterde zorunlu" diyor — ürünün **üretmediği** bir türde dürüst, alıntılanabilir bir cevap; rehberin CTA'sı bu yüzden `/#templates`e (ürünün gerçekten yaptığı türlere) yönleniyor. | — | hedefsiz (sayfa 2026-10-01'de kaldırıldı) |
| taşınmaz satış vaadi ile satış arasındaki fark | bilgi | 2026-09-28 ölçüldü: ilk 10 sonucun tamamı hukuk bürosu blogu (mihci, barandogan, kulacoglu, mapfre, ongoren, capa, ekinhukuk, senellaw, bahariye). SaaS rakip yok. | — | hedefsiz (sayfa 2026-10-01'de kaldırıldı) |
| depozito kaç kira bedeli olabilir | bilgi | **Bilerek dışlandı** (her iki koşuda da). Canlı `rental` şablonunun `deposit` maddesi TBK m.342'ye aykırı (`docs/legal/state.json` → `liveDefects`, CLAUDE.md "Open items") — bu soruyu doğru cevaplayan bir rehber, ürünün kendi şablonuyla çelişirdi. Şablon `clause`-modda düzeltilene kadar hedeflenmez. | — | elendi (geçici) |
| kira sözleşmesinde fesih ihbar süresi | bilgi | **Bilerek dışlandı.** Canlı `rental` şablonunun `term` maddesi TBK m.347/1'e aykırı (aynı `liveDefects` kaydı) — bu soru doğrudan o defektin üstüne basar. | — | elendi (geçici) |
| iş sözleşmesinde deneme süresi ne kadar olabilir | bilgi | 2026-09-28 ölçüldü: ilk 10 sonucun tamamı hukuk bürosu blogu (lebibyalkin, legal.com.tr, mihci, aksan, tekcan, vizyongrubu, harbiyehukuk, ozdipi). SaaS rakip yok, İş K. m.15 (henüz `statutes.md`de yok) — rehber metni madde numarası vermeden yazıldı. | — | hedefsiz (sayfa 2026-10-01'de kaldırıldı) |
| gizlilik sözleşmesi ihlal edilirse ne olur / cezai şart | bilgi | 2026-09-28 ölçüldü: hukuk bürosu blogları (mihci, mukellef, universalhukuk, cukurpartners, urey, goney, startuphukuku) + bir madde bankası sitesi (lawinsider.com/tr). Doğrudan SaaS rakip yok. Yalnızca zaten `verified` TBK m.12 ve HMK m.200 kullanıldı; cezai şartın genel hükümleri (TBK m.179 vd.) henüz `statutes.md`de yok, sayı verilmedi. | — | hedefsiz (sayfa 2026-10-01'de kaldırıldı) |
| serbest çalışan sözleşmesinde fikri mülkiyet nasıl devredilir | bilgi | 2026-09-28 ölçüldü: çoğunlukla hukuk bürosu/yayın sitesi (erdem-erdem, sengunhukukyayinlari, bilginhukuk, ongoren, gulmalkoc) + bir şablon indirme sitesi (ornekbelge.com.tr) ve bir üniversite PDF'i. `freelanceServiceAgreement` (1. parti) rehberinin FAQ'ünde bu konuya zaten kısaca değinilmişti; bu sayfa aynı konuyu FSEK m.52 (verified) üzerinden derinleştiriyor — kelime kaniballiği riski düşük, sorgu farklı ve daha uzun kuyruklu. | — | hedefsiz (sayfa 2026-10-01'de kaldırıldı) |
| sözleşmede eksik bilgi / boş bırakılan alan ne olur | bilgi | 2026-09-28 ölçüldü: **niyet karışık/zayıf** — sorgu doğal bir arama kalıbına tam oturmuyor, sonuçların çoğu (tahanci, dergipark, hukukihaber, ahmetekin, ozderin, inanceker) alakasız ya da yalnızca kısmen ilgili (asgari unsur eksikliği, TBK m.27 kısmi geçersizlik gibi doktrin konuları). Yine de hedeflendi: ürünün FR-04 farkını (uydurmama, açık eksik işareti) anlatan tek sayfa ve gerçek bir soru sınıfına karşılık geliyor; SERP zayıf olsa da rakip de yok. Hukuki içerik kasıtlı olarak genel/temkinli tutuldu (kesin bir geçerlilik kuralı iddia edilmedi). | — | hedefsiz (sayfa 2026-10-01'de kaldırıldı) |

**Üçüncü parti adayları** (bu koşuda seçilmedi): kira sözleşmesinde fesih ihbar
süresi ve depozito, ikisi de rental'ın `term`/`deposit` defektleri düzeltilene
kadar hedeflenmiyor (bkz. yukarıdaki "elendi (geçici)" satırları).

---

## C. Ürün ve rakip terimleri — asıl dönüşüm buradan

2026-09-23'te `yapay zeka ile sözleşme hazırlama` SERP'inde görülen Türkçe
rakipler: **LegalEngine**, **Lextum**, **SonKarar**, **Attornaid**, ayrıca
genel amaçlı **Jotform AI**. Lextum "1600+ sözleşme türü" iddia ediyor.
2026-09-27'de **Korunum** eklendi. 2026-09-28'de tekrar ölçüldü: aynı beşli
hâlâ üstte, ayrıca **EvrakAI** (evrakai.com) genel bir "yapay zeka ile hukuki
belge hazırlama" içeriğiyle çıktı.

**Ticari niyet sayfası `/yapay-zeka-ile-sozlesme-hazirlama` 2026-10-01'de
kaldırıldı.** Aşağıdaki iki satırın sayfaya ilişkin notları o döneme ait.

| Kelime | Niyet | Not | Durum |
| --- | --- | --- | --- |
| yapay zeka ile sözleşme hazırlama | hizmet | Ana ticari terim; rakipler yerleşik (yukarı bkz.). Sayfanın birincil H1/metaTitle'ı bu. | hedefsiz (sayfa 2026-10-01'de kaldırıldı) |
| online sözleşme hazırlama | hizmet | 2026-09-28 ölçüldü: SERP **kirli** — sonuçların çoğu e-imza platformları (imzala.org, paperzero, isodeck) ve genel şablon siteleri (jotform, sign.plus), yalnızca ikisi doğrudan SaaS rakip (Sözleşmatik, Korunum). Korunum'un kendi kopyası "hatasız" iddiası taşıyor (design.md §1'in tam karşıtı — bizim için örnek değil, uyarı). Sayfa içeriğinde bu ifade İKİNCİL olarak geçiyor (metin gövdesinde), imza/e-imza hiçbir yerde anılmıyor — niyet karışıklığı riski var ama düşük çaba, düşük risk. | hedefsiz (sayfa 2026-10-01'de kaldırıldı) |
| sözleşme hazırlama programı | hizmet | Search Console, son 3 ay (2026-12-31): 7 gösterim, 0 tıklama; raporda görünen **tek** sorgu. Araç arayan niyet, ürüne uyuyor. | izleniyor (öncelikli) |
| türkçe sözleşme yazma yapay zeka | hizmet | Dar, niyeti net | aday |
| lextum alternatifi / legalengine alternatifi | kıyas | Rakip adı geçen sorgular; dürüst kıyas mümkün — ama ajan sınırı rakip adı kullanmayı yasaklıyor, bu yüzden kopyada değil yalnızca bu deftere not olarak kalıyor | aday |

**Ürünün gerçek farkı — kopyada kullanılacak olan bu:** eksik bilgiyi *sorması*
ve uydurmaması, aynı şeyi iki kez sormaması, önizleme ile PDF'in tek modelden
beslenmesi, şekil şartı uyarısı, hesap açmadan bakılabilen doldurulmuş örnek
belge (soru sormayan, yapay zekâ çağırmayan vitrin). Rakiplerin
"1600 şablon" iddiasıyla sayı yarışına girmek yanlış eksen.

---

## D. YASAK — hedeflenemez

Ürünün yapmadığı şeyler. SERP'te sık geçmeleri bunu değiştirmez.

| Kelime | Neden yasak |
| --- | --- |
| dilekçe hazırlama, dava dilekçesi, yapay zeka dilekçe | Dilekçeler **iptal edildi** (ertelenmedi). "Yapay Zeka ile Dilekçe ve Sözleşme Hazırlama" başlıklı rakip içerikleri var; yine de hedeflenemez. |
| e-imza, online imzalama, dijital imza | Elektronik imza kapsam dışı ve planlanmıyor. |
| avukat onaylı sözleşme, hukuki geçerli sözleşme garantisi | Hukuki garanti iddiası; design.md §1 / PRD FR-07. |
| tapu satış sözleşmesi hazırla, noter araç satış sözleşmesi hazırla | Bu türler **üretilmiyor**. Bilgilendirici sayfa da açılmaz (sahibin kararı); yalnızca gözlem. |

---

## E. 2026-12-31 gözlemi — bugünkü sayfalara göre

Araç: WebSearch (ABD merkezli). **Google Türkiye sırası değildir**; yalnızca
hangi tür sayfaların çıktığını ve niyeti gösterir. Yedi sorgunun hiçbirinde
`sozlesmeai.com` görülmedi.

| Kelime | Niyet | SERP gözlemi (2026-12-31) | Hedef sayfa | Durum |
| --- | --- | --- | --- | --- |
| kira sözleşmesi hazırla | bilgi + ücretsiz örnek | Banka/sigorta/finans blogları, hukuk bürosu örnekleri, haber siteleri, Jotform ve wonder.legal şablonları. e-Devlet üzerinden sözleşme yapılabildiğini anlatan haberler de çıkıyor. | `/tr/guides/kira-sozlesmesi-hazirlama` | izleniyor |
| gizlilik sözleşmesi NDA hazırlama | bilgi + ücretsiz araç | Hukuk bürosu rehberleri; ücretsiz şablon ve oluşturucular (ClickUp, Jotform, Ruul, kolayik, wonder.legal). | `/tr/guides/gizlilik-sozlesmesi-nda-hazirlama` | izleniyor |
| freelance hizmet sözleşmesi | bilgi + şablon | Hukuk bürosu yazıları (hizmet/eser sözleşmesi ayrımı), ClickUp, Jibble, Ruul, wonder.legal şablonları, resmî ÇSGB örnekleri. Niyetin bir kısmı hukuki nitelendirme; ürün rehberi bunu yanıtlamaz. | `/tr/guides/bagimsiz-hizmet-sozlesmesi-hazirlama` | izleniyor |
| AI ile sözleşme yazma | hizmet (araç arama) | Jotform AI, UPDF, HIX; ayrıca sözleşme inceleme/yönetim yazılımı listeleri ve İngilizce hukuk yayınları. | `/tr` | hedefleniyor |
| yapay zeka ile sözleşme nasıl hazırlanır | bilgi + araç | Aynı küme: Jotform AI, ClickUp, sözleşme yönetimi listeleri. Cevap kalıbı "tür seç, ihtiyacı anlat, taslağı düzenle". | `/tr` | hedefleniyor |
| SözleşmeAI | marka | Marka bulunamadı; genel yapay zekâ sözleşme araçları döndü (Jotform, SAP, Docsum vb.). | `/tr` | izleniyor |
| site:sozlesmeai.com | dizin kontrolü | Alan adından sonuç yok. Bu araçta `site:` operatörü güvenilir değil; dizin durumu Search Console'dan okunmalı. | — | izleniyor |

---

## İzlenen sorgular (her koşuda bakılır)

- `sozlesmeai`
- `sözleşmeai`
- `yapay zeka ile sözleşme hazırlama`
- `site:sozlesmeai.com`
- `sözleşme hazırlama programı`

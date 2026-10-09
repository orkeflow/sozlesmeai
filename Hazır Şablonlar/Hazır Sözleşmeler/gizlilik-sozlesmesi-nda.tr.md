# Gizlilik sözleşmesi (NDA)

Paylaşılan ticari bilginin kapsamını, saklama yükümlülüğünü ve süresini belirler.

> Bu dosya ÜRETİLİR — elle düzenlemeyin. Yenilemek için: `npm run export:templates`
> Kaynak: `src/lib/contracts/templates/nda.ts`
> `nda` · `nda` · v2 · Gizlilik

## Doldurulacak bilgiler

| Alan | Etiket | Tip | Grup | Zorunlu | Varsayılan |
| --- | --- | --- | --- | --- | --- |
| `disclosingParty` | Açıklayan taraf ad / unvan | text | Taraflar | evet | — |
| `disclosingPartyId` | Açıklayan taraf kimlik / vergi no | text | Taraflar | evet | — |
| `receivingParty` | Alan taraf ad / unvan | text | Taraflar | evet | — |
| `receivingPartyId` | Alan taraf kimlik / vergi no | text | Taraflar | evet | — |
| `purpose` | Paylaşım amacı | textarea | Sözleşmenin konusu | evet | — |
| `confidentialScope` | Gizli bilginin kapsamı | textarea | Sözleşmenin konusu | hayır | — |
| `effectiveDate` | Yürürlük tarihi | date | Süre ve tarihler | evet | — |
| `durationYears` | Gizlilik süresi (yıl) | number | Süre ve tarihler | evet | `3` |

## Sözleşme metni

### 1. Taraflar

Açıklayan Taraf: [Açıklayan taraf ad / unvan]
T.C. Kimlik / Vergi No: [Açıklayan taraf kimlik / vergi no]

Alan Taraf: [Alan taraf ad / unvan]
T.C. Kimlik / Vergi No: [Alan taraf kimlik / vergi no]

### 2. Gizli Bilgi

Gizli bilgi, Açıklayan Taraf'ın Alan Taraf'a yazılı, sözlü veya elektronik olarak aktardığı, kamuya açık olmayan her türlü bilgidir.

Kapsam: [Gizli bilginin kapsamı]

Bilginin gizli olduğunun ayrıca işaretlenmemiş olması, onu bu sözleşmenin kapsamı dışına çıkarmaz.

**Gizli bilginin kapsamı boşsa:**

Gizli bilgi, belirtilen paylaşım amacı kapsamında Açıklayan Taraf tarafından aktarılan, niteliği veya paylaşım koşulları gereği gizli olduğu makul olarak anlaşılabilen, kamuya açık olmayan ticari, teknik veya mali bilgidir. Sırf bir bilginin paylaşılmış olması, onu bu tanımın ve istisnaların dışında da gizli hâle getirmez.

**Önerilen değişiklik**

> Gizli bilgi, Açıklayan Taraf'ın Alan Taraf'a yazılı, sözlü veya elektronik olarak aktardığı, kamuya açık olmayan her türlü bilgidir. Bu sözleşme kapsamındaki gizli bilgi özellikle şunlardır:
>
> [Gizli bilginin kapsamı]
>
> Bilginin gizli olduğunun ayrıca işaretlenmemiş olması, onu bu sözleşmenin kapsamı dışına çıkarmaz.
>
> Gizli bilginin kişisel veri içermesi hâlinde taraflar, 6698 sayılı Kişisel Verilerin Korunması Kanunu'ndan doğan yükümlülüklerini ayrıca yerine getirir. İşbu sözleşme, kişisel verilerin işlenmesi veya aktarılması için tek başına bir hukuki sebep oluşturmaz.

**Gerekçe** — İki değişiklik. Birincisi kapsam alanının zorunlu hâle gelmesi: `confidentialScope` bugün isteğe bağlı, oysa AI görüşme yolunda aynı olgu (`confidential_scope`) zorunlu. Boş bırakıldığında belgeye "Kapsam: —" basılıyor ve bir NDA'in en çok tartışılan noktası boş kalıyor. İkincisi KVKK cümlesi: gizli bilgi müşteri listesi veya çalışan verisi içerdiğinde NDA tek başına veri işleme için yeterli bir hukuki zemin değil. Cümle bir taahhüt değil sınır beyanı — sözleşmenin yapmadığı şeyi söylüyor, bu yüzden yanlış bir güven yaratmıyor.

### 3. Yükümlülükler

Alan Taraf, gizli bilgiyi yalnızca şu amaçla kullanır: [Paylaşım amacı]

Alan Taraf gizli bilgiyi üçüncü kişilerle paylaşamaz; yalnızca bu amaç için bilmesi gereken çalışanlarına ve danışmanlarına uygun gizlilik yükümlülüğü altında aktarabilir. Alan Taraf bilgiyi, makul güvenlik tedbirleri ve kendi benzer gizli bilgilerine gösterdiği özenden az olmayan bir özenle korur. Yetkisiz erişim veya açıklamayı öğrendiğinde diğer tarafı gecikmeksizin bilgilendirir ve zararın azaltılması için gerekli tedbirleri alır.

Kişisel veri paylaşımı varsa taraflar ilgili işleme ve aktarım şartlarını ayrıca sağlar. Bu sözleşmenin imzalanması, ilgili kişinin açık rızası, aydınlatma metni veya yurt dışına aktarım güvencesi yerine geçmez.

### 4. Süre

Sözleşme [Yürürlük tarihi] tarihinde yürürlüğe girer. Gizlilik yükümlülüğü, bilginin paylaşıldığı tarihten itibaren [Gizlilik süresi (yıl)] yıl boyunca devam eder ve tarafların ticari ilişkisinin sona ermesi bu süreyi kısaltmaz.

**Önerilen değişiklik**

> Sözleşme [Yürürlük tarihi] tarihinde yürürlüğe girer. Gizlilik yükümlülüğü, bilginin paylaşıldığı tarihten itibaren [Gizlilik süresi (yıl)] yıl boyunca devam eder ve tarafların ticari ilişkisinin sona ermesi bu süreyi kısaltmaz.
>
> Ticari sır niteliğindeki bilgiler bakımından koruma, bu süreyle sınırlı olmaksızın ilgili mevzuat uyarınca devam eder.

**Gerekçe** — Tek ekleme son paragraf. Mevcut madde süreyi bilginin paylaşıldığı tarihten başlatarak zaten doğru kurulmuş; ancak sabit bir süre yazmak, ticari sır niteliğini koruyan bilgiler bakımından korumanın süre dolunca bittiği izlenimi verebiliyor. Eklenen cümle sözleşmenin kanuni korumayı sınırlamadığını söylüyor.

### 5. İstisnalar

Aşağıdaki bilgiler gizli bilgi sayılmaz: paylaşım öncesinde Alan Taraf'ın hukuka uygun biçimde bildiği ve gizlilik yükümlülüğü taşımadığı bilgiler; paylaşıldığı anda kamuya açık olan bilgiler; Alan Taraf'ın kusuru olmaksızın kamuya açık hâle gelen bilgiler; gizlilik yükümlülüğü altında olmayan üçüncü kişiden hukuka uygun edinilen bilgiler; gizli bilgiden bağımsız geliştirilen bilgiler. Alan Taraf dayandığı istisnayı gösteren kayıtları saklar.

Hukuken zorunlu açıklamalar veya hakların kullanılması için kanunen izin verilen açıklamalar ihlal sayılmaz. Alan Taraf, bildirim hukuken yasaklanmamışsa Açıklayan Taraf'ı mümkünse önceden bilgilendirir ve açıklamayı hukuken gerekli kapsamla sınırlar.

### 6. Aykırılık ve Sonuçları

Gizlilik yükümlülüğünün ihlali hâlinde Açıklayan Taraf, kanuni koşullar çerçevesinde ihlalin durdurulmasını, uygun geçici hukuki korumayı ve zararının giderilmesini talep edebilir. Bu sözleşme kendiliğinden cezai şart veya götürü tazminat oluşturmaz.

Paylaşım amacı sona erdiğinde veya Açıklayan Taraf yazılı olarak istediğinde, Alan Taraf gizli bilgileri makul sürede iade eder veya güvenli biçimde siler ve yapılan işlemi yazılı olarak bildirir. Kanuni saklama yükümlülüğü veya bir hakkın korunması için gerekli kayıtlar, yalnızca bu gerekçeyle sınırlı erişim altında tutulur. Olağan yedeklerdeki kopyalar normal silme döngüsüne kadar kullanıma kapalı tutulur; bu istisna kişisel veriler için kanuni silme sürelerini uzatmaz. Elde kalan kayıtların gizliliği kararlaştırılan süre boyunca korunur; kanuni yükümlülükler ayrıca devam eder.

Bu sözleşme ayrıca bir ticari ilişki veya fikrî hak devri kurmaz. Yalnızca belirtilen amaç için izin verilen bilgi kullanımını düzenler; bunun dışında lisans veya kullanım hakkı vermez.

**Önerilen değişiklik**

> Gizlilik yükümlülüğünün ihlali hâlinde Açıklayan Taraf, ihlalin durdurulmasını ve doğan zararının giderilmesini talep edebilir.
>
> Alan Taraf, bu sözleşmedeki gizlilik yükümlülüğünü ihlal etmesi hâlinde Açıklayan Taraf'a [Cezai şart tutarı (TL)] TL tutarında cezai şart öder. Cezai şartın ödenmesi, Açıklayan Taraf'ın bu tutarı aşan zararını ayrıca talep etme hakkını ortadan kaldırmaz.
>
> Bu sözleşme, taraflar arasında ayrıca bir ticari ilişki kurulduğu anlamına gelmez ve hiçbir tarafa lisans veya kullanım hakkı vermez.

**Gerekçe** — Gizlilik ihlalinde zararın miktarını ispat etmek pratikte çok zor olduğundan, ceza koşulu taşımayan bir NDA büyük ölçüde sembolik kalıyor — bu, şablonun uygulamadaki en büyük eksiği. Yeni alan: `penaltyAmount` (isteğe bağlı, sayı) ve ikinci paragraf bu alan boşsa belgeye girmemeli, yani kendi `omitWhenEmpty` maddesine ayrılmalı; ceza koşulu istemeyen kullanıcı zorlanmamalı.

Tutar seçilirken bilinmesi gereken sınır: TBK m.182/3 uyarınca hâkim, aşırı bulduğu cezayı indirir. Bu indirim istemi tacir borçlu bakımından TTK m.22 ile kapalıdır — yani karşı taraf tacir değilse çok yüksek bir rakam koruma sağlamaz, yalnızca indirime konu olur. Avukat teyidi gerekir.

### 7. Son Hükümler

İşbu sözleşme iki nüsha olarak düzenlenmiş, taraflarca okunarak imzalanmış ve her iki tarafa birer nüsha verilmiştir. Sözleşmeden doğan uyuşmazlıklarda Türk hukuku uygulanır.

## Eklenmesi önerilen maddeler

### `return_destruction`

**Önerilen değişiklik**

> Sözleşmenin sona ermesi veya Açıklayan Taraf'ın yazılı talebi hâlinde Alan Taraf, kendisine aktarılan gizli bilgiyi ve bunları içeren her türlü belge, kopya ve kaydı on beş gün içinde iade eder ya da imha eder ve imhayı yazılı olarak bildirir.
>
> Alan Taraf'ın mevzuat gereği saklamakla yükümlü olduğu kayıtlar bu hükmün dışındadır; bu kayıtlar saklandıkları süre boyunca işbu sözleşmenin gizlilik hükümlerine tabi olmaya devam eder.

**Gerekçe** — Yeni madde (`return_destruction`). İlişki sona erdiğinde gizli bilgiyi taşıyan belgelerin akıbeti standart bir NDA maddesidir ve şablonda hiç yok: süre maddesi yükümlülüğü devam ettiriyor ama belgelerin ne olacağını kimse söylemiyor. İkinci paragraf pratikte zorunlu — saklama yükümlülüğü olan kayıtları imha etmeyi taahhüt eden bir madde, tarafı yerine getiremeyeceği bir borcun altına sokar. Madde `exceptions` ile `remedies` arasına, `contract_types.section_keys`'e `return_destruction` anahtarı eklenerek yerleştirilmeli.

### `mutual`

**Önerilen değişiklik**

> Bu sözleşme karşılıklıdır. Taraflardan her biri, diğerine aktardığı bilgiler bakımından Açıklayan Taraf, kendisine aktarılan bilgiler bakımından Alan Taraf sayılır ve bu sözleşmedeki yükümlülükler her iki taraf için de aynen geçerlidir.

**Gerekçe** — Yeni ve isteğe bağlı madde (`mutual`). Şablon yalnızca tek yönlü bir NDA üretiyor; AI görüşme yolunun alan kümesinde `mutual` var ve KOBİ kullanımının çoğunda iki taraf da bilgi paylaşıyor. Yeni alan: `mutual` (seçim: tek yönlü / karşılıklı); madde yalnızca "karşılıklı" seçildiğinde belgeye girmeli. Bu, taraf rollerini yeniden adlandırmaktan daha ucuz bir çözüm — `parties` maddesindeki rol satırları ve imza bloğu olduğu gibi kalır.

---

_Bu dosya bir sözleşme taslağının metnini gösterir; hukuki görüş veya geçerlilik garantisi değildir. Önerilen değişiklikler taslak metindir ve avukat teyidi gerektirir._

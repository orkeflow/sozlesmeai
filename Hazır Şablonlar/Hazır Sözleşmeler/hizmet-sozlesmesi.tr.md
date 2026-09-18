# Hizmet sözleşmesi

Bir hizmetin kapsamını, bedelini, ödeme planını ve tarafların sorumluluğunu düzenler.

> Bu dosya ÜRETİLİR — elle düzenlemeyin. Yenilemek için: `npm run export:templates`
> Kaynak: `src/lib/contracts/templates/service.ts`
> `service` · `service` · v1 · Hizmet

## Doldurulacak bilgiler

| Alan | Etiket | Tip | Grup | Zorunlu | Varsayılan |
| --- | --- | --- | --- | --- | --- |
| `providerName` | Hizmet veren ad soyad / unvan | text | Taraflar | evet | — |
| `providerId` | Hizmet veren kimlik / vergi no | text | Taraflar | evet | — |
| `clientName` | Hizmet alan ad soyad / unvan | text | Taraflar | evet | — |
| `clientId` | Hizmet alan kimlik / vergi no | text | Taraflar | evet | — |
| `serviceScope` | Hizmetin kapsamı | textarea | Sözleşmenin konusu | evet | — |
| `feeAmount` | Hizmet bedeli (TL) | number | Bedel ve ödeme | evet | — |
| `paymentSchedule` | Ödeme planı (seçenekler: aylık, aşamaya bağlı, teslimde) | select | Bedel ve ödeme | evet | `monthly` |
| `startDate` | Başlangıç tarihi | date | Süre ve tarihler | evet | — |
| `endDate` | Bitiş tarihi | date | Süre ve tarihler | hayır | — |

## Sözleşme metni

### 1. Taraflar

Hizmet Veren: [Hizmet veren ad soyad / unvan]
T.C. Kimlik / Vergi No: [Hizmet veren kimlik / vergi no]

Hizmet Alan: [Hizmet alan ad soyad / unvan]
T.C. Kimlik / Vergi No: [Hizmet alan kimlik / vergi no]

### 2. Hizmetin Konusu

Hizmet Veren, Hizmet Alan'a aşağıda tanımlanan hizmeti sunmayı taahhüt eder.

[Hizmetin kapsamı]

Kapsam dışındaki talepler, tarafların yazılı olarak mutabık kalması hâlinde ayrıca ücretlendirilir.

### 3. Bedel ve Ödeme

Hizmet bedeli [Hizmet bedeli (TL)] TL olarak kararlaştırılmıştır. Ödeme planı: [Ödeme planı].

Fatura tarihinden itibaren on beş gün içinde ödenmeyen tutarlar için Hizmet Veren'in gecikme faizi talep etme ve hizmeti askıya alma hakkı saklıdır.

**Önerilen değişiklik**

> Hizmet bedeli [Hizmet bedeli (TL)] TL olup bu tutar [KDV durumu] belirlenmiştir. Ödeme planı: [Ödeme planı].
>
> Hizmet Veren, hak ettiği bedel için mevzuatın öngördüğü belgeyi (fatura veya serbest meslek makbuzu) düzenleyerek Hizmet Alan'a iletir. Hizmet Alan, belgede gösterilen tutarı, mevzuat gereği yapmakla yükümlü olduğu kesintileri yaparak öder.
>
> Belgenin düzenlenmesinden itibaren on beş gün içinde ödenmeyen tutarlar için Hizmet Veren'in gecikme faizi talep etme ve hizmeti askıya alma hakkı saklıdır.

**Gerekçe** — Üç boşluk kapanıyor. Birincisi KDV: mevcut metin yalnızca "{{feeAmount}} TL" diyor, tutarın KDV dahil mi hariç mi olduğu yazmıyor — hizmet sözleşmelerinin en sık ödeme uyuşmazlığı budur ve tek alanla çözülür. Yeni alan: `vatIncluded` (zorunlu, seçim: KDV dahil / KDV hariç). İkincisi fatura: mevcut madde "fatura tarihinden itibaren on beş gün" diyerek bir süreyi belgeye bağlıyor, ama fatura düzenleme yükümlülüğünü kuran hiçbir cümle yok — süre var olmayan bir belgeye asılı duruyor. Üçüncüsü kesinti: sağlayıcı gerçek kişiyse stopaj devreye giriyor ve brüt/net belirsizliği ödeme anında tartışma çıkarıyor; kesintinin yapılacağının yazılı olması bunu önlüyor. Mali müşavir teyidi önerilir.

### 4. Süre

Sözleşme [Başlangıç tarihi] tarihinde başlar ve [Bitiş tarihi] tarihinde sona erer. Tarafların yazılı mutabakatı ile süre uzatılabilir.

**Önerilen değişiklik**

> Sözleşme [Başlangıç tarihi] tarihinde başlar ve belirsiz sürelidir; taraflardan biri aşağıdaki fesih hükümlerine göre sona erdirene kadar yürürlükte kalır. Tarafların yazılı mutabakatı ile koşulları değiştirilebilir.

**Gerekçe** — Mevcut madde "Sözleşme {{startDate}} tarihinde başlar ve {{endDate}} tarihinde sona erer" diyor, ama `endDate` isteğe bağlı — boş bırakıldığında belgeye "— tarihinde sona erer" basılıyor ve hiçbir uyarı çıkmıyor. Doğru düzeltme alanı zorunlu yapmak değil: süresiz hizmet sözleşmesi meşru bir şeydir ve zorunlu bir bitiş tarihi kullanıcıyı uydurma tarih yazmaya iter.

Çözüm maddeyi ikiye ayırmak. `term` yukarıdaki hâliyle her zaman belgeye girer; bitiş tarihi varsa aşağıdaki `term_end` maddesi eklenir. Şablon formatı bunu zaten destekliyor (`omitWhenEmpty`), yalnızca kullanılmamış.

### 5. Fesih

Taraflardan her biri, otuz gün önceden yazılı bildirimde bulunmak kaydıyla sözleşmeyi feshedebilir. Fesih tarihine kadar sunulmuş hizmetlerin bedeli Hizmet Veren'e ödenir. Diğer tarafın yükümlülüklerini ihlal etmesi ve verilen uygun sürede ihlali gidermemesi hâlinde bildirim süresi aranmaz.

### 6. Sorumluluk

Hizmet Veren, hizmeti mesleki özen yükümlülüğüne uygun biçimde sunar. Hizmet Alan, hizmetin yürütülmesi için gerekli bilgi, belge ve erişimleri zamanında sağlamakla yükümlüdür; bunların eksikliğinden doğan gecikmelerden Hizmet Veren sorumlu tutulamaz.

Tarafların sözleşmeden doğan sorumluluğu, aksi kanunen öngörülmedikçe, sözleşme kapsamında ödenen toplam bedelle sınırlıdır.

**Önerilen değişiklik**

> Hizmet Veren, hizmeti mesleki özen yükümlülüğüne uygun biçimde sunar. Hizmet Alan, hizmetin yürütülmesi için gerekli bilgi, belge ve erişimleri zamanında sağlamakla yükümlüdür; bunların eksikliğinden doğan gecikmelerden Hizmet Veren sorumlu tutulamaz.
>
> Tarafların sözleşmeden doğan sorumluluğu, sözleşme kapsamında ödenen toplam bedelle sınırlıdır. Bu sınırlama, kasıt ve ağır kusur hâllerinde ve kanunen sınırlandırılamayan sorumluluklar bakımından uygulanmaz.

**Gerekçe** — Mevcut madde doğru kurulmuş: sorumluluk tavanını "aksi kanunen öngörülmedikçe" kaydıyla yazarak TBK m.115'e takılmaktan kurtuluyor — o hüküm, kasıt veya ağır kusurdan sorumlu olunmayacağına ilişkin önceden yapılan anlaşmayı kesin hükümsüz sayıyor. Öneri yalnızca bu kaydı görünür kılıyor: istisnanın ne olduğunu okuyucuya söylemek, maddeyi hem geçerli hem anlaşılır yapıyor. İçerik değişikliği değil, açıklık değişikliği.

### 7. Son Hükümler

İşbu sözleşme iki nüsha olarak düzenlenmiş, taraflarca okunarak imzalanmış ve her iki tarafa birer nüsha verilmiştir. Sözleşmeden doğan uyuşmazlıklarda Türk hukuku uygulanır.

## Eklenmesi önerilen maddeler

### `independence`

**Önerilen değişiklik**

> Taraflar arasında bir iş sözleşmesi ilişkisi kurulmamıştır. Hizmet Veren, işi kendi organizasyonu, araçları ve çalışma düzeni içinde bağımsız olarak yürütür; Hizmet Alan'ın talimatlarına bağlılığı işin konusu ve teslim koşullarıyla sınırlıdır.
>
> Hizmet Veren, kendi vergi ve sosyal güvenlik yükümlülüklerinden bizzat sorumludur. Hizmet Veren'in işin yürütülmesinde çalıştırdığı kişiler bakımından işveren sıfatı Hizmet Veren'e aittir.

**Gerekçe** — Yeni madde (`independence`) ve bu şablonun en önemli eksiği. Adlandırma ile içerik çelişiyor: TBK m.393'te "hizmet sözleşmesi" doğrudan iş sözleşmesidir, oysa şablonun kurduğu ilişki bağımsız yüklenici / vekâlet ilişkisi. Gerçek kişi bir sağlayıcıya aylık sabit ödeme yapan, çalışma düzenini müşterinin belirlediği bir metin, sonradan gizli iş ilişkisi iddiasına açık hâle geliyor.

Maddenin sınırı açıkça bilinmeli: bu cümleler tek başına belirleyici değildir — uyuşmazlıkta hâkim fiilî durumu inceler ve bağımlılık fiilen varsa ilişki, sözleşmenin adı ne olursa olsun iş sözleşmesi sayılır. Madde riski ortadan kaldırmaz, tarafların iradesini belgeler. Madde `parties` ile `scope` arasına, `contract_types.section_keys`'e `independence` anahtarı eklenerek yerleştirilmeli.

### `term_end`

**Önerilen değişiklik**

> Sözleşme [Bitiş tarihi] tarihinde kendiliğinden sona erer. Tarafların yazılı mutabakatı ile süre uzatılabilir.

**Gerekçe** — Yeni madde (`term_end`), `omitWhenEmpty: endDate` ile. `term` maddesinin ikinci yarısı; bitiş tarihi girildiğinde belgeye girer, girilmediğinde hiç görünmez ve sözleşme belirsiz süreli kalır. `contract_types.section_keys`'e `term_end` anahtarı eklenmeli.

### `intellectual_property`

**Önerilen değişiklik**

> Hizmet kapsamında meydana getirilen eserler üzerindeki işleme, çoğaltma, yayma, temsil ve umuma iletim mali hakları, hizmet bedelinin tamamının ödenmesiyle birlikte süresiz olarak ve yer bakımından sınırlama olmaksızın Hizmet Alan'a devredilmiştir.
>
> Hizmet Veren'in eser sahipliğinden doğan manevi hakları saklıdır.
>
> Hizmet Veren'in hizmetten önce sahip olduğu ve işin yürütülmesinde kullandığı araç, kütüphane ve yöntemler üzerindeki hakları kendisinde kalır; Hizmet Alan'a bunlar bakımından, teslim edilen işi kullanabilmesi için gerekli olan ölçüde kullanma hakkı tanınmıştır.

**Gerekçe** — Yeni madde (`intellectual_property`) ve şablonun ikinci büyük eksiği. Teslim edilen iş ürünü üzerindeki haklar hiç düzenlenmemiş; FSEK m.52 mali haklara ilişkin sözleşmelerin yazılı olmasını ve devredilen hakların ayrı ayrı gösterilmesini arıyor, dolayısıyla madde yoksa müşteri ödediği işin mali haklarını almıyor. Bu şablonun tipik konuları (tasarım, yazılım, metin) eser niteliğinde olduğundan boşluk teorik değil.

Üç noktaya dikkat: hakların tek tek sayılması FSEK m.52'nin açık şartıdır, "tüm hakları devredilmiştir" gibi toplu bir ifade yeterli sayılmaz; manevi haklar FSEK m.14-17 uyarınca devredilemez, bu yüzden saklı tutuluyor; sağlayıcının önceden sahip olduğu araçların devrin dışında kalması, sağlayıcının sonraki işlerini yapamaz hâle gelmesini önler. Devrin bedelin ödenmesine bağlanması sağlayıcı lehine bir güvencedir. Avukat teyidi gerekir.

### `confidentiality`

**Önerilen değişiklik**

> Taraflar, sözleşme süresince ve sona ermesinden sonra, birbirlerinden öğrendikleri ticari sır niteliğindeki bilgileri, müşteri bilgilerini ve iş süreçlerine ilişkin verileri üçüncü kişilerle paylaşmaz. Bu yükümlülük, hukuken zorunlu açıklamalar bakımından uygulanmaz; açıklama yapan taraf mümkün olan en kısa sürede diğerini bilgilendirir.

**Gerekçe** — Yeni madde (`confidentiality`). AI görüşme yolunun `service` alan kümesinde `confidentiality` var, şablonda yok. Müşteri verisine ve iş süreçlerine erişen bir hizmet ilişkisinde bu standart bir eksiktir. Madde karşılıklı yazıldı: hizmet ilişkisinde bilgi her iki yönde de akıyor. Hukuken zorunlu açıklama istisnası, NDA şablonundaki `exceptions` maddesiyle aynı mantık.

---

_Bu dosya bir sözleşme taslağının metnini gösterir; hukuki görüş veya geçerlilik garantisi değildir. Önerilen değişiklikler taslak metindir ve avukat teyidi gerektirir._

# Hizmet sözleşmesi — revizyon önerileri

Bu dosya GİRDİDİR, elle yazılır. `npm run export:templates` bu bölümleri ilgili
maddenin altına yerleştirir.

## independence
### Öneri
Taraflar arasında bir iş sözleşmesi ilişkisi kurulmamıştır. Hizmet Veren, işi kendi organizasyonu, araçları ve çalışma düzeni içinde bağımsız olarak yürütür; Hizmet Alan'ın talimatlarına bağlılığı işin konusu ve teslim koşullarıyla sınırlıdır.

Hizmet Veren, kendi vergi ve sosyal güvenlik yükümlülüklerinden bizzat sorumludur. Hizmet Veren'in işin yürütülmesinde çalıştırdığı kişiler bakımından işveren sıfatı Hizmet Veren'e aittir.

### Gerekçe
Yeni madde (`independence`) ve bu şablonun en önemli eksiği. Adlandırma ile içerik çelişiyor: TBK m.393'te "hizmet sözleşmesi" doğrudan iş sözleşmesidir, oysa şablonun kurduğu ilişki bağımsız yüklenici / vekâlet ilişkisi. Gerçek kişi bir sağlayıcıya aylık sabit ödeme yapan, çalışma düzenini müşterinin belirlediği bir metin, sonradan gizli iş ilişkisi iddiasına açık hâle geliyor.

Maddenin sınırı açıkça bilinmeli: bu cümleler tek başına belirleyici değildir — uyuşmazlıkta hâkim fiilî durumu inceler ve bağımlılık fiilen varsa ilişki, sözleşmenin adı ne olursa olsun iş sözleşmesi sayılır. Madde riski ortadan kaldırmaz, tarafların iradesini belgeler. Madde `parties` ile `scope` arasına, `contract_types.section_keys`'e `independence` anahtarı eklenerek yerleştirilmeli.

## payment
### Öneri
Hizmet bedeli [Hizmet bedeli (TL)] TL olup bu tutar [KDV durumu] belirlenmiştir. Ödeme planı: [Ödeme planı].

Hizmet Veren, hak ettiği bedel için mevzuatın öngördüğü belgeyi (fatura veya serbest meslek makbuzu) düzenleyerek Hizmet Alan'a iletir. Hizmet Alan, belgede gösterilen tutarı, mevzuat gereği yapmakla yükümlü olduğu kesintileri yaparak öder.

Belgenin düzenlenmesinden itibaren on beş gün içinde ödenmeyen tutarlar için Hizmet Veren'in gecikme faizi talep etme ve hizmeti askıya alma hakkı saklıdır.

### Gerekçe
Üç boşluk kapanıyor. Birincisi KDV: mevcut metin yalnızca "{{feeAmount}} TL" diyor, tutarın KDV dahil mi hariç mi olduğu yazmıyor — hizmet sözleşmelerinin en sık ödeme uyuşmazlığı budur ve tek alanla çözülür. Yeni alan: `vatIncluded` (zorunlu, seçim: KDV dahil / KDV hariç). İkincisi fatura: mevcut madde "fatura tarihinden itibaren on beş gün" diyerek bir süreyi belgeye bağlıyor, ama fatura düzenleme yükümlülüğünü kuran hiçbir cümle yok — süre var olmayan bir belgeye asılı duruyor. Üçüncüsü kesinti: sağlayıcı gerçek kişiyse stopaj devreye giriyor ve brüt/net belirsizliği ödeme anında tartışma çıkarıyor; kesintinin yapılacağının yazılı olması bunu önlüyor. Mali müşavir teyidi önerilir.

## term
### Öneri
Sözleşme [Başlangıç tarihi] tarihinde başlar ve belirsiz sürelidir; taraflardan biri aşağıdaki fesih hükümlerine göre sona erdirene kadar yürürlükte kalır. Tarafların yazılı mutabakatı ile koşulları değiştirilebilir.

### Gerekçe
Mevcut madde "Sözleşme {{startDate}} tarihinde başlar ve {{endDate}} tarihinde sona erer" diyor, ama `endDate` isteğe bağlı — boş bırakıldığında belgeye "— tarihinde sona erer" basılıyor ve hiçbir uyarı çıkmıyor. Doğru düzeltme alanı zorunlu yapmak değil: süresiz hizmet sözleşmesi meşru bir şeydir ve zorunlu bir bitiş tarihi kullanıcıyı uydurma tarih yazmaya iter.

Çözüm maddeyi ikiye ayırmak. `term` yukarıdaki hâliyle her zaman belgeye girer; bitiş tarihi varsa aşağıdaki `term_end` maddesi eklenir. Şablon formatı bunu zaten destekliyor (`omitWhenEmpty`), yalnızca kullanılmamış.

## term_end
### Öneri
Sözleşme [Bitiş tarihi] tarihinde kendiliğinden sona erer. Tarafların yazılı mutabakatı ile süre uzatılabilir.

### Gerekçe
Yeni madde (`term_end`), `omitWhenEmpty: endDate` ile. `term` maddesinin ikinci yarısı; bitiş tarihi girildiğinde belgeye girer, girilmediğinde hiç görünmez ve sözleşme belirsiz süreli kalır. `contract_types.section_keys`'e `term_end` anahtarı eklenmeli.

## intellectual_property
### Öneri
Hizmet kapsamında meydana getirilen eserler üzerindeki işleme, çoğaltma, yayma, temsil ve umuma iletim mali hakları, hizmet bedelinin tamamının ödenmesiyle birlikte süresiz olarak ve yer bakımından sınırlama olmaksızın Hizmet Alan'a devredilmiştir.

Hizmet Veren'in eser sahipliğinden doğan manevi hakları saklıdır.

Hizmet Veren'in hizmetten önce sahip olduğu ve işin yürütülmesinde kullandığı araç, kütüphane ve yöntemler üzerindeki hakları kendisinde kalır; Hizmet Alan'a bunlar bakımından, teslim edilen işi kullanabilmesi için gerekli olan ölçüde kullanma hakkı tanınmıştır.

### Gerekçe
Yeni madde (`intellectual_property`) ve şablonun ikinci büyük eksiği. Teslim edilen iş ürünü üzerindeki haklar hiç düzenlenmemiş; FSEK m.52 mali haklara ilişkin sözleşmelerin yazılı olmasını ve devredilen hakların ayrı ayrı gösterilmesini arıyor, dolayısıyla madde yoksa müşteri ödediği işin mali haklarını almıyor. Bu şablonun tipik konuları (tasarım, yazılım, metin) eser niteliğinde olduğundan boşluk teorik değil.

Üç noktaya dikkat: hakların tek tek sayılması FSEK m.52'nin açık şartıdır, "tüm hakları devredilmiştir" gibi toplu bir ifade yeterli sayılmaz; manevi haklar FSEK m.14-17 uyarınca devredilemez, bu yüzden saklı tutuluyor; sağlayıcının önceden sahip olduğu araçların devrin dışında kalması, sağlayıcının sonraki işlerini yapamaz hâle gelmesini önler. Devrin bedelin ödenmesine bağlanması sağlayıcı lehine bir güvencedir. Avukat teyidi gerekir.

## confidentiality
### Öneri
Taraflar, sözleşme süresince ve sona ermesinden sonra, birbirlerinden öğrendikleri ticari sır niteliğindeki bilgileri, müşteri bilgilerini ve iş süreçlerine ilişkin verileri üçüncü kişilerle paylaşmaz. Bu yükümlülük, hukuken zorunlu açıklamalar bakımından uygulanmaz; açıklama yapan taraf mümkün olan en kısa sürede diğerini bilgilendirir.

### Gerekçe
Yeni madde (`confidentiality`). AI görüşme yolunun `service` alan kümesinde `confidentiality` var, şablonda yok. Müşteri verisine ve iş süreçlerine erişen bir hizmet ilişkisinde bu standart bir eksiktir. Madde karşılıklı yazıldı: hizmet ilişkisinde bilgi her iki yönde de akıyor. Hukuken zorunlu açıklama istisnası, NDA şablonundaki `exceptions` maddesiyle aynı mantık.

## liability
### Öneri
Hizmet Veren, hizmeti mesleki özen yükümlülüğüne uygun biçimde sunar. Hizmet Alan, hizmetin yürütülmesi için gerekli bilgi, belge ve erişimleri zamanında sağlamakla yükümlüdür; bunların eksikliğinden doğan gecikmelerden Hizmet Veren sorumlu tutulamaz.

Tarafların sözleşmeden doğan sorumluluğu, sözleşme kapsamında ödenen toplam bedelle sınırlıdır. Bu sınırlama, kasıt ve ağır kusur hâllerinde ve kanunen sınırlandırılamayan sorumluluklar bakımından uygulanmaz.

### Gerekçe
Mevcut madde doğru kurulmuş: sorumluluk tavanını "aksi kanunen öngörülmedikçe" kaydıyla yazarak TBK m.115'e takılmaktan kurtuluyor — o hüküm, kasıt veya ağır kusurdan sorumlu olunmayacağına ilişkin önceden yapılan anlaşmayı kesin hükümsüz sayıyor. Öneri yalnızca bu kaydı görünür kılıyor: istisnanın ne olduğunu okuyucuya söylemek, maddeyi hem geçerli hem anlaşılır yapıyor. İçerik değişikliği değil, açıklık değişikliği.

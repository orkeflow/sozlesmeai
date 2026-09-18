# Gizlilik sözleşmesi (NDA) — revizyon önerileri

Bu dosya GİRDİDİR, elle yazılır. `npm run export:templates` bu bölümleri ilgili
maddenin altına yerleştirir.

## confidential_information
### Öneri
Gizli bilgi, Açıklayan Taraf'ın Alan Taraf'a yazılı, sözlü veya elektronik olarak aktardığı, kamuya açık olmayan her türlü bilgidir. Bu sözleşme kapsamındaki gizli bilgi özellikle şunlardır:

[Gizli bilginin kapsamı]

Bilginin gizli olduğunun ayrıca işaretlenmemiş olması, onu bu sözleşmenin kapsamı dışına çıkarmaz.

Gizli bilginin kişisel veri içermesi hâlinde taraflar, 6698 sayılı Kişisel Verilerin Korunması Kanunu'ndan doğan yükümlülüklerini ayrıca yerine getirir. İşbu sözleşme, kişisel verilerin işlenmesi veya aktarılması için tek başına bir hukuki sebep oluşturmaz.

### Gerekçe
İki değişiklik. Birincisi kapsam alanının zorunlu hâle gelmesi: `confidentialScope` bugün isteğe bağlı, oysa AI görüşme yolunda aynı olgu (`confidential_scope`) zorunlu. Boş bırakıldığında belgeye "Kapsam: —" basılıyor ve bir NDA'in en çok tartışılan noktası boş kalıyor. İkincisi KVKK cümlesi: gizli bilgi müşteri listesi veya çalışan verisi içerdiğinde NDA tek başına veri işleme için yeterli bir hukuki zemin değil. Cümle bir taahhüt değil sınır beyanı — sözleşmenin yapmadığı şeyi söylüyor, bu yüzden yanlış bir güven yaratmıyor.

## remedies
### Öneri
Gizlilik yükümlülüğünün ihlali hâlinde Açıklayan Taraf, ihlalin durdurulmasını ve doğan zararının giderilmesini talep edebilir.

Alan Taraf, bu sözleşmedeki gizlilik yükümlülüğünü ihlal etmesi hâlinde Açıklayan Taraf'a [Cezai şart tutarı (TL)] TL tutarında cezai şart öder. Cezai şartın ödenmesi, Açıklayan Taraf'ın bu tutarı aşan zararını ayrıca talep etme hakkını ortadan kaldırmaz.

Bu sözleşme, taraflar arasında ayrıca bir ticari ilişki kurulduğu anlamına gelmez ve hiçbir tarafa lisans veya kullanım hakkı vermez.

### Gerekçe
Gizlilik ihlalinde zararın miktarını ispat etmek pratikte çok zor olduğundan, ceza koşulu taşımayan bir NDA büyük ölçüde sembolik kalıyor — bu, şablonun uygulamadaki en büyük eksiği. Yeni alan: `penaltyAmount` (isteğe bağlı, sayı) ve ikinci paragraf bu alan boşsa belgeye girmemeli, yani kendi `omitWhenEmpty` maddesine ayrılmalı; ceza koşulu istemeyen kullanıcı zorlanmamalı.

Tutar seçilirken bilinmesi gereken sınır: TBK m.182/3 uyarınca hâkim, aşırı bulduğu cezayı indirir. Bu indirim istemi tacir borçlu bakımından TTK m.22 ile kapalıdır — yani karşı taraf tacir değilse çok yüksek bir rakam koruma sağlamaz, yalnızca indirime konu olur. Avukat teyidi gerekir.

## return_destruction
### Öneri
Sözleşmenin sona ermesi veya Açıklayan Taraf'ın yazılı talebi hâlinde Alan Taraf, kendisine aktarılan gizli bilgiyi ve bunları içeren her türlü belge, kopya ve kaydı on beş gün içinde iade eder ya da imha eder ve imhayı yazılı olarak bildirir.

Alan Taraf'ın mevzuat gereği saklamakla yükümlü olduğu kayıtlar bu hükmün dışındadır; bu kayıtlar saklandıkları süre boyunca işbu sözleşmenin gizlilik hükümlerine tabi olmaya devam eder.

### Gerekçe
Yeni madde (`return_destruction`). İlişki sona erdiğinde gizli bilgiyi taşıyan belgelerin akıbeti standart bir NDA maddesidir ve şablonda hiç yok: süre maddesi yükümlülüğü devam ettiriyor ama belgelerin ne olacağını kimse söylemiyor. İkinci paragraf pratikte zorunlu — saklama yükümlülüğü olan kayıtları imha etmeyi taahhüt eden bir madde, tarafı yerine getiremeyeceği bir borcun altına sokar. Madde `exceptions` ile `remedies` arasına, `contract_types.section_keys`'e `return_destruction` anahtarı eklenerek yerleştirilmeli.

## term
### Öneri
Sözleşme [Yürürlük tarihi] tarihinde yürürlüğe girer. Gizlilik yükümlülüğü, bilginin paylaşıldığı tarihten itibaren [Gizlilik süresi (yıl)] yıl boyunca devam eder ve tarafların ticari ilişkisinin sona ermesi bu süreyi kısaltmaz.

Ticari sır niteliğindeki bilgiler bakımından koruma, bu süreyle sınırlı olmaksızın ilgili mevzuat uyarınca devam eder.

### Gerekçe
Tek ekleme son paragraf. Mevcut madde süreyi bilginin paylaşıldığı tarihten başlatarak zaten doğru kurulmuş; ancak sabit bir süre yazmak, ticari sır niteliğini koruyan bilgiler bakımından korumanın süre dolunca bittiği izlenimi verebiliyor. Eklenen cümle sözleşmenin kanuni korumayı sınırlamadığını söylüyor.

## mutual
### Öneri
Bu sözleşme karşılıklıdır. Taraflardan her biri, diğerine aktardığı bilgiler bakımından Açıklayan Taraf, kendisine aktarılan bilgiler bakımından Alan Taraf sayılır ve bu sözleşmedeki yükümlülükler her iki taraf için de aynen geçerlidir.

### Gerekçe
Yeni ve isteğe bağlı madde (`mutual`). Şablon yalnızca tek yönlü bir NDA üretiyor; AI görüşme yolunun alan kümesinde `mutual` var ve KOBİ kullanımının çoğunda iki taraf da bilgi paylaşıyor. Yeni alan: `mutual` (seçim: tek yönlü / karşılıklı); madde yalnızca "karşılıklı" seçildiğinde belgeye girmeli. Bu, taraf rollerini yeniden adlandırmaktan daha ucuz bir çözüm — `parties` maddesindeki rol satırları ve imza bloğu olduğu gibi kalır.

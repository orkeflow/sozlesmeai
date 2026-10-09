# Kira sözleşmesi

Konut ve çatılı iş yeri kiralaması için taraflar, bedel, süre ve ödeme koşullarını içeren sözleşme.

> Bu dosya ÜRETİLİR — elle düzenlemeyin. Yenilemek için: `npm run export:templates`
> Kaynak: `src/lib/contracts/templates/rental.ts`
> `rental` · `rental` · v2 · Kira

## Doldurulacak bilgiler

| Alan | Etiket | Tip | Grup | Zorunlu | Varsayılan |
| --- | --- | --- | --- | --- | --- |
| `landlordName` | Kiraya veren ad soyad / unvan | text | Taraflar | evet | — |
| `landlordId` | Kiraya veren T.C. kimlik / vergi no | text | Taraflar | evet | — |
| `tenantName` | Kiracı ad soyad / unvan | text | Taraflar | evet | — |
| `tenantId` | Kiracı T.C. kimlik / vergi no | text | Taraflar | evet | — |
| `propertyAddress` | Kiralanan taşınmazın adresi | textarea | Sözleşmenin konusu | evet | — |
| `rentAmount` | Aylık kira bedeli (TL) | number | Bedel ve ödeme | evet | — |
| `depositAmount` | Depozito (TL) | number | Bedel ve ödeme | hayır | — |
| `paymentDay` | Ödeme günü (ayın kaçı) | number | Bedel ve ödeme | evet | — |
| `paymentMethod` | Ödeme yöntemi (seçenekler: banka havalesi / EFT, PTT aracılığıyla ödeme) | select | Bedel ve ödeme | evet | `bank` |
| `startDate` | Kira başlangıç tarihi | date | Süre ve tarihler | evet | — |
| `durationMonths` | Sözleşme süresi (ay) | number | Süre ve tarihler | evet | `12` |
| `specialTerms` | Özel şartlar | textarea | Ek bilgiler | hayır | — |

## Sözleşme metni

### 1. Taraflar

Kiraya Veren: [Kiraya veren ad soyad / unvan]
T.C. Kimlik / Vergi No: [Kiraya veren T.C. kimlik / vergi no]

Kiracı: [Kiracı ad soyad / unvan]
T.C. Kimlik / Vergi No: [Kiracı T.C. kimlik / vergi no]

### 2. Sözleşmenin Konusu

İşbu sözleşmenin konusu, aşağıda adresi belirtilen taşınmazın Kiraya Veren tarafından Kiracı'ya kiralanmasıdır.

Taşınmazın adresi: [Kiralanan taşınmazın adresi]

Kiracı, taşınmazı sözleşmede öngörülen kullanım amacı dışında kullanamaz.

**Önerilen değişiklik**

> İşbu sözleşmenin konusu, aşağıda adresi belirtilen taşınmazın Kiraya Veren tarafından Kiracı'ya kiralanmasıdır.
>
> Taşınmazın adresi: [Kiralanan taşınmazın adresi]
> Taşınmazın niteliği: [Taşınmazın niteliği]
> Kullanım amacı: [Kullanım amacı]
>
> Kiracı, taşınmazı yukarıda belirtilen kullanım amacı dışında kullanamaz.

**Gerekçe** — Mevcut madde "sözleşmede öngörülen kullanım amacı dışında kullanamaz" diyor ama kullanım amacını yazan hiçbir alan yok — belge kendi içinde var olmayan bir kayda atıf yapıyor ve madde uygulanamaz hâlde. İki yeni alan gerekiyor: `usagePurpose` (zorunlu, metin) ve `propertyType` (zorunlu, seçim: konut / çatılı iş yeri / diğer). Niteliğin belgede yazılı olması yalnızca düzen meselesi değil: konut ve çatılı iş yeri kiralarına TBK m.339 vd.'nin emredici hükümleri uygulanıyor, diğer kiralarda genel hükümler geçerli — yani bu ayrım aşağıdaki `term` ve `deposit` maddelerinin hangi hâlde doğru olduğunu belirliyor. AI görüşme yolunda aynı olgu (`property_type`) zaten zorunlu.

### 3. Kira Bedeli

Aylık kira bedeli [Aylık kira bedeli (TL)] TL olarak kararlaştırılmıştır. Bu sözleşme konut ve çatılı işyeri kiraları için düzenlenmiştir.

Yenilenen kira dönemlerinin bedeli hakkında yapılacak anlaşmalar, bir önceki kira yılının tüketici fiyat endeksindeki on iki aylık ortalamalara göre değişim oranı sınırına tabidir. Bu oran kendiliğinden uygulanacak bir artış taahhüdü değildir. Artış konusunda anlaşma yoksa bedelin belirlenmesinde kanuni hükümler uygulanır. Beş yılı aşan veya beş yıldan sonra yenilenen kiralarda hâkim tarafından bedel belirlenmesine ilişkin hükümler saklıdır.

**Önerilen değişiklik**

> Aylık kira bedeli [Aylık kira bedeli (TL)] TL olarak kararlaştırılmıştır. Kira bedeli, sözleşme süresi içinde tarafların yazılı mutabakatı olmaksızın değiştirilemez. Yenilenen kira dönemlerinde uygulanacak artış, aşağıdaki "Kira Bedelinin Artırılması" maddesine tabidir.

**Gerekçe** — Tek değişiklik, yeni eklenen artış maddesine yapılan atıf. Mevcut cümle kira bedelinin süre içinde değişmeyeceğini söylüyor, `term` maddesi ise sözleşmeyi bir yıl uzatıyor — arada, uzayan dönemde kiranın ne olacağını söyleyen hiçbir cümle yok. Atıf bu boşluğu kapatıyor.

### 4. Depozito

_**Depozito (TL)** boş bırakılırsa bu madde belgeye hiç girmez._

Kararlaştırılan güvence tutarı [Depozito (TL)] TL'dir ve üç aylık kira bedelini aşamaz. Kiracı bu parayı, Kiraya Veren'in onayı olmadan çekilemeyecek şekilde bankada vadeli bir tasarruf hesabına yatırır.

Banka güvenceyi ancak tarafların birlikte rızası, kesinleşmiş icra takibi veya kesinleşmiş mahkeme kararı üzerine geri verir. Kiraya Veren, sözleşmenin sona ermesini izleyen üç ay içinde sözleşmeyle ilgili dava açtığını veya icra ya da iflas takibine başladığını bankaya yazılı bildirmemişse banka Kiracı'nın talebi üzerine güvenceyi iade eder. Kiraya Veren güvenceyi tek taraflı olarak mahsup edemez.

**Önerilen değişiklik**

> Kiracı, sözleşmenin imzalanmasıyla birlikte [Depozito (TL)] TL tutarında güvence verir. Güvence bedeli, üç aylık kira bedelini aşamaz.
>
> Güvence Kiraya Veren'e elden ödenmez. Kiracı bu tutarı, Kiraya Veren'in onayı olmaksızın çekilmemek üzere bir bankada vadeli tasarruf hesabına yatırır ve hesabın açıldığını Kiraya Veren'e belgeler. Banka, güvenceyi ancak tarafların rızasıyla, kesinleşmiş bir icra takibine ya da kesinleşmiş bir mahkeme kararına dayanarak geri verebilir.
>
> Kira ilişkisinin sona ermesinden başlayarak üç ay içinde Kiraya Veren, Kiracı'ya karşı kira sözleşmesiyle ilgili bir dava açtığını yahut icra veya iflas yoluyla takibe giriştiğini bankaya yazılı olarak bildirmemişse banka, Kiracı'nın istemi üzerine güvenceyi geri vermekle yükümlüdür.

**Gerekçe** — Mevcut madde güvencenin doğrudan Kiraya Veren'e ödendiğini yazıyor; TBK m.342/2 ise tam tersini arıyor — para, kiraya verenin onayı olmadan çekilemeyecek bir vadeli tasarruf hesabına yatırılır. m.342/1'in üç aylık üst sınırı da ne metinde ne `depositAmount` alanında var, dolayısıyla altı aylık depozito yazan kullanıcı hiçbir uyarı almıyor. Üçüncü paragraf m.342/3'ün kiracı lehine olan geri verme kuralı ve pratikte en çok işe yarayan cümle. Alan tarafında ek olarak `depositAmount ≤ 3 × rentAmount` doğrulaması önerilir. Bu madde konut ve çatılı iş yeri kirası varsayar — `subject` maddesine eklenen nitelik alanı bunu görünür kılar. Avukat teyidi gerekir.

### 5. Süre

Kira süresi [Kira başlangıç tarihi] tarihinde başlar ve [Sözleşme süresi (ay)] ay devam eder. Kiracı, sürenin bitiminden en az on beş gün önce yazılı fesih bildiriminde bulunmazsa sözleşme aynı koşullarla bir yıl uzar; kira bedelinin belirlenmesine ilişkin kanuni hükümler saklıdır.

Kiraya Veren yalnızca sözleşme süresinin dolmasına dayanarak sözleşmeyi sona erdiremez. On yıllık uzama süresinden sonra, bu süreyi izleyen her uzama yılının bitiminden en az üç ay önce bildirimde bulunarak sona erdirme hakkı ve kanunda öngörülen diğer fesih ve tahliye sebepleri saklıdır.

**Önerilen değişiklik**

> Kira süresi [Kira başlangıç tarihi] tarihinde başlar ve [Sözleşme süresi (ay)] ay devam eder.
>
> Kiracı, sürenin bitiminden en az on beş gün önce yazılı bildirimde bulunmazsa sözleşme aynı koşullarla bir yıl uzamış sayılır; sözleşme bu şekilde her yıl uzar.
>
> Kiraya Veren, sözleşme süresinin bitimine dayanarak sözleşmeyi sona erdiremez. Kiraya Veren'in sebep göstermeksizin sona erdirme hakkı, ancak on yıllık uzama süresinin sonunda ve bu süreyi izleyen her uzama yılının bitiminden en az üç ay önce yazılı bildirimde bulunmak koşuluyla doğar. Kiraya Verenin kanunda sayılan hâllere dayanan fesih ve tahliye hakları saklıdır.

**Gerekçe** — Mevcut cümle iki yönden birden hatalı. Birincisi "taraflardan biri" diyor: konut ve çatılı iş yeri kirasında kiraya veren sürenin bitimine dayanarak sözleşmeyi sona erdiremez (TBK m.347/1), yani metin ona olmayan bir çıkış tanıyor gibi okunuyor. İkincisi süreyi otuz güne çıkarıyor: kanun kiracı için en az on beş gün öngörüyor ve m.347 emredici olduğundan kiracıyı daha ağır bir bildirim yüküne sokan kayıt bağlayıcı olmaz. Son paragraf, on yıllık uzama sonrasındaki istisnayı ve kanuni tahliye sebeplerini saklı tutarak kiraya vereni de yanıltmamayı amaçlıyor. Avukat teyidi gerekir.

### 6. Ödeme

Kira bedeli her ayın [Ödeme günü (ayın kaçı)]. günü [Ödeme yöntemi] yoluyla Kiraya Veren'e ödenir. Kira ödemeleri banka veya PTT tarafından düzenlenen belgelerle tevsik edilir; ödeme açıklamasında kiralanan taşınmaz ve ilgili kira dönemi belirtilir.

Gecikme hâlinde kanunen uygulanabilecek temerrüt faizi talep edilebilir. Geç ödeme nedeniyle ceza koşulu uygulanmaz ve sonraki dönemlerin kira bedelleri kendiliğinden muaccel olmaz.

**Önerilen değişiklik**

> Kira bedeli her ayın [Ödeme günü (ayın kaçı)]. günü, Kiraya Veren'in aşağıda belirtilen banka hesabına yatırılarak ödenir.
>
> Banka / IBAN: [Kiraya veren IBAN]
>
> Ödemenin gecikmesi hâlinde Kiraya Veren'in gecikme faizi talep etme hakkı saklıdır. Kira bedelinin zamanında ödenmemesi hâlinde ceza koşulu ödeneceğine veya sonraki kira bedellerinin muaccel olacağına ilişkin bir anlaşma yapılmamıştır.

**Gerekçe** — İki değişiklik. Birincisi ödeme yöntemi: konut ve iş yeri kira ödemelerinin banka veya PTT aracılığıyla yapılması vergi mevzuatınca aranıyor, elden ödeme bu yükümlülüğü karşılamıyor — `paymentMethod` alanının `cash` seçeneği kullanıcıyı farkında olmadan bu duruma sokuyor. Seçenek kaldırılmayacaksa en azından formda bir not gerekir; IBAN alanı (`landlordIban`) ayrıca eklenmelidir, çünkü madde bir hesaba atıf yapıyor ama hesabı yazan alan yok. İkincisi son cümle: mevcut metin ceza koşulu ve muacceliyet yazmayarak zaten doğru davranıyor (TBK m.346 bu ikisini geçersiz sayıyor); bunu açıkça belirtmek, matbu kira sözleşmelerinden alışkanlıkla eklenmesini önler. Mali müşavir teyidi önerilir.

### 7. Tarafların Yükümlülükleri

Kiracı, taşınmazı özenle kullanmak ve kendi kusurundan doğan hasarları gidermekle yükümlüdür. Kiraya Veren, taşınmazı sözleşmede öngörülen kullanıma elverişli hâlde teslim etmek ve süre boyunca bu hâlde bulundurmakla yükümlüdür.

Kiracı, Kiraya Veren'in yazılı izni olmaksızın taşınmazda kalıcı değişiklik yapamaz veya alt kiraya veremez. Kira ilişkisinin devri Kiraya Veren'in yazılı rızasına bağlıdır; işyeri kiralarında Kiraya Veren haklı bir sebep olmadıkça bu rızayı vermekten kaçınamaz.

### 8. Aidat ve Abonelikler

Elektrik, su, doğal gaz ve internet gibi abonelik bedelleri ile kullanımdan doğan aidat giderleri Kiracı'ya aittir. Ana yapıya ilişkin zorunlu giderler ve emlak vergisi Kiraya Veren'e aittir.

### 9. Fesih

Fesih ve tahliye, kanunda öngörülen sebep, şekil ve sürelere tabidir. Kira bedeli veya yan giderin ödenmemesi hâlinde Kiraya Veren, Kiracı'ya yazılı bildirimle en az otuz gün süre verir ve bu sürede ödeme yapılmazsa sözleşmeyi feshedeceğini bildirir. Süre, bildirimin yapıldığı günü izleyen gün işlemeye başlar.

Kiraya Veren, tahliye için kanuni başvuru yollarını kullanır; taşınmazı kendiliğinden boşaltamaz. Sözleşme sona erdiğinde Kiracı taşınmazı geri teslim eder. Sözleşmeye uygun olağan kullanımdan doğan eskime ve bozulmalar Kiracı'ya yüklenemez.

### 10. Özel Şartlar

_**Özel şartlar** boş bırakılırsa bu madde belgeye hiç girmez._

[Özel şartlar]

### 11. Son Hükümler

İşbu sözleşme iki nüsha olarak düzenlenmiş, taraflarca okunarak imzalanmış ve her iki tarafa birer nüsha verilmiştir. Sözleşmeden doğan uyuşmazlıklarda Türk hukuku uygulanır.

## Eklenmesi önerilen maddeler

### `increase`

**Önerilen değişiklik**

> Kira bedeli, yenilenen kira dönemlerinde bir önceki kira yılında tüketici fiyat endeksinin on iki aylık ortalamalara göre değişim oranını geçmemek üzere artırılır. Taraflarca bu oranı aşan bir artış kararlaştırılmış olsa dahi, anlaşma bu oranı aşan kısım bakımından hüküm doğurmaz.
>
> Beş yıldan uzun süreli veya beş yıldan sonra yenilenen kira sözleşmelerinde, taraflar anlaşamazsa kira bedeli hâkim tarafından belirlenir.

**Gerekçe** — Yeni madde (`increase`). Türkiye'de kira uyuşmazlıklarının en sık konusu artış oranı ve belge bugün bu konuda tek kelime etmiyor. TBK m.344 emredici olduğu için sessizlik geçersizlik doğurmuyor — sınır zaten uygulanır — ama tarafların en çok tartıştığı noktayı belgede yazılı hâle getirmek sözleşmenin asıl işlevi. İkinci paragraf m.344/3. Madde `rent` ile `deposit` arasına, `contract_types.section_keys`'e `increase` anahtarı eklenerek yerleştirilmeli.

---

_Bu dosya bir sözleşme taslağının metnini gösterir; hukuki görüş veya geçerlilik garantisi değildir. Önerilen değişiklikler taslak metindir ve avukat teyidi gerektirir._

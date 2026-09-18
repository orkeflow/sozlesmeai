# Kira sözleşmesi — revizyon önerileri

Bu dosya GİRDİDİR, elle yazılır. `npm run export:templates` bu bölümleri ilgili
maddenin altına yerleştirir. `##` başlığı madde anahtarıdır; mevcut bir maddeyle
eşleşmeyen bölümler çıktıda "Eklenmesi önerilen maddeler" altında toplanır.

## subject
### Öneri
İşbu sözleşmenin konusu, aşağıda adresi belirtilen taşınmazın Kiraya Veren tarafından Kiracı'ya kiralanmasıdır.

Taşınmazın adresi: [Kiralanan taşınmazın adresi]
Taşınmazın niteliği: [Taşınmazın niteliği]
Kullanım amacı: [Kullanım amacı]

Kiracı, taşınmazı yukarıda belirtilen kullanım amacı dışında kullanamaz.

### Gerekçe
Mevcut madde "sözleşmede öngörülen kullanım amacı dışında kullanamaz" diyor ama kullanım amacını yazan hiçbir alan yok — belge kendi içinde var olmayan bir kayda atıf yapıyor ve madde uygulanamaz hâlde. İki yeni alan gerekiyor: `usagePurpose` (zorunlu, metin) ve `propertyType` (zorunlu, seçim: konut / çatılı iş yeri / diğer). Niteliğin belgede yazılı olması yalnızca düzen meselesi değil: konut ve çatılı iş yeri kiralarına TBK m.339 vd.'nin emredici hükümleri uygulanıyor, diğer kiralarda genel hükümler geçerli — yani bu ayrım aşağıdaki `term` ve `deposit` maddelerinin hangi hâlde doğru olduğunu belirliyor. AI görüşme yolunda aynı olgu (`property_type`) zaten zorunlu.

## rent
### Öneri
Aylık kira bedeli [Aylık kira bedeli (TL)] TL olarak kararlaştırılmıştır. Kira bedeli, sözleşme süresi içinde tarafların yazılı mutabakatı olmaksızın değiştirilemez. Yenilenen kira dönemlerinde uygulanacak artış, aşağıdaki "Kira Bedelinin Artırılması" maddesine tabidir.

### Gerekçe
Tek değişiklik, yeni eklenen artış maddesine yapılan atıf. Mevcut cümle kira bedelinin süre içinde değişmeyeceğini söylüyor, `term` maddesi ise sözleşmeyi bir yıl uzatıyor — arada, uzayan dönemde kiranın ne olacağını söyleyen hiçbir cümle yok. Atıf bu boşluğu kapatıyor.

## deposit
### Öneri
Kiracı, sözleşmenin imzalanmasıyla birlikte [Depozito (TL)] TL tutarında güvence verir. Güvence bedeli, üç aylık kira bedelini aşamaz.

Güvence Kiraya Veren'e elden ödenmez. Kiracı bu tutarı, Kiraya Veren'in onayı olmaksızın çekilmemek üzere bir bankada vadeli tasarruf hesabına yatırır ve hesabın açıldığını Kiraya Veren'e belgeler. Banka, güvenceyi ancak tarafların rızasıyla, kesinleşmiş bir icra takibine ya da kesinleşmiş bir mahkeme kararına dayanarak geri verebilir.

Kira ilişkisinin sona ermesinden başlayarak üç ay içinde Kiraya Veren, Kiracı'ya karşı kira sözleşmesiyle ilgili bir dava açtığını yahut icra veya iflas yoluyla takibe giriştiğini bankaya yazılı olarak bildirmemişse banka, Kiracı'nın istemi üzerine güvenceyi geri vermekle yükümlüdür.

### Gerekçe
Mevcut madde güvencenin doğrudan Kiraya Veren'e ödendiğini yazıyor; TBK m.342/2 ise tam tersini arıyor — para, kiraya verenin onayı olmadan çekilemeyecek bir vadeli tasarruf hesabına yatırılır. m.342/1'in üç aylık üst sınırı da ne metinde ne `depositAmount` alanında var, dolayısıyla altı aylık depozito yazan kullanıcı hiçbir uyarı almıyor. Üçüncü paragraf m.342/3'ün kiracı lehine olan geri verme kuralı ve pratikte en çok işe yarayan cümle. Alan tarafında ek olarak `depositAmount ≤ 3 × rentAmount` doğrulaması önerilir. Bu madde konut ve çatılı iş yeri kirası varsayar — `subject` maddesine eklenen nitelik alanı bunu görünür kılar. Avukat teyidi gerekir.

## term
### Öneri
Kira süresi [Kira başlangıç tarihi] tarihinde başlar ve [Sözleşme süresi (ay)] ay devam eder.

Kiracı, sürenin bitiminden en az on beş gün önce yazılı bildirimde bulunmazsa sözleşme aynı koşullarla bir yıl uzamış sayılır; sözleşme bu şekilde her yıl uzar.

Kiraya Veren, sözleşme süresinin bitimine dayanarak sözleşmeyi sona erdiremez. Kiraya Veren'in sebep göstermeksizin sona erdirme hakkı, ancak on yıllık uzama süresinin sonunda ve bu süreyi izleyen her uzama yılının bitiminden en az üç ay önce yazılı bildirimde bulunmak koşuluyla doğar. Kiraya Verenin kanunda sayılan hâllere dayanan fesih ve tahliye hakları saklıdır.

### Gerekçe
Mevcut cümle iki yönden birden hatalı. Birincisi "taraflardan biri" diyor: konut ve çatılı iş yeri kirasında kiraya veren sürenin bitimine dayanarak sözleşmeyi sona erdiremez (TBK m.347/1), yani metin ona olmayan bir çıkış tanıyor gibi okunuyor. İkincisi süreyi otuz güne çıkarıyor: kanun kiracı için en az on beş gün öngörüyor ve m.347 emredici olduğundan kiracıyı daha ağır bir bildirim yüküne sokan kayıt bağlayıcı olmaz. Son paragraf, on yıllık uzama sonrasındaki istisnayı ve kanuni tahliye sebeplerini saklı tutarak kiraya vereni de yanıltmamayı amaçlıyor. Avukat teyidi gerekir.

## increase
### Öneri
Kira bedeli, yenilenen kira dönemlerinde bir önceki kira yılında tüketici fiyat endeksinin on iki aylık ortalamalara göre değişim oranını geçmemek üzere artırılır. Taraflarca bu oranı aşan bir artış kararlaştırılmış olsa dahi, anlaşma bu oranı aşan kısım bakımından hüküm doğurmaz.

Beş yıldan uzun süreli veya beş yıldan sonra yenilenen kira sözleşmelerinde, taraflar anlaşamazsa kira bedeli hâkim tarafından belirlenir.

### Gerekçe
Yeni madde (`increase`). Türkiye'de kira uyuşmazlıklarının en sık konusu artış oranı ve belge bugün bu konuda tek kelime etmiyor. TBK m.344 emredici olduğu için sessizlik geçersizlik doğurmuyor — sınır zaten uygulanır — ama tarafların en çok tartıştığı noktayı belgede yazılı hâle getirmek sözleşmenin asıl işlevi. İkinci paragraf m.344/3. Madde `rent` ile `deposit` arasına, `contract_types.section_keys`'e `increase` anahtarı eklenerek yerleştirilmeli.

## payment
### Öneri
Kira bedeli her ayın [Ödeme günü (ayın kaçı)]. günü, Kiraya Veren'in aşağıda belirtilen banka hesabına yatırılarak ödenir.

Banka / IBAN: [Kiraya veren IBAN]

Ödemenin gecikmesi hâlinde Kiraya Veren'in gecikme faizi talep etme hakkı saklıdır. Kira bedelinin zamanında ödenmemesi hâlinde ceza koşulu ödeneceğine veya sonraki kira bedellerinin muaccel olacağına ilişkin bir anlaşma yapılmamıştır.

### Gerekçe
İki değişiklik. Birincisi ödeme yöntemi: konut ve iş yeri kira ödemelerinin banka veya PTT aracılığıyla yapılması vergi mevzuatınca aranıyor, elden ödeme bu yükümlülüğü karşılamıyor — `paymentMethod` alanının `cash` seçeneği kullanıcıyı farkında olmadan bu duruma sokuyor. Seçenek kaldırılmayacaksa en azından formda bir not gerekir; IBAN alanı (`landlordIban`) ayrıca eklenmelidir, çünkü madde bir hesaba atıf yapıyor ama hesabı yazan alan yok. İkincisi son cümle: mevcut metin ceza koşulu ve muacceliyet yazmayarak zaten doğru davranıyor (TBK m.346 bu ikisini geçersiz sayıyor); bunu açıkça belirtmek, matbu kira sözleşmelerinden alışkanlıkla eklenmesini önler. Mali müşavir teyidi önerilir.

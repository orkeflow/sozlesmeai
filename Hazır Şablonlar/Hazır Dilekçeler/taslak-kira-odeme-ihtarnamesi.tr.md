# Kira ödeme ihtarnamesi (taslak)

Kira bedelini ödemeyen kiracıya, TBK m.315 uyarınca süre veren ve ödenmemesi hâlinde fesih sonucunu bildiren ihtarname.

> **BU BELGE ÜRÜNDE YOKTUR.** Elle yazılmış bir taslaktır, üretilmez ve
> `npm run export:templates` tarafından güncellenmez. Şablon registry'sine
> (`src/lib/contracts/templates/`) eklenmesine karar verilirse bu dosya kaynak metin olur.

## Neden bu belge

Ürün kira sözleşmesini üretiyor ama sözleşme sonrası en sık ihtiyaç duyulan belgeyi üretmiyor. TBK m.315 kiraya verene doğrudan fesih hakkı vermiyor: önce **yazılı olarak süre verilmesi** ve bu sürede ödenmezse sözleşmenin feshedileceğinin **bildirilmiş olması** gerekiyor. Süresi veya içeriği hatalı bir ihtar, sonraki tahliye davasını baştan düşürür — yani bu belge, ürettiğimiz kira sözleşmesinin işe yaramasının koşulu.

## Doldurulacak bilgiler

| Alan | Etiket | Tip | Zorunlu |
| --- | --- | --- | --- |
| `landlordName` | Kiraya veren ad soyad / unvan | text | evet |
| `landlordAddress` | Kiraya veren adresi | textarea | evet |
| `tenantName` | Kiracı ad soyad / unvan | text | evet |
| `tenantAddress` | Kiracı adresi (tebligat) | textarea | evet |
| `propertyAddress` | Kiralanan taşınmazın adresi | textarea | evet |
| `contractDate` | Kira sözleşmesi tarihi | date | evet |
| `debtBreakdown` | Ödenmeyen dönemler ve tutarlar | textarea | evet |
| `totalDebt` | Toplam borç (TL) | number | evet |
| `propertyType` | Taşınmazın niteliği | select | evet |
| `paymentPeriodDays` | Verilen süre (gün) | number | evet |
| `landlordIban` | Ödeme yapılacak IBAN | text | evet |

## İhtarname metni

### 1. İhtar Eden ve Muhatap

İhtar Eden (Kiraya Veren): [Kiraya veren ad soyad / unvan]
Adres: [Kiraya veren adresi]

Muhatap (Kiracı): [Kiracı ad soyad / unvan]
Adres: [Kiracı adresi (tebligat)]

### 2. Konu

[Kira sözleşmesi tarihi] tarihli kira sözleşmesi uyarınca kullanmakta olduğunuz [Kiralanan taşınmazın adresi] adresindeki taşınmaza ilişkin ödenmemiş kira borcunuzun ödenmesi; aksi hâlde sözleşmenin feshedileceğinin ihtarıdır.

### 3. Açıklamalar

Yukarıda belirtilen taşınmaz, [Kira sözleşmesi tarihi] tarihli sözleşme ile tarafınıza kiralanmıştır. Sözleşmeden doğan kira bedeli ve yan gider borçlarınızın aşağıda dökümü verilen kısmı, muaccel olmasına rağmen bugüne kadar ödenmemiştir:

[Ödenmeyen dönemler ve tutarlar]

Toplam borç: [Toplam borç (TL)] TL

### 4. İhtar

İşbu ihtarnamenin tarafınıza tebliğ edildiği tarihten itibaren **[Verilen süre (gün)] gün** içinde, yukarıda belirtilen toplam borcu, işlemiş gecikme faiziyle birlikte aşağıdaki hesaba ödemenizi ihtar ederim.

Ödeme yapılacak IBAN: [Ödeme yapılacak IBAN]

Verilen süre içinde ödeme yapılmadığı takdirde, Türk Borçlar Kanunu m.315 uyarınca kira sözleşmesi **feshedilecek** ve taşınmazın tahliyesi ile alacağın tahsili için yasal yollara başvurulacaktır.

### 5. Saklı Haklar

Fazlaya ilişkin haklarım, gecikme faizi, dava ve icra giderleri ile vekâlet ücreti talep etme hakkım saklıdır.

## Uygulama notları

Bu notlar belgeye girmez; formu dolduran kullanıcıya gösterilmesi gereken bilgilerdir.

- **Süre, taşınmazın niteliğine göre değişir ve asgari süreden kısa olamaz.** TBK m.315 uyarınca verilecek süre en az **on gün**; konut ve çatılı iş yeri kiralarında en az **otuz gün**dür. `propertyType` alanı bu yüzden zorunlu ve `paymentPeriodDays` alanının alt sınırı ona bağlı hesaplanmalıdır. Kısa süre veren ihtar geçersizdir ve sonraki tahliye davasını düşürür.
- **Süre, tebliğ tarihinden işler.** Sözleşmenin imza tarihinden veya ihtarın yazıldığı tarihten değil. Bu yüzden tebliğ tarihinin belgelenebilir olması gerekir.
- **Fesih sonucu bildirilmek zorunda.** Yalnızca "borcunuzu ödeyin" diyen bir ihtar m.315'in şartını karşılamaz; sürenin sonunda sözleşmenin feshedileceği açıkça yazılmalıdır. 4. maddedeki cümle bu yüzden zorunlu ve yumuşatılmamalıdır.
- **İki haklı ihtar ayrı bir yoldur.** Kiracıya bir kira yılı içinde iki haklı ihtar yapılmışsa, kiraya veren TBK m.352/2 uyarınca kira yılının bitiminden başlayarak bir ay içinde tahliye davası açabilir. Bu, m.315'ten bağımsız ve farklı süreye tabi bir yoldur; ikisi karıştırılmamalıdır.
- **Noter şart değil, ama ispat için önemlidir.** m.315 yazılı şekil arıyor; noterden çekmek bir geçerlilik şartı değildir. Ancak tebliğ tarihini ve içeriği tartışmasız hâle getirdiği için uygulamada noter tercih edilir. Bu bir şekil şartı değil ispat kolaylığıdır — ikisi karıştırılmamalıdır.

---

_Bu dosya bir taslak metindir; hukuki görüş veya geçerlilik garantisi değildir. Süre ve içerik hataları sonraki davayı doğrudan etkilediğinden avukat teyidi olmadan kullanılmamalıdır._

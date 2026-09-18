# Alacak temerrüt ihtarnamesi (taslak)

Hizmet veya eser bedelini ödemeyen karşı tarafı temerrüde düşüren, ödeme süresi veren ihtarname.

> **BU BELGE ÜRÜNDE YOKTUR.** Elle yazılmış bir taslaktır, üretilmez ve
> `npm run export:templates` tarafından güncellenmez. Şablon registry'sine
> (`src/lib/contracts/templates/`) eklenmesine karar verilirse bu dosya kaynak metin olur.

## Neden bu belge

Hizmet sözleşmesi şablonunun doğal devamı. Sözleşme "on beş gün içinde ödenmeyen tutarlar için gecikme faizi talep etme hakkı saklıdır" diyor, ama faizin işlemeye başlaması çoğu hâlde **borçlunun temerrüde düşürülmesine** bağlı (TBK m.117). Ürün sözleşmeyi üretiyor, tahsilatın ilk adımını üretmiyor.

## Doldurulacak bilgiler

| Alan | Etiket | Tip | Zorunlu |
| --- | --- | --- | --- |
| `creditorName` | Alacaklı ad soyad / unvan | text | evet |
| `creditorAddress` | Alacaklı adresi | textarea | evet |
| `debtorName` | Borçlu ad soyad / unvan | text | evet |
| `debtorAddress` | Borçlu adresi (tebligat) | textarea | evet |
| `contractDate` | Sözleşme tarihi | date | hayır |
| `debtSource` | Alacağın kaynağı (iş, fatura, teslim) | textarea | evet |
| `invoiceDetails` | Fatura / makbuz bilgileri | textarea | hayır |
| `totalDebt` | Toplam alacak (TL) | number | evet |
| `dueDate` | Vade / muacceliyet tarihi | date | hayır |
| `paymentPeriodDays` | Verilen süre (gün) | number | evet |
| `creditorIban` | Ödeme yapılacak IBAN | text | evet |

## İhtarname metni

### 1. İhtar Eden ve Muhatap

İhtar Eden (Alacaklı): [Alacaklı ad soyad / unvan]
Adres: [Alacaklı adresi]

Muhatap (Borçlu): [Borçlu ad soyad / unvan]
Adres: [Borçlu adresi (tebligat)]

### 2. Konu

Aşağıda ayrıntısı verilen muaccel alacağın ödenmesi; aksi hâlde yasal yollara başvurulacağının ihtarıdır.

### 3. Açıklamalar

[Sözleşme tarihi] tarihli sözleşme uyarınca tarafınıza sunduğum iş ve hizmetler aşağıdaki gibidir:

[Alacağın kaynağı (iş, fatura, teslim)]

Düzenlenen belgeler: [Fatura / makbuz bilgileri]

Söz konusu bedel [Vade / muacceliyet tarihi] tarihinde muaccel hâle gelmiş olmasına rağmen bugüne kadar ödenmemiştir.

Toplam alacak: [Toplam alacak (TL)] TL

### 4. İhtar

İşbu ihtarnamenin tarafınıza tebliğ edildiği tarihten itibaren **[Verilen süre (gün)] gün** içinde, yukarıda belirtilen tutarı işlemiş temerrüt faiziyle birlikte aşağıdaki hesaba ödemenizi ihtar ederim.

Ödeme yapılacak IBAN: [Ödeme yapılacak IBAN]

Verilen süre içinde ödeme yapılmadığı takdirde, alacağın tahsili için icra takibi başlatılacak ve dava yoluna gidilecektir.

### 5. Saklı Haklar

İşbu ihtarname ile borçlu temerrüde düşürülmüş olup, temerrüt tarihinden itibaren işleyecek temerrüt faizi, icra ve yargılama giderleri ile vekâlet ücreti talep etme hakkım saklıdır. Fazlaya ilişkin haklarım saklıdır.

## Uygulama notları

Bu notlar belgeye girmez; formu dolduran kullanıcıya gösterilmesi gereken bilgilerdir.

- **Vade varsa ihtara gerek olmayabilir.** TBK m.117 uyarınca borçlu, muaccel bir borcun ödenmemesi hâlinde ihtarla temerrüde düşer; ancak sözleşmede **belirli bir ödeme günü** kararlaştırılmışsa borçlu o günün geçmesiyle ihtara gerek olmaksızın temerrüde düşer. `dueDate` alanı bu yüzden var: vade belliyse ihtar temerrüt için şart değildir, yine de tahsilat sürecinde belge değeri taşır.
- **Verilen süre serbesttir.** Bu belge için kanunun öngördüğü asgari bir süre yoktur — kira ihtarnamesinden (TBK m.315) farkı budur. Uygulamada yedi ile on beş gün arası verilir.
- **Faiz oranı.** Sözleşmede kararlaştırılmış bir temerrüt faizi yoksa kanuni faiz uygulanır; taraflar tacir ve iş ticari işse ticari faiz gündeme gelir. Oran belgede yazılmadı, çünkü değişkendir ve yanlış oran yazmak alacaklı aleyhine sonuç doğurabilir.
- **Noter şart değil, ama ispat için önemlidir.** Temerrüt için yazılı şekil dahi zorunlu değildir; ihtarın ulaştığının ispatı ise tamamen alacaklıya düşer. Noterden çekmek tebliğ tarihini tartışmasız hâle getirir. Bu bir şekil şartı değil ispat kolaylığıdır.
- **Zamanaşımı ayrı bir konudur.** İhtar çekmek zamanaşımını kesmez; kesen şey dava veya icra takibidir. Alacağın zamanaşımı süresine yaklaşılmışsa ihtarla vakit kaybedilmemelidir.

---

_Bu dosya bir taslak metindir; hukuki görüş veya geçerlilik garantisi değildir. Faiz, vade ve zamanaşımı değerlendirmesi olaya özgüdür; avukat teyidi olmadan kullanılmamalıdır._

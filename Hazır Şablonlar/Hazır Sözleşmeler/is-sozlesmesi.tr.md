# İş sözleşmesi

Belirsiz süreli iş ilişkisi için pozisyon, ücret, çalışma süresi ve izin koşullarını tanımlar.

> Bu dosya ÜRETİLİR — elle düzenlemeyin. Yenilemek için: `npm run export:templates`
> Kaynak: `src/lib/contracts/templates/employment.ts`
> `employment` · `employment` · v1 · İstihdam

## Doldurulacak bilgiler

| Alan | Etiket | Tip | Grup | Zorunlu | Varsayılan |
| --- | --- | --- | --- | --- | --- |
| `employerName` | İşveren unvanı | text | Taraflar | evet | — |
| `employerTaxNo` | İşveren vergi no | text | Taraflar | evet | — |
| `employeeName` | Çalışan ad soyad | text | Taraflar | evet | — |
| `employeeId` | Çalışan T.C. kimlik no | text | Taraflar | evet | — |
| `position` | Pozisyon | text | Sözleşmenin konusu | evet | — |
| `workMode` | Çalışma şekli (seçenekler: iş yerinde, hibrit, uzaktan) | select | Sözleşmenin konusu | evet | `onsite` |
| `workplaceAddress` | Çalışma adresi | textarea | Sözleşmenin konusu | evet | — |
| `salaryAmount` | Aylık brüt ücret (TL) | number | Bedel ve ödeme | evet | — |
| `startDate` | İşe başlama tarihi | date | Süre ve tarihler | evet | — |
| `weeklyHours` | Haftalık çalışma süresi (saat) | number | Süre ve tarihler | evet | `45` |
| `annualLeaveDays` | Yıllık izin (gün) | number | Süre ve tarihler | hayır | — |
| `specialTerms` | Özel şartlar | textarea | Ek bilgiler | hayır | — |

## Sözleşme metni

### 1. Taraflar

İşveren: [İşveren unvanı]
Vergi No: [İşveren vergi no]

Çalışan: [Çalışan ad soyad]
T.C. Kimlik No: [Çalışan T.C. kimlik no]

### 2. İşin Konusu ve Pozisyon

Çalışan, İşveren nezdinde [Pozisyon] pozisyonunda görev yapacaktır. Çalışan, bu pozisyonun gerektirdiği işleri İşveren'in talimatlarına ve iş yerinde yürürlükte olan kurallara uygun biçimde yerine getirir.

### 3. İşe Başlama

İş ilişkisi [İşe başlama tarihi] tarihinde başlar. Sözleşme belirsiz sürelidir. Yasal deneme süresi içinde taraflar sözleşmeyi bildirim süresine uymaksızın feshedebilir.

**Önerilen değişiklik**

> İş ilişkisi [İşe başlama tarihi] tarihinde başlar. Sözleşme [Sözleşme türü] niteliktedir.
>
> Taraflar [Deneme süresi (ay)] aylık bir deneme süresi kararlaştırmıştır. Deneme süresi içinde taraflardan her biri iş sözleşmesini bildirim süresine uymaksızın ve tazminatsız feshedebilir; Çalışan'ın çalıştığı günler için ücret ve diğer hakları saklıdır.

**Gerekçe** — Mevcut metindeki "Yasal deneme süresi içinde taraflar sözleşmeyi bildirim süresine uymaksızın feshedebilir" cümlesi olgusal olarak yanlış: İş Kanunu m.15'te kendiliğinden işleyen bir deneme süresi yoktur. Deneme süresi ancak kararlaştırılırsa vardır ve en çok iki aydır (toplu iş sözleşmesiyle dört aya kadar uzatılabilir). Şablonda deneme süresini yazan bir alan da bulunmadığı için madde hiçbir koşulda doğru çalışmıyor; her iki tarafa da var olmayan bir fesih serbestisi olduğunu düşündürüyor.

İki yeni alan gerekiyor: `probationMonths` (isteğe bağlı, sayı, en çok 2) ve `employmentDuration` (zorunlu, seçim: belirsiz süreli / belirli süreli). Deneme süresi paragrafı `probationMonths` boşsa belgeye hiç girmemeli — yani kendi `omitWhenEmpty` maddesine ayrılmalı. Belirli/belirsiz süre seçimi de ayrıca önemli: yazılı şeklin zorunlu olduğu iki hâl (İş K. m.8/2 bir yıl ve üzeri, m.11 belirli süreli) ekranda uyarı olarak gösteriliyor ama şablon bu ikisinden birini üretemiyor. AI görüşme yolunda `employment_duration` zaten zorunlu bir seçim alanı.

### 4. Ücret

Çalışan'a aylık [Aylık brüt ücret (TL)] TL brüt ücret ödenir. Ücret, yasal kesintiler yapıldıktan sonra her ay Çalışan'ın banka hesabına yatırılır.

**Önerilen değişiklik**

> Çalışan'a aylık [Aylık brüt ücret (TL)] TL brüt ücret ödenir. Ücret, yürürlükteki asgari ücretin altında olamaz.
>
> Ücret, yasal kesintiler yapıldıktan sonra en geç izleyen ayın [Ücret ödeme günü]. günü Çalışan'ın banka hesabına yatırılır.

**Gerekçe** — İki ekleme. Asgari ücret cümlesi bir güvence değil hatırlatma: alan yalnızca sayı kabul ediyor ve asgari ücretin altında bir rakam yazıldığında hiçbir uyarı çıkmıyor — form tarafında da bu kontrol önerilir. Ödeme günü ise bugün belgede hiç yok; İş K. m.32 ücretin en geç ayda bir ödenmesini arıyor ve ödeme gününün yazılı olmaması ücret alacağı uyuşmazlıklarında ilk tartışılan noktalardan biri. Yeni alan: `salaryPaymentDay` (isteğe bağlı, sayı).

### 5. Çalışma Süresi

Haftalık çalışma süresi [Haftalık çalışma süresi (saat)] saattir. Çalışma süresinin günlere dağılımı İşveren tarafından, yürürlükteki iş mevzuatının sınırları içinde belirlenir. Fazla çalışma yapılması hâlinde mevzuatın öngördüğü ücret veya serbest zaman uygulanır.

**Önerilen değişiklik**

> Haftalık çalışma süresi [Haftalık çalışma süresi (saat)] saattir. Çalışma süresinin günlere dağılımı İşveren tarafından, yürürlükteki iş mevzuatının sınırları içinde belirlenir.
>
> Çalışan, işin niteliğinin veya iş yerinin gereklerinin zorunlu kıldığı hâllerde fazla çalışma yapılmasına muvafakat eder. Fazla çalışma süresi yılda iki yüz yetmiş saati aşamaz. Fazla çalışma karşılığında mevzuatın öngördüğü zamlı ücret ödenir veya Çalışan'ın talebi hâlinde serbest zaman kullandırılır.

**Gerekçe** — İş K. m.41 fazla çalışma için işçinin yazılı onayını arıyor; uygulamada bu onay sözleşmeye veya ekine konuyor ve mevcut madde yalnızca "mevzuatın öngördüğü ücret veya serbest zaman uygulanır" diyerek onay kısmını atlıyor. Yıllık iki yüz yetmiş saat sınırı da m.41'de. Önemli sınır: sözleşmedeki muvafakat başlangıç için yeterli sayılsa da uygulamada her yıl yenilenen yazılı onay aranıyor — bu madde o yükümlülüğü ortadan kaldırmaz, yalnızca ilk onayı belgelendirir.

### 6. Çalışma Yeri

Çalışma şekli: [Çalışma şekli].

Çalışma adresi: [Çalışma adresi]

İşin niteliğinin gerektirdiği hâllerde İşveren, Çalışan'ın görev yerini iş mevzuatının izin verdiği ölçüde değiştirebilir.

**Önerilen değişiklik**

> Çalışma şekli: [Çalışma şekli].
>
> Çalışma adresi: [Çalışma adresi]
>
> İşin ve iş yerinin gerekleri hâlinde İşveren, Çalışan'ı aynı il sınırları içindeki diğer iş yerlerinde görevlendirebilir. Çalışma koşullarında esaslı bir değişiklik yapılmak istenmesi hâlinde durum Çalışan'a yazılı olarak bildirilir; Çalışan altı iş günü içinde yazılı olarak kabul etmezse değişiklik Çalışan'ı bağlamaz.

**Gerekçe** — Mevcut "İşveren, Çalışan'ın görev yerini iş mevzuatının izin verdiği ölçüde değiştirebilir" cümlesi İş K. m.22 anlamında işe yarar bir değişiklik saklı kaydı değil: ne İşveren'e belirli bir yetki veriyor ne Çalışan'a güvence. Nakil yetkisinin sınırı (aynı il) açıkça yazılırsa kayıt uygulanabilir hâle gelir; m.22'nin altı iş günü kuralının belgede görünmesi de çalışanın hakkını bilmesini sağlar. Madde bu hâliyle tarafsızdır — bugünkü belirsiz hâli ise ihtilafta her iki tarafa da dayanak vermiyor.

### 7. Yıllık İzin

Çalışan, yürürlükteki mevzuatın öngördüğü yıllık ücretli izne hak kazanır. Taraflar, mevzuattaki asgari süreye ek olarak yılda [Yıllık izin (gün)] gün izin uygulanmasında anlaşmıştır. İznin kullanılacağı dönem, işin gereklerine göre taraflarca birlikte belirlenir.

**Önerilen değişiklik**

> Çalışan, yürürlükteki mevzuatın öngördüğü yıllık ücretli izne hak kazanır.
>
> Taraflar, yıllık ücretli izin süresinin toplam [Yıllık izin (gün)] gün olarak uygulanmasında anlaşmıştır. Bu süre, Çalışan'ın kıdemine göre kanunda öngörülen asgari sürenin altında olamaz; altında kalması hâlinde kanuni süre uygulanır.
>
> İznin kullanılacağı dönem, işin gereklerine göre taraflarca birlikte belirlenir.

**Gerekçe** — Mevcut cümle "mevzuattaki asgari süreye **ek olarak** yılda {{annualLeaveDays}} gün" diyor. Kullanıcı bu alana neredeyse kesinlikle toplam izin gününü yazacak (örneğin 14) ve belge, yasal asgarinin üzerine 14 gün daha veren bir taahhüde dönüşecek — kimsenin niyet etmediği bir sonuç. Önerilen metin tek okuma bırakıyor: yazılan sayı toplamdır ve kanuni asgarinin altına inemez.

Alan ayrıca zorunlu yapılmalı, varsayılanı 14 olmalı (İş K. m.53'ün bir yıldan beş yıla kadar kıdem için öngördüğü asgari). Bugün isteğe bağlı olduğu için boş bırakıldığında cümle belgeye "yılda — gün izin uygulanmasında anlaşılmıştır" olarak basılıyor ve hiçbir uyarı çıkmıyor.

### 8. Gizlilik

Çalışan, iş ilişkisi süresince öğrendiği ticari sır niteliğindeki bilgileri, müşteri bilgilerini ve İşveren'in iş süreçlerine ilişkin verileri üçüncü kişilerle paylaşamaz. Bu yükümlülük iş ilişkisinin sona ermesinden sonra da devam eder.

### 9. Fesih

Sözleşme, yürürlükteki iş mevzuatında öngörülen bildirim sürelerine uyularak taraflardan her biri tarafından feshedilebilir. Haklı nedenle derhal fesih hakları saklıdır.

### 10. Özel Şartlar

_**Özel şartlar** boş bırakılırsa bu madde belgeye hiç girmez._

[Özel şartlar]

### 11. Son Hükümler

İşbu sözleşme iki nüsha olarak düzenlenmiş, taraflarca okunarak imzalanmıştır. İmzalı bir nüshası işçiye teslim edilir. Sözleşmeden doğan uyuşmazlıklarda Türk hukuku ve yürürlükteki iş mevzuatı uygulanır.

---

_Bu dosya bir sözleşme taslağının metnini gösterir; hukuki görüş veya geçerlilik garantisi değildir. Önerilen değişiklikler taslak metindir ve avukat teyidi gerektirir._

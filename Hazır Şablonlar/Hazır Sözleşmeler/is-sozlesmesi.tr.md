# İş sözleşmesi

Belirsiz süreli iş ilişkisi için pozisyon, ücret, çalışma süresi ve izin koşullarını tanımlar.

> Bu dosya ÜRETİLİR — elle düzenlemeyin. Yenilemek için: `npm run export:templates`
> Kaynak: `src/lib/contracts/templates/employment.ts`
> `employment` · `employment` · v2 · İstihdam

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
| `annualLeaveDays` | Yıllık toplam izin (gün, isteğe bağlı) | number | Süre ve tarihler | hayır | — |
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

İş ilişkisi [İşe başlama tarihi] tarihinde başlar. Sözleşme belirsiz sürelidir. Bu sözleşmeyle kendiliğinden bir deneme süresi kurulmaz. Deneme kaydı ayrıca açıkça kararlaştırılırsa süre en çok iki ay olabilir; toplu iş sözleşmesiyle dört aya kadar uzatılabilmesine ilişkin hüküm saklıdır. Kararlaştırılan deneme süresinde fesih hâlinde çalışılan günlerin ücret ve diğer hakları korunur.

**Önerilen değişiklik**

> İş ilişkisi [İşe başlama tarihi] tarihinde başlar. Sözleşme [Sözleşme türü] niteliktedir.
>
> Taraflar [Deneme süresi (ay)] aylık bir deneme süresi kararlaştırmıştır. Deneme süresi içinde taraflardan her biri iş sözleşmesini bildirim süresine uymaksızın ve tazminatsız feshedebilir; Çalışan'ın çalıştığı günler için ücret ve diğer hakları saklıdır.

**Gerekçe** — Mevcut metindeki "Yasal deneme süresi içinde taraflar sözleşmeyi bildirim süresine uymaksızın feshedebilir" cümlesi olgusal olarak yanlış: İş Kanunu m.15'te kendiliğinden işleyen bir deneme süresi yoktur. Deneme süresi ancak kararlaştırılırsa vardır ve en çok iki aydır (toplu iş sözleşmesiyle dört aya kadar uzatılabilir). Şablonda deneme süresini yazan bir alan da bulunmadığı için madde hiçbir koşulda doğru çalışmıyor; her iki tarafa da var olmayan bir fesih serbestisi olduğunu düşündürüyor.

İki yeni alan gerekiyor: `probationMonths` (isteğe bağlı, sayı, en çok 2) ve `employmentDuration` (zorunlu, seçim: belirsiz süreli / belirli süreli). Deneme süresi paragrafı `probationMonths` boşsa belgeye hiç girmemeli — yani kendi `omitWhenEmpty` maddesine ayrılmalı. Belirli/belirsiz süre seçimi de ayrıca önemli: yazılı şeklin zorunlu olduğu iki hâl (İş K. m.8/2 bir yıl ve üzeri, m.11 belirli süreli) ekranda uyarı olarak gösteriliyor ama şablon bu ikisinden birini üretemiyor. AI görüşme yolunda `employment_duration` zaten zorunlu bir seçim alanı.

### 4. Ücret

Çalışan'a aylık [Aylık brüt ücret (TL)] TL brüt ücret ödenir. Ücret, yasal kesintiler yapıldıktan sonra en geç ayda bir Çalışan'ın banka hesabına yatırılır ve ücret hesap pusulası verilir. Ücret, uygulanması gereken asgari ücretin altında olamaz. Fazla çalışma ve diğer kanuni alacaklar bu tutara kendiliğinden dâhil sayılmaz.

**Önerilen değişiklik**

> Çalışan'a aylık [Aylık brüt ücret (TL)] TL brüt ücret ödenir. Ücret, yürürlükteki asgari ücretin altında olamaz.
>
> Ücret, yasal kesintiler yapıldıktan sonra en geç izleyen ayın [Ücret ödeme günü]. günü Çalışan'ın banka hesabına yatırılır.

**Gerekçe** — İki ekleme. Asgari ücret cümlesi bir güvence değil hatırlatma: alan yalnızca sayı kabul ediyor ve asgari ücretin altında bir rakam yazıldığında hiçbir uyarı çıkmıyor — form tarafında da bu kontrol önerilir. Ödeme günü ise bugün belgede hiç yok; İş K. m.32 ücretin en geç ayda bir ödenmesini arıyor ve ödeme gününün yazılı olmaması ücret alacağı uyuşmazlıklarında ilk tartışılan noktalardan biri. Yeni alan: `salaryPaymentDay` (isteğe bağlı, sayı).

### 5. Çalışma Süresi

Haftalık normal çalışma süresi [Haftalık çalışma süresi (saat)] saattir; kanuni üst sınır olan kırk beş saati ve işin niteliğine göre uygulanabilecek daha düşük sınırları aşamaz. Günlük süreler, ara dinlenmeleri, hafta tatili ve gece çalışması mevzuata uygun düzenlenir.

Kanuni denkleştirme hükümleri saklı kalmak üzere, haftalık kırk beş saati aşan fazla çalışmanın saat ücreti yüzde elli zamlı ödenir. Kararlaştırılan haftalık süre kırk beş saatin altındaysa bu süreyi aşan ve kırk beş saate kadar olan fazla sürelerle çalışma yüzde yirmi beş zamlı ödenir. Zamlı ücret yerine serbest zaman kullanımı Çalışan'ın talebine bağlıdır. Fazla çalışmada kanunen gerekli onay alınır ve yıllık iki yüz yetmiş saat sınırına uyulur.

**Önerilen değişiklik**

> Haftalık çalışma süresi [Haftalık çalışma süresi (saat)] saattir. Çalışma süresinin günlere dağılımı İşveren tarafından, yürürlükteki iş mevzuatının sınırları içinde belirlenir.
>
> Çalışan, işin niteliğinin veya iş yerinin gereklerinin zorunlu kıldığı hâllerde fazla çalışma yapılmasına muvafakat eder. Fazla çalışma süresi yılda iki yüz yetmiş saati aşamaz. Fazla çalışma karşılığında mevzuatın öngördüğü zamlı ücret ödenir veya Çalışan'ın talebi hâlinde serbest zaman kullandırılır.

**Gerekçe** — İş K. m.41 fazla çalışma için işçinin yazılı onayını arıyor; uygulamada bu onay sözleşmeye veya ekine konuyor ve mevcut madde yalnızca "mevzuatın öngördüğü ücret veya serbest zaman uygulanır" diyerek onay kısmını atlıyor. Yıllık iki yüz yetmiş saat sınırı da m.41'de. Önemli sınır: sözleşmedeki muvafakat başlangıç için yeterli sayılsa da uygulamada her yıl yenilenen yazılı onay aranıyor — bu madde o yükümlülüğü ortadan kaldırmaz, yalnızca ilk onayı belgelendirir.

### 6. Çalışma Yeri

Çalışma şekli: [Çalışma şekli].

Çalışma adresi: [Çalışma adresi]

Çalışma koşullarında esaslı değişiklikler İşveren tarafından yazılı olarak bildirilir. Çalışan'ın altı iş günü içinde yazılı kabul etmediği esaslı değişiklik kendisini bağlamaz. Bu hüküm işyeri, görev ve ücret değişikliklerinde de uygulanır. Uzaktan veya hibrit çalışma varsa çalışma yeri, araçlar, giderler, iletişim ve iş sağlığı ve güvenliği koşulları ayrıca yazılı olarak belirlenir.

**Önerilen değişiklik**

> Çalışma şekli: [Çalışma şekli].
>
> Çalışma adresi: [Çalışma adresi]
>
> İşin ve iş yerinin gerekleri hâlinde İşveren, Çalışan'ı aynı il sınırları içindeki diğer iş yerlerinde görevlendirebilir. Çalışma koşullarında esaslı bir değişiklik yapılmak istenmesi hâlinde durum Çalışan'a yazılı olarak bildirilir; Çalışan altı iş günü içinde yazılı olarak kabul etmezse değişiklik Çalışan'ı bağlamaz.

**Gerekçe** — Mevcut "İşveren, Çalışan'ın görev yerini iş mevzuatının izin verdiği ölçüde değiştirebilir" cümlesi İş K. m.22 anlamında işe yarar bir değişiklik saklı kaydı değil: ne İşveren'e belirli bir yetki veriyor ne Çalışan'a güvence. Nakil yetkisinin sınırı (aynı il) açıkça yazılırsa kayıt uygulanabilir hâle gelir; m.22'nin altı iş günü kuralının belgede görünmesi de çalışanın hakkını bilmesini sağlar. Madde bu hâliyle tarafsızdır — bugünkü belirsiz hâli ise ihtilafta her iki tarafa da dayanak vermiyor.

### 7. Yıllık İzin

Taraflar yıllık ücretli izin süresini [Yıllık toplam izin (gün, isteğe bağlı)] gün olarak kararlaştırmıştır. Bu süre, Çalışan'ın kıdemi, yaşı ve yaptığı işe göre uygulanması gereken kanuni asgari süreden az olamaz; kanuni asgari süre daha yüksekse o süre uygulanır. Yıllık ücretli izin hakkından vazgeçilemez. İznin kullanımı kanuni usullere göre planlanır.

**Yıllık toplam izin (gün, isteğe bağlı) boşsa:**

Çalışan, yıllık ücretli izne kanuni hak kazanma koşulları gerçekleştiğinde hak kazanır. İzin süresi, kıdem, yaş ve işin niteliğine göre uygulanması gereken kanuni asgari süreden az olamaz. Yıllık ücretli izin hakkından vazgeçilemez. İznin kullanımı kanuni usullere göre planlanır.

**Önerilen değişiklik**

> Çalışan, yürürlükteki mevzuatın öngördüğü yıllık ücretli izne hak kazanır.
>
> Taraflar, yıllık ücretli izin süresinin toplam [Yıllık izin (gün)] gün olarak uygulanmasında anlaşmıştır. Bu süre, Çalışan'ın kıdemine göre kanunda öngörülen asgari sürenin altında olamaz; altında kalması hâlinde kanuni süre uygulanır.
>
> İznin kullanılacağı dönem, işin gereklerine göre taraflarca birlikte belirlenir.

**Gerekçe** — Mevcut cümle "mevzuattaki asgari süreye **ek olarak** yılda {{annualLeaveDays}} gün" diyor. Kullanıcı bu alana neredeyse kesinlikle toplam izin gününü yazacak (örneğin 14) ve belge, yasal asgarinin üzerine 14 gün daha veren bir taahhüde dönüşecek — kimsenin niyet etmediği bir sonuç. Önerilen metin tek okuma bırakıyor: yazılan sayı toplamdır ve kanuni asgarinin altına inemez.

Alan ayrıca zorunlu yapılmalı, varsayılanı 14 olmalı (İş K. m.53'ün bir yıldan beş yıla kadar kıdem için öngördüğü asgari). Bugün isteğe bağlı olduğu için boş bırakıldığında cümle belgeye "yılda — gün izin uygulanmasında anlaşılmıştır" olarak basılıyor ve hiçbir uyarı çıkmıyor.

### 8. Gizlilik

Çalışan, görevi sırasında öğrendiği ve korunmaya değer gizli bilgileri işin gereği dışında kullanmaz veya açıklamaz. İş ilişkisi sonrasında sır saklama yükümlülüğü, İşveren'in haklı menfaatinin korunması için gerekli olduğu ölçüde devam eder.

Kanuni bildirimler, yetkili mercilere hukuka uygun açıklamalar ve Çalışan'ın haklarını kullanması bu yükümlülükle engellenemez. Kişisel verilerin işlenmesi ve korunmasında ilgili mevzuata uyulur; bu hüküm tek başına açık rıza veya rekabet yasağı oluşturmaz.

### 9. Fesih

Belirsiz süreli sözleşmenin olağan feshinde kıdeme göre kanuni asgari bildirim süreleri uygulanır. Haklı nedenle derhal fesih hakları saklıdır. İşveren'in feshi, uygulanabilir iş güvencesi hükümleri ile kanuni sebep ve usul koşullarına tabidir; yalnızca bildirim süresine uymak bu koşulları ortadan kaldırmaz. Doğmuş ücret, izin ve tazminat hakları kanuni koşullarına göre ödenir.

### 10. Özel Şartlar

_**Özel şartlar** boş bırakılırsa bu madde belgeye hiç girmez._

[Özel şartlar]

### 11. Son Hükümler

İşbu sözleşme iki nüsha olarak düzenlenmiş, taraflarca okunarak imzalanmıştır. İmzalı bir nüshası işçiye teslim edilir. Sözleşmeden doğan uyuşmazlıklarda Türk hukuku ve yürürlükteki iş mevzuatı uygulanır.

---

_Bu dosya bir sözleşme taslağının metnini gösterir; hukuki görüş veya geçerlilik garantisi değildir. Önerilen değişiklikler taslak metindir ve avukat teyidi gerektirir._

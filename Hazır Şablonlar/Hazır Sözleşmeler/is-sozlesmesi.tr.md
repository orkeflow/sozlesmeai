# İş sözleşmesi

Belirsiz süreli iş ilişkisi için pozisyon, ücret, çalışma süresi ve izin koşullarını tanımlar.

> Bu dosya ÜRETİLİR — elle düzenlemeyin. Yenilemek için: `npm run export:templates`
> Kaynak: `src/lib/contracts/templates/employment.ts`
> `employment` · `employment` · v3 · İstihdam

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

### 4. Ücret

Çalışan'a aylık [Aylık brüt ücret (TL)] TL brüt ücret ödenir. Ücret, yasal kesintiler yapıldıktan sonra en geç ayda bir Çalışan'ın banka hesabına yatırılır ve ücret hesap pusulası verilir. Ücret, uygulanması gereken asgari ücretin altında olamaz. Fazla çalışma ve diğer kanuni alacaklar bu tutara kendiliğinden dâhil sayılmaz.

### 5. Çalışma Süresi

Haftalık normal çalışma süresi [Haftalık çalışma süresi (saat)] saattir; kanuni üst sınır olan kırk beş saati ve işin niteliğine göre uygulanabilecek daha düşük sınırları aşamaz. Günlük süreler, ara dinlenmeleri, hafta tatili ve gece çalışması mevzuata uygun düzenlenir.

Kanuni denkleştirme hükümleri saklı kalmak üzere, haftalık kırk beş saati aşan fazla çalışmanın saat ücreti yüzde elli zamlı ödenir. Kararlaştırılan haftalık süre kırk beş saatin altındaysa bu süreyi aşan ve kırk beş saate kadar olan fazla sürelerle çalışma yüzde yirmi beş zamlı ödenir. Zamlı ücret yerine serbest zaman kullanımı Çalışan'ın talebine bağlıdır. Fazla çalışmada kanunen gerekli onay alınır ve yıllık iki yüz yetmiş saat sınırına uyulur.

### 6. Çalışma Yeri

Çalışma şekli: [Çalışma şekli].

Çalışma adresi: [Çalışma adresi]

Çalışma koşullarında esaslı değişiklikler İşveren tarafından yazılı olarak bildirilir. Çalışan'ın altı iş günü içinde yazılı kabul etmediği esaslı değişiklik kendisini bağlamaz. Bu hüküm işyeri, görev ve ücret değişikliklerinde de uygulanır.

Çalışma şekli uzaktan veya hibrit ise işin yapılma şekli, uzaktan çalışılacak gün ve yerler, İşveren'in sağladığı ekipman ile bunların korunmasına ilişkin yükümlülükler, işe ilişkin giderlerin karşılanması ve İşveren'in Çalışan'la iletişim kurma yolu, taraflarca imzalanan ve bu sözleşmenin parçası olan bir ekte yazılı olarak belirlenir. İşveren, uzaktan çalışmada iş sağlığı ve güvenliği önlemleri konusunda Çalışan'ı bilgilendirir, gerekli eğitimi verir, sağlık gözetimini sağlar ve sağladığı ekipmanla ilgili güvenlik tedbirlerini alır. Çalışan, salt uzaktan çalışması nedeniyle emsal çalışandan farklı işleme tabi tutulmaz.

### 7. Yıllık İzin

Taraflar yıllık ücretli izin süresini [Yıllık toplam izin (gün, isteğe bağlı)] gün olarak kararlaştırmıştır. Bu süre, Çalışan'ın kıdemi, yaşı ve yaptığı işe göre uygulanması gereken kanuni asgari süreden az olamaz; kanuni asgari süre daha yüksekse o süre uygulanır. Yıllık ücretli izin hakkından vazgeçilemez. İznin kullanımı kanuni usullere göre planlanır.

**Yıllık toplam izin (gün, isteğe bağlı) boşsa:**

Çalışan, yıllık ücretli izne kanuni hak kazanma koşulları gerçekleştiğinde hak kazanır. İzin süresi, kıdem, yaş ve işin niteliğine göre uygulanması gereken kanuni asgari süreden az olamaz. Yıllık ücretli izin hakkından vazgeçilemez. İznin kullanımı kanuni usullere göre planlanır.

### 8. Gizlilik

Çalışan, görevi sırasında öğrendiği ve korunmaya değer gizli bilgileri işin gereği dışında kullanmaz veya açıklamaz. İş ilişkisi sonrasında sır saklama yükümlülüğü, İşveren'in haklı menfaatinin korunması için gerekli olduğu ölçüde devam eder.

Kanuni bildirimler, yetkili mercilere hukuka uygun açıklamalar ve Çalışan'ın haklarını kullanması bu yükümlülükle engellenemez. Kişisel verilerin işlenmesi ve korunmasında ilgili mevzuata uyulur; bu hüküm tek başına açık rıza veya rekabet yasağı oluşturmaz.

### 9. Fesih

Belirsiz süreli sözleşmenin olağan feshinde kıdeme göre kanuni asgari bildirim süreleri uygulanır. Haklı nedenle derhal fesih hakları saklıdır. İşveren'in feshi, uygulanabilir iş güvencesi hükümleri ile kanuni sebep ve usul koşullarına tabidir; yalnızca bildirim süresine uymak bu koşulları ortadan kaldırmaz. Doğmuş ücret, izin ve tazminat hakları kanuni koşullarına göre ödenir.

### 10. Özel Şartlar

_**Özel şartlar** boş bırakılırsa bu madde belgeye hiç girmez._

[Özel şartlar]

### 11. Son Hükümler

İşbu sözleşme iki nüsha olarak düzenlenmiş, taraflarca okunarak imzalanmış ve her iki tarafa birer imzalı nüsha verilmiştir. Sözleşmeden doğan uyuşmazlıklarda Türk hukuku ve yürürlükteki iş mevzuatı uygulanır.

---

_Bu dosya bir sözleşme taslağının metnini gösterir; hukuki görüş veya geçerlilik garantisi değildir. Önerilen değişiklikler taslak metindir ve avukat teyidi gerektirir._

# Haklı nedenle derhal fesih bildirimi (taslak)

İşçinin, İş Kanunu m.24'e dayanarak iş sözleşmesini bildirim süresi beklemeden sona erdirdiği bildirim.

> **BU BELGE ÜRÜNDE YOKTUR.** Elle yazılmış bir taslaktır, üretilmez ve
> `npm run export:templates` tarafından güncellenmez. Şablon registry'sine
> (`src/lib/contracts/templates/`) eklenmesine karar verilirse bu dosya kaynak metin olur.
> Kaynak: denetim raporunun 15. öncelik maddesi.

## Neden ayrı bir belge

Mevcut istifa dilekçesi yalnızca **sebepsiz istifa** üretiyor. Çalışanın İş Kanunu m.24 kapsamında haklı bir nedeni varsa ve bu nedeni belirtmeden istifa ederse **kıdem tazminatı hakkını kaybeder** — ürünün kullanıcısına doğrudan para kaybettirebileceği tek yer bu. İki belge birbirinin yerine geçmez ve karıştırılmamalıdır:

| | İstifa dilekçesi | Haklı nedenle fesih bildirimi |
| --- | --- | --- |
| Dayanak | İş K. m.17 (bildirimli fesih) | İş K. m.24 (haklı nedenle derhal fesih) |
| Bildirim süresi | İşletilir | İşletilmez, fesih derhal sonuç doğurur |
| Kıdem tazminatı | Doğmaz | Şartları varsa doğar |
| İhbar tazminatı | Uyulmazsa çalışan borçlu olur | Taraflardan hiçbiri talep edemez |
| Nedenin yazılması | Gerekmez | **Zorunlu** — belgede yazılı neden sonradan genişletilemez |

## Doldurulacak bilgiler

| Alan | Etiket | Tip | Zorunlu |
| --- | --- | --- | --- |
| `employeeName` | Çalışan ad soyad | text | evet |
| `employeeId` | T.C. kimlik no | text | evet |
| `employerName` | İşveren unvanı | text | evet |
| `employerAddress` | İşveren adresi (tebligat) | textarea | evet |
| `position` | Pozisyon | text | evet |
| `employmentStartDate` | İşe başlama tarihi | date | evet |
| `terminationReason` | Fesih nedeni (olaylar ve tarihleriyle) | textarea | evet |
| `reasonLearnedDate` | Nedenin öğrenildiği tarih | date | hayır |
| `terminationDate` | Fesih tarihi | date | evet |
| `outstandingClaims` | Talep edilen alacaklar | textarea | hayır |

## Dilekçe metni

### 1. Taraflar

Çalışan: [Çalışan ad soyad]
T.C. Kimlik No: [T.C. kimlik no]

İşveren: [İşveren unvanı]
Adres: [İşveren adresi (tebligat)]

### 2. İş İlişkisi

[İşveren unvanı] nezdinde [İşe başlama tarihi] tarihinden bu yana [Pozisyon] pozisyonunda çalışmaktayım.

### 3. Fesih Nedeni

İş sözleşmemi aşağıda açıkladığım neden veya nedenlerle feshediyorum:

[Fesih nedeni (olaylar ve tarihleriyle)]

Bu durumu [Nedenin öğrenildiği tarih] tarihinde öğrendim.

### 4. Fesih Beyanı

Yukarıda açıkladığım neden, 4857 sayılı İş Kanunu m.24 anlamında haklı neden oluşturduğundan, iş sözleşmemi [Fesih tarihi] tarihi itibarıyla **bildirim süresi beklemeksizin derhal** feshediyorum.

İşbu fesih, kendi isteğimle ayrılma (istifa) niteliğinde değildir.

### 5. Talepler

Kıdem tazminatımın, tahakkuk etmiş ücretimin, kullanılmayan yıllık izin ücretimin ve varsa diğer alacaklarımın yasal süresi içinde ödenmesini talep ederim.

[Talep edilen alacaklar]

İşbu bildirim, doğmuş ve doğacak yasal haklarımdan feragat ettiğim anlamına gelmez; bir ibraname veya sulh anlaşması niteliğinde değildir.

### 6. Teslim

İşbu bildirim iki nüsha olarak düzenlenmiştir. Bir nüshası işverene teslim edilmiş, imzalı ve kayıt tarihli diğer nüshası tarafımda kalmıştır.

## Uygulama notları

Bu notlar belgeye girmez; formu dolduran kullanıcıya gösterilmesi gereken bilgilerdir.

- **Süre sınırı.** İş Kanunu m.26 uyarınca, ahlak ve iyi niyet kurallarına uymayan hâllere (m.24/II) dayanan fesih hakkı, olayın öğrenilmesinden itibaren **altı iş günü** ve her hâlde olayın gerçekleşmesinden itibaren **bir yıl** içinde kullanılmalıdır. Bu süre geçerse haklı nedenle fesih hakkı düşer ve belge amacına ulaşmaz. `reasonLearnedDate` alanı bu yüzden var; form bu tarihten altı iş günü geçtiyse uyarmalıdır.
- **Neden sonradan genişletilemez.** Belgede yazılan fesih nedeni, uyuşmazlıkta esas alınan nedendir. Bu yüzden alan serbest metin ve zorunlu; olayların tarihleriyle birlikte yazılması gerekir.
- **İhbar tazminatı.** Haklı nedenle derhal fesihte bildirim süresi işletilmez; buna karşılık işçi ihbar tazminatına da hak kazanmaz. İhbar tazminatı yalnızca karşı tarafın bildirim süresine uymaması hâlinde gündeme gelir.
- **Kıdem tazminatı kendiliğinden doğmaz.** m.24'e dayanan fesih kıdem tazminatı hakkını korur, ancak tazminatın şartları (özellikle en az bir yıllık kıdem) ayrıca aranır.
- **İspat.** Belgenin işverene teslim edildiğinin kayıt tarihiyle belgelenmesi, iş uyuşmazlığında fiilen en çok işe yarayan unsurdur. İşveren imzalamaktan kaçınırsa noter aracılığıyla gönderilmesi önerilir.

---

_Bu dosya bir taslak metindir; hukuki görüş veya geçerlilik garantisi değildir. Haklı nedenin varlığı olaya özgü bir değerlendirme gerektirir ve avukat teyidi olmadan kullanılmamalıdır._

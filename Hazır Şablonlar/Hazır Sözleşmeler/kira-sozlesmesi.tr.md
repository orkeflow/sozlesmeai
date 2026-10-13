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

> İşbu sözleşmenin konusu, aşağıda adresi ve niteliği belirtilen taşınmazın Kiraya Veren tarafından Kiracı'ya kiralanmasıdır.
>
> Taşınmazın adresi: {{propertyAddress}}
> Taşınmazın niteliği: {{propertyType}}
> Kullanım amacı: {{usagePurpose}}
>
> Kiracı, taşınmazı yukarıda belirtilen kullanım amacına uygun olarak kullanır; kullanım amacını Kiraya Veren'in yazılı rızası olmadan değiştiremez.

**Gerekçe** — Still valid from 2026-09-18 (priority `orta`). The shipped sentence "Kiracı, taşınmazı sözleşmede öngörülen kullanım amacı dışında kullanamaz" refers to a purpose the document never states — no field or sentence records it — so the obligation it imposes cannot be applied. The `rent` article meanwhile says the contract "konut ve çatılı işyeri kiraları için düzenlenmiştir" without recording which of the two it is.

Option A (this text): two new template fields, no migration (the `subject` key exists).
- `propertyType`: required select — `konut` / `çatılı işyeri`. Not "diğer": the template's `deposit`, `term` and `payment` articles state TBK 339 ff. rules (TBK 342, 346, 347 — verified 2026-10-14) that apply only to these two categories.
- `usagePurpose`: required text.
Both need labels in `messages/tr.json` (`items.rental.fields.*`).

TBK 339 (verified 2026-10-14) also excludes immovables dedicated by nature to temporary use and let for six months or less. A one-line form hint, not contract text, is enough for that.

Option B, if no field is added — an existing-article copy edit only. Replace the last sentence with:
"Kiracı, taşınmazı konut veya çatılı işyeri olarak kiralama amacına uygun kullanır; kullanım amacını Kiraya Veren'in yazılı rızası olmadan değiştiremez."
It removes the dangling reference but still does not record which category applies.

### 3. Kira Bedeli

Aylık kira bedeli [Aylık kira bedeli (TL)] TL olarak kararlaştırılmıştır. Bu sözleşme konut ve çatılı işyeri kiraları için düzenlenmiştir.

Yenilenen kira dönemlerinin bedeli hakkında yapılacak anlaşmalar, bir önceki kira yılının tüketici fiyat endeksindeki on iki aylık ortalamalara göre değişim oranı sınırına tabidir. Bu oran kendiliğinden uygulanacak bir artış taahhüdü değildir. Artış konusunda anlaşma yoksa bedelin belirlenmesinde kanuni hükümler uygulanır. Beş yılı aşan veya beş yıldan sonra yenilenen kiralarda hâkim tarafından bedel belirlenmesine ilişkin hükümler saklıdır.

### 4. Depozito

_**Depozito (TL)** boş bırakılırsa bu madde belgeye hiç girmez._

Kararlaştırılan güvence tutarı [Depozito (TL)] TL'dir ve üç aylık kira bedelini aşamaz. Kiracı bu parayı, Kiraya Veren'in onayı olmadan çekilemeyecek şekilde bankada vadeli bir tasarruf hesabına yatırır.

Banka güvenceyi ancak tarafların birlikte rızası, kesinleşmiş icra takibi veya kesinleşmiş mahkeme kararı üzerine geri verir. Kiraya Veren, sözleşmenin sona ermesini izleyen üç ay içinde sözleşmeyle ilgili dava açtığını veya icra ya da iflas takibine başladığını bankaya yazılı bildirmemişse banka Kiracı'nın talebi üzerine güvenceyi iade eder. Kiraya Veren güvenceyi tek taraflı olarak mahsup edemez.

### 5. Süre

Kira süresi [Kira başlangıç tarihi] tarihinde başlar ve [Sözleşme süresi (ay)] ay devam eder. Kiracı, sürenin bitiminden en az on beş gün önce yazılı fesih bildiriminde bulunmazsa sözleşme aynı koşullarla bir yıl uzar; kira bedelinin belirlenmesine ilişkin kanuni hükümler saklıdır.

Kiraya Veren yalnızca sözleşme süresinin dolmasına dayanarak sözleşmeyi sona erdiremez. On yıllık uzama süresinden sonra, bu süreyi izleyen her uzama yılının bitiminden en az üç ay önce bildirimde bulunarak sona erdirme hakkı ve kanunda öngörülen diğer fesih ve tahliye sebepleri saklıdır.

### 6. Ödeme

Kira bedeli her ayın [Ödeme günü (ayın kaçı)]. günü [Ödeme yöntemi] yoluyla Kiraya Veren'e ödenir. Kira ödemeleri banka veya PTT tarafından düzenlenen belgelerle tevsik edilir; ödeme açıklamasında kiralanan taşınmaz ve ilgili kira dönemi belirtilir.

Gecikme hâlinde kanunen uygulanabilecek temerrüt faizi talep edilebilir. Geç ödeme nedeniyle ceza koşulu uygulanmaz ve sonraki dönemlerin kira bedelleri kendiliğinden muaccel olmaz.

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

---

_Bu dosya bir sözleşme taslağının metnini gösterir; hukuki görüş veya geçerlilik garantisi değildir. Önerilen değişiklikler taslak metindir ve avukat teyidi gerektirir._

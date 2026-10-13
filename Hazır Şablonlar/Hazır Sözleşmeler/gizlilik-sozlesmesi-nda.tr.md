# Gizlilik sözleşmesi (NDA)

Paylaşılan ticari bilginin kapsamını, saklama yükümlülüğünü ve süresini belirler.

> Bu dosya ÜRETİLİR — elle düzenlemeyin. Yenilemek için: `npm run export:templates`
> Kaynak: `src/lib/contracts/templates/nda.ts`
> `nda` · `nda` · v2 · Gizlilik

## Doldurulacak bilgiler

| Alan | Etiket | Tip | Grup | Zorunlu | Varsayılan |
| --- | --- | --- | --- | --- | --- |
| `disclosingParty` | Açıklayan taraf ad / unvan | text | Taraflar | evet | — |
| `disclosingPartyId` | Açıklayan taraf kimlik / vergi no | text | Taraflar | evet | — |
| `receivingParty` | Alan taraf ad / unvan | text | Taraflar | evet | — |
| `receivingPartyId` | Alan taraf kimlik / vergi no | text | Taraflar | evet | — |
| `purpose` | Paylaşım amacı | textarea | Sözleşmenin konusu | evet | — |
| `confidentialScope` | Gizli bilginin kapsamı | textarea | Sözleşmenin konusu | hayır | — |
| `effectiveDate` | Yürürlük tarihi | date | Süre ve tarihler | evet | — |
| `durationYears` | Gizlilik süresi (yıl) | number | Süre ve tarihler | evet | `3` |

## Sözleşme metni

### 1. Taraflar

Açıklayan Taraf: [Açıklayan taraf ad / unvan]
T.C. Kimlik / Vergi No: [Açıklayan taraf kimlik / vergi no]

Alan Taraf: [Alan taraf ad / unvan]
T.C. Kimlik / Vergi No: [Alan taraf kimlik / vergi no]

### 2. Gizli Bilgi

Gizli bilgi, Açıklayan Taraf'ın Alan Taraf'a yazılı, sözlü veya elektronik olarak aktardığı, kamuya açık olmayan her türlü bilgidir.

Kapsam: [Gizli bilginin kapsamı]

Bilginin gizli olduğunun ayrıca işaretlenmemiş olması, onu bu sözleşmenin kapsamı dışına çıkarmaz.

**Gizli bilginin kapsamı boşsa:**

Gizli bilgi, belirtilen paylaşım amacı kapsamında Açıklayan Taraf tarafından aktarılan, niteliği veya paylaşım koşulları gereği gizli olduğu makul olarak anlaşılabilen, kamuya açık olmayan ticari, teknik veya mali bilgidir. Sırf bir bilginin paylaşılmış olması, onu bu tanımın ve istisnaların dışında da gizli hâle getirmez.

### 3. Yükümlülükler

Alan Taraf, gizli bilgiyi yalnızca şu amaçla kullanır: [Paylaşım amacı]

Alan Taraf gizli bilgiyi üçüncü kişilerle paylaşamaz; yalnızca bu amaç için bilmesi gereken çalışanlarına ve danışmanlarına uygun gizlilik yükümlülüğü altında aktarabilir. Alan Taraf bilgiyi, makul güvenlik tedbirleri ve kendi benzer gizli bilgilerine gösterdiği özenden az olmayan bir özenle korur. Yetkisiz erişim veya açıklamayı öğrendiğinde diğer tarafı gecikmeksizin bilgilendirir ve zararın azaltılması için gerekli tedbirleri alır.

Kişisel veri paylaşımı varsa taraflar ilgili işleme ve aktarım şartlarını ayrıca sağlar. Bu sözleşmenin imzalanması, ilgili kişinin açık rızası, aydınlatma metni veya yurt dışına aktarım güvencesi yerine geçmez.

### 4. Süre

Sözleşme [Yürürlük tarihi] tarihinde yürürlüğe girer. Gizlilik yükümlülüğü, bilginin paylaşıldığı tarihten itibaren [Gizlilik süresi (yıl)] yıl boyunca devam eder ve tarafların ticari ilişkisinin sona ermesi bu süreyi kısaltmaz.

**Önerilen değişiklik**

> Sözleşme {{effectiveDate}} tarihinde yürürlüğe girer. Gizlilik yükümlülüğü, bilginin paylaşıldığı tarihten itibaren {{durationYears}} yıl boyunca devam eder ve tarafların ticari ilişkisinin sona ermesi bu süreyi kısaltmaz. Bu sürenin dolması, ticari sırların ve kişisel verilerin kanundan doğan korumasını sona erdirmez.

**Gerekçe** — Still valid from 2026-09-18, reworded (priority `düşük`); an existing-article edit.

A fixed contractual period can be read as the end of all protection. The added sentence says only that the contract does not shorten protection that comes from statute. It names no statute: the trade-secret provisions (TTK, TCK) were not verified in this run, so no number is printed. The 2026-09-18 wording ("ilgili mevzuat uyarınca devam eder") asserted a continuing protection without a verified source.

### 5. İstisnalar

Aşağıdaki bilgiler gizli bilgi sayılmaz: paylaşım öncesinde Alan Taraf'ın hukuka uygun biçimde bildiği ve gizlilik yükümlülüğü taşımadığı bilgiler; paylaşıldığı anda kamuya açık olan bilgiler; Alan Taraf'ın kusuru olmaksızın kamuya açık hâle gelen bilgiler; gizlilik yükümlülüğü altında olmayan üçüncü kişiden hukuka uygun edinilen bilgiler; gizli bilgiden bağımsız geliştirilen bilgiler. Alan Taraf dayandığı istisnayı gösteren kayıtları saklar.

Hukuken zorunlu açıklamalar veya hakların kullanılması için kanunen izin verilen açıklamalar ihlal sayılmaz. Alan Taraf, bildirim hukuken yasaklanmamışsa Açıklayan Taraf'ı mümkünse önceden bilgilendirir ve açıklamayı hukuken gerekli kapsamla sınırlar.

### 6. Aykırılık ve Sonuçları

Gizlilik yükümlülüğünün ihlali hâlinde Açıklayan Taraf, kanuni koşullar çerçevesinde ihlalin durdurulmasını, uygun geçici hukuki korumayı ve zararının giderilmesini talep edebilir. Bu sözleşme kendiliğinden cezai şart veya götürü tazminat oluşturmaz.

Paylaşım amacı sona erdiğinde veya Açıklayan Taraf yazılı olarak istediğinde, Alan Taraf gizli bilgileri makul sürede iade eder veya güvenli biçimde siler ve yapılan işlemi yazılı olarak bildirir. Kanuni saklama yükümlülüğü veya bir hakkın korunması için gerekli kayıtlar, yalnızca bu gerekçeyle sınırlı erişim altında tutulur. Olağan yedeklerdeki kopyalar normal silme döngüsüne kadar kullanıma kapalı tutulur; bu istisna kişisel veriler için kanuni silme sürelerini uzatmaz. Elde kalan kayıtların gizliliği kararlaştırılan süre boyunca korunur; kanuni yükümlülükler ayrıca devam eder.

Bu sözleşme ayrıca bir ticari ilişki veya fikrî hak devri kurmaz. Yalnızca belirtilen amaç için izin verilen bilgi kullanımını düzenler; bunun dışında lisans veya kullanım hakkı vermez.

### 7. Son Hükümler

İşbu sözleşme iki nüsha olarak düzenlenmiş, taraflarca okunarak imzalanmış ve her iki tarafa birer nüsha verilmiştir. Sözleşmeden doğan uyuşmazlıklarda Türk hukuku uygulanır.

## Eklenmesi önerilen maddeler

### `mutual`

**Önerilen değişiklik**

> Bu sözleşme karşılıklıdır. Taraflardan her biri, diğerine aktardığı bilgiler bakımından Açıklayan Taraf, kendisine aktarılan bilgiler bakımından Alan Taraf sayılır ve bu sözleşmedeki yükümlülükler her iki taraf için de aynen geçerlidir.

**Gerekçe** — Still valid from 2026-09-18, priority `ürün kararı`. It is a new article and needs all three of:
- a new key `mutual` in `contract_types.section_keys` (migration);
- a new field;
- a small code change, because `omitWhenEmpty` cannot test a select value — a one-way/mutual choice needs either an empty-able field or value-based omission in `render.ts`.

The template prints a one-way NDA only, while the AI path already collects `mutual` and `contractDraftingRules('nda')` applies the obligations to both sides when asked.

No legal defect today: a one-way NDA is a valid choice. This is a coverage gap, not a misleading clause.

---

_Bu dosya bir sözleşme taslağının metnini gösterir; hukuki görüş veya geçerlilik garantisi değildir. Önerilen değişiklikler taslak metindir ve avukat teyidi gerektirir._

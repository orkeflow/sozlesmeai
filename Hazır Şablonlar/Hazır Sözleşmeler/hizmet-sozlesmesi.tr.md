# Hizmet sözleşmesi

Bağımsız hizmet sunumunun kapsamını, bedelini, ödeme planını ve tarafların sorumluluğunu düzenler.

> Bu dosya ÜRETİLİR — elle düzenlemeyin. Yenilemek için: `npm run export:templates`
> Kaynak: `src/lib/contracts/templates/service.ts`
> `service` · `service` · v2 · Hizmet

## Doldurulacak bilgiler

| Alan | Etiket | Tip | Grup | Zorunlu | Varsayılan |
| --- | --- | --- | --- | --- | --- |
| `providerName` | Hizmet veren ad soyad / unvan | text | Taraflar | evet | — |
| `providerId` | Hizmet veren kimlik / vergi no | text | Taraflar | evet | — |
| `clientName` | Hizmet alan ad soyad / unvan | text | Taraflar | evet | — |
| `clientId` | Hizmet alan kimlik / vergi no | text | Taraflar | evet | — |
| `serviceScope` | Hizmetin kapsamı | textarea | Sözleşmenin konusu | evet | — |
| `feeAmount` | Hizmet bedeli (TL) | number | Bedel ve ödeme | evet | — |
| `paymentSchedule` | Ödeme planı (seçenekler: aylık, aşamaya bağlı, teslimde) | select | Bedel ve ödeme | evet | `monthly` |
| `startDate` | Başlangıç tarihi | date | Süre ve tarihler | evet | — |
| `endDate` | Bitiş tarihi | date | Süre ve tarihler | hayır | — |

## Sözleşme metni

### 1. Taraflar

Hizmet Veren: [Hizmet veren ad soyad / unvan]
T.C. Kimlik / Vergi No: [Hizmet veren kimlik / vergi no]

Hizmet Alan: [Hizmet alan ad soyad / unvan]
T.C. Kimlik / Vergi No: [Hizmet alan kimlik / vergi no]

### 2. Hizmetin Konusu

Hizmet Veren, Hizmet Alan'a aşağıda tanımlanan hizmeti sunmayı taahhüt eder.

[Hizmetin kapsamı]

Kapsam dışındaki taleplerin kapsamı, bedeli ve süreye etkisi tarafların yazılı mutabakatıyla belirlenir.

Bu şablon bağımsız hizmet sunumu için hazırlanmıştır. İlişkinin hukuki niteliği, bu adlandırmadan değil fiilî çalışma koşullarından belirlenir; işçi-işveren ilişkisi varsa iş mevzuatının emredici hükümleri uygulanır.

### 3. Bedel ve Ödeme

Hizmet bedeli [Hizmet bedeli (TL)] TL olarak kararlaştırılmıştır. Ödeme planı: [Ödeme planı].

Ödeme vadesi kararlaştırılan plana göre belirlenir. Planın açıklamadığı vade, vergi ve gider koşulları ayrıca yazılı olarak netleştirilir. Temerrüt hâlinde kanuni koşullara göre faiz ve diğer haklar talep edilebilir. Hizmeti askıya alma veya sona erdirme, uygulanabilir bildirim ve süre verme koşullarına tabidir; faturanın düzenlenmesi tek başına otomatik askıya alma hakkı doğurmaz.

**Önerilen değişiklik**

> Hizmet bedeli {{feeBasis}} {{feeAmount}} TL olarak kararlaştırılmıştır ({{vatStatus}}). Ödeme planı: {{paymentSchedule}}.
>
> Ödeme vadesi kararlaştırılan plana göre belirlenir. Planın açıklamadığı vade ve gider koşulları ayrıca yazılı olarak netleştirilir. Temerrüt hâlinde kanuni koşullara göre faiz ve diğer haklar talep edilebilir. Hizmeti askıya alma veya sona erdirme, uygulanabilir bildirim ve süre verme koşullarına tabidir; faturanın düzenlenmesi tek başına otomatik askıya alma hakkı doğurmaz.

**Gerekçe** — Still valid from 2026-09-18, narrowed (priority `orta`). Template article edit plus two new fields; **no migration**.

The shipped first sentence ("Hizmet bedeli 120000 TL olarak kararlaştırılmıştır. Ödeme planı: aylık.") leaves two things open:
- **whether the amount is per month or the total**. With the `monthly` option it can be read either way — a payment dispute written into the document;
- **whether VAT is included**. The shipped text defers this to "ayrıca yazılı olarak netleştirilir", so the signed document has no answer.

Two new required selects, with labels in `messages/tr.json`:
- `feeBasis`: `toplam` / `aylık`;
- `vatStatus`: `KDV dahil` / `KDV hariç`.
The second paragraph is the shipped text with "vergi" dropped from the deferral list, since the VAT point is now answered.

No legal rule is cited or stated. The 2026-09-18 additions are not carried over:
- the invoice/receipt and withholding sentence — tax mechanics. Mali müşavir konusu, and the AI rules forbid inventing tax terms;
- the 15-day suspension right — an invented term (`contractDraftingRules` COMMON).

### 4. Süre

Sözleşme [Başlangıç tarihi] tarihinde başlar ve [Bitiş tarihi] tarihinde sona erer. Tarafların yazılı mutabakatı ile süre uzatılabilir.

**Bitiş tarihi boşsa:**

Sözleşme [Başlangıç tarihi] tarihinde başlar. Bitiş tarihi kararlaştırılmadığından ilişki belirsiz süreli olarak düzenlenmiştir. Sona erdirme koşulları fesih maddesine ve ilişkinin niteliğine göre uygulanacak kanuni hükümlere tabidir.

### 5. Fesih

Sözleşmenin sona erdirilmesinde ilişkinin niteliğine göre uygulanacak kanuni hükümler esas alınır. İhlal hâlinde kanunen gerekli bildirim ve süre verme koşulları yerine getirilir.

Sona erme tarihinde yapılan iş, teslimler, ödenen avanslar ve doğmuş alacaklar hesaplaşmaya konu edilir. İlişki eser sözleşmesi niteliğindeyse, iş sahibinin eser tamamlanmadan feshi hâlinde yapılan kısmın karşılığı ve yüklenicinin zararlarının giderilmesine ilişkin hükümler; vekâlet niteliğindeyse uygun olmayan zamanda sona erdirmenin sonuçları saklıdır.

### 6. Sorumluluk

Hizmet Veren, hizmeti mesleki özenle sunar. Hizmet Alan gerekli bilgi, belge ve erişimleri zamanında sağlar. Eksiklikler ve bunların işe etkisi yazılı olarak bildirilir; sorumluluk tarafların kusuru, zararla nedensellik bağı ve uygulanacak kanuni hükümler dikkate alınarak belirlenir.

Bu sözleşme kendiliğinden bir sorumluluk tavanı oluşturmaz. Ayrıca kararlaştırılacak bir sınır, kast veya ağır kusurdan doğan sorumluluğu ve kanunen sınırlandırılması yasaklanan sorumlulukları kapsayamaz.

Hizmet sırasında öğrenilen korunmaya değer gizli bilgiler amaç dışında kullanılmaz veya hukuki bir gerekçe olmadan açıklanmaz. Kişisel veriler yalnızca uygulanabilir işleme şartları ve güvenlik tedbirleri çerçevesinde işlenir. Bir eser ortaya çıkarsa bedelin ödenmesi tek başına tüm fikrî hakların devri sayılmaz; mali hak devri veya kullanım izni yazılı olarak ve konu olan haklar ayrı ayrı belirtilerek düzenlenir.

### 7. Son Hükümler

İşbu sözleşme iki nüsha olarak düzenlenmiş, taraflarca okunarak imzalanmış ve her iki tarafa birer nüsha verilmiştir. Sözleşmeden doğan uyuşmazlıklarda Türk hukuku uygulanır.

## Eklenmesi önerilen maddeler

### `intellectual_property`

**Önerilen değişiklik**

> Hizmet kapsamında meydana getirilen ve eser niteliği taşıyan ürünler üzerindeki mali haklardan aşağıda ayrı ayrı sayılanlar, hizmet bedelinin tamamının ödenmesiyle Hizmet Alan'a devredilir: {{ipRightsTransferred}}
>
> Devrin süresi ve yer bakımından kapsamı: {{ipTransferScope}}
>
> Hizmet Veren'in eser sahipliğinden doğan manevi hakları saklıdır. Hizmet Veren'in hizmetten önce sahip olduğu araç, kütüphane ve yöntemler üzerindeki hakları kendisinde kalır; Hizmet Alan'a bunlar bakımından yalnızca teslim edilen işi kullanabilmesi için gerekli ölçüde kullanma izni verilir.

**Gerekçe** — Still valid from 2026-09-18, priority `ürün kararı`. It is a **new article**: `intellectual_property` must be added to `contract_types.section_keys` ('service') in a migration (precedent `20260914120000_template_final_provisions_section_key.sql`), plus two fields with `omitWhenEmpty: "ipRightsTransferred"`.

The shipped `liability` article already says, correctly, that paying the fee does not by itself transfer all IP rights, and that a transfer must be in writing with the rights listed separately (FSEK 52, verified 2026-10-14). But the template gives the user no place to make that transfer. There is also no `special_terms` article in `service`. So a customer who wants the rights to the work cannot get a compliant transfer from the template without editing it by hand.

The 2026-09-18 text listed five economic rights and "süresiz … yer bakımından sınırlama olmaksızın". That list and the moral-rights carve-out rest on FSEK provisions **not verified in this run** (FSEK 14–17, 21–25, 48). This version therefore lists nothing itself and makes the user name the rights, which is what FSEK 52 requires.

Before shipping, verify FSEK 48 (transfer, time and place limits) and decide whether the field is free text or a multi-select of the FSEK rights. Avukat teyidi gerekir.

---

_Bu dosya bir sözleşme taslağının metnini gösterir; hukuki görüş veya geçerlilik garantisi değildir. Önerilen değişiklikler taslak metindir ve avukat teyidi gerektirir._

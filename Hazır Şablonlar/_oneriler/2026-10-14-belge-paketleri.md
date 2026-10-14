# Belge paketleri — hukuk okuması ve metin önerisi (2026-10-14)

Mode: `audit`-style copy review (proposal only). Branch `feat/document-packs`.
No template, message, prompt or migration was edited in this run.

## 0. Status

Complete: §1 inputs · §2 statute verification · §3 answers Q1–Q4 · §4 copy proposals · §5 risks and owner decisions.

## 1. Inputs read (this run)

`docs/credits-pricing-design.md` (2026-10-13; superseded where it says credits, 12-month expiry,
"no refund once a credit is used"), `docs/billing.md`, `docs/privacy-retention-ux.md`,
`docs/account-closure.md`, `docs/trust-claims.md`,
`supabase/migrations/20261014120000_document_packs.sql` (header + `record_pack_refund`,
`spend_pack_document`, purge rules), `src/components/legal/documents.ts`, the `messages/tr.json`
keys listed per section below, `src/app/llms.txt/route.ts`.

Facts from the migration that the copy below relies on:

- `spend_pack_document` spends from the **oldest paid pack** (`order by paid_at`) and requires an
  unconsumed `pdf_payment_consents` row for the same contract and user (ref
  `pack:<pack>:<contract>`). The spend writes a `contract_payments` row with `pack_id`.
- `record_pack_refund(full = true)` → pack `refunded` **and** every `contract_payments` row with
  that `pack_id` → `refunded` (those PDF rights close). `full = false` (Lemon Squeezy partial
  refund) → pack `partially_refunded`; it drops out of the balance (`status = 'paid'` only), the
  spent documents' payment rows stay `paid`.
- The balance is `sum(documents - used)` over `paid` packs of the workspace. Packs belong to the
  **workspace**, not to the buyer.
- Purge: unpaid intent 30 days; paid pack deleted only when no payment row points to it **and**
  3 years have passed since its last event **and** (not `paid` / fully used / owner account
  soft-deleted). A pack with documents left on an open account is never purged.

## 2. Statute verification (2026-10-14, this run)

Source: mevzuat.gov.tr consolidated texts, `MevzuatFihristDetayIframe` (MSY: `MevzuatTur=7&MevzuatNo=20237`;
6502: `MevzuatTur=1&MevzuatNo=6502`), fetched with curl and read verbatim. Quotes below are
from that text.

| Provision | What it says (verbatim where it matters) | Bearing on packs |
| --- | --- | --- |
| MSY 2/1, 4/1-(a),(b),(d) | Applies to distance contracts. "Dijital içerik: … metin gibi dijital şekilde sunulan her türlü veri"; "Hizmet: … mal sağlama dışındaki her türlü tüketici işleminin konusu"; "Mal: … elektronik ortamda kullanılmak üzere hazırlanan … gayri maddi malları". | A pack sold online to a consumer is a distance contract. A PDF generated on request is best read as a service performed electronically (or an intangible good); either way 15/1-(ğ) and (h) are the candidate exceptions. |
| MSY 5/1-(d),(g),(h); 5/2; 5/6 | Pre-contract information must include the total price incl. taxes; the conditions, period and procedure of withdrawal "cayma hakkının olduğu durumlarda"; and "15 inci madde uyarınca cayma hakkının kullanılamadığı durumlarda, tüketicinin cayma hakkından faydalanamayacağına ya da **hangi koşullarda cayma hakkını kaybedeceğine** ilişkin bilgi". The information is "mesafeli sözleşmenin ayrılmaz bir parçası" (5/2). Burden of proof on the seller/provider (5/6). | The pack purchase screen must say, before payment: price incl. VAT, 14-day withdrawal for the pack, and that withdrawal is lost for each document spent with consent. |
| MSY 6/2-(a) | Online: items (a), (d), (g), (h) shown "bir bütün olarak, tüketicinin ödeme yükümlülüğü altına girmesinden hemen önce açık bir şekilde ayrıca". | Decides *where*: immediately before the step that commits to payment (the "Satın al" button in Settings, since checkout is hosted by Lemon Squeezy). |
| MSY 7/1 | Seller/provider must have the consumer **confirm** having received the pre-contract information "kullanılan uzaktan iletişim aracına uygun olarak … Aksi halde sözleşme kurulmamış sayılır." | Basis for a recorded confirmation at pack purchase (Q3). |
| MSY 8/1 | Consumer informed, immediately before confirming the order, that the order means a payment obligation; otherwise not bound. | Button wording on the Lemon Squeezy page; our "Satın al" button leads there. |
| MSY 9/1–2 | "Tüketici, on dört gün içinde herhangi bir gerekçe göstermeksizin ve cezai şart ödemeksizin sözleşmeden cayma hakkına sahiptir." Period starts, for services, "sözleşmenin kurulduğu gün". | The pack's withdrawal period runs from the purchase day — matches the owner's "satın alındığı tarihten itibaren 14 gün". |
| MSY 10/1 | Seller proves the consumer was informed of withdrawal; if not properly informed, the 14 days do not bind, capped at one year after the period ends. | Missing pack-level information extends exposure to 14 days + 1 year. |
| MSY 12/3–4 | On withdrawal from a service contract, "tahsil edilen tüm ödemeleri" refunded within 14 days of the notice; "tüketicinin satın alırken kullandığı ödeme aracına uygun bir şekilde ve tüketiciye herhangi bir masraf veya yükümlülük getirmeden tek seferde". | Zero-use refund = full amount, within 14 days of the request, to the card, in one payment. |
| MSY 15/1 (opening words), (ğ), (h) | "**Taraflarca aksi kararlaştırılmadıkça**, tüketici aşağıdaki sözleşmelerde cayma hakkını kullanamaz: … ğ) Elektronik ortamda anında ifa edilen hizmetler veya tüketiciye anında teslim edilen gayrimaddi mallara ilişkin sözleşmeler. h) Cayma hakkı süresi sona ermeden önce, tüketicinin onayı ile ifasına başlanan hizmetlere ilişkin sözleşmeler." (ı), (j), (k) annulled by Danıştay 10. D. 6/5/2026; (i) repealed 2025. | Central to Q1 (§3). The opening words let the seller grant **more** than the statute. |
| MSY 20/1 | Already `verified 2026-10-14` in `statutes.md` (three-year retention of each transaction's information and documents). | Basis for the existing 3-year period the pack rows reuse. |
| 6502 art. 48/2, 48/4 | Already `verified 2026-10-14`. 48/4 restates 14 days "cezai şart ödemeksizin" and the information burden. | Same as MSY 9/10. |
| 6502 art. 5/1–4, 5/7 | "Haksız şart; tüketiciyle müzakere edilmeden sözleşmeye dâhil edilen ve … dürüstlük kuralına aykırı düşecek biçimde tüketici aleyhine dengesizliğe neden olan sözleşme şartlarıdır." Unfair terms "kesin olarak hükümsüzdür" (5/2); pre-drafted standard terms are deemed not negotiated (5/3); unclear terms are read in the consumer's favour (5/4); no fairness review of "asli edim yükümlülükleri arasındaki" balance or price vs market value, **provided the terms are clear** (5/7). | The pack price itself is outside fairness review (5/7). The refund formula is not the price; it is a consequence term and **is** reviewable under 5/1. Every `/refunds` and Terms sentence is a standard term (5/3) and must be unambiguous (5/4). |

**Not verified in this run, therefore not cited in any proposed text:** Tüketici Sözleşmelerindeki
Haksız Şartlar Hakkında Yönetmelik (RG 17/6/2014, 29033) and its annexed list (fetch attempted,
see §3.1 note); TBK 136 (impossibility) and TBK 77 ff. (unjust enrichment) for the
service-ends case; Lemon Squeezy's own buyer terms and refund mechanics. No proposed text below
prints an article number; the substance is stated in plain words, as `/refunds` already does.

**Rows to add to `docs/legal/statutes.md`** (this run was told to write only this file, so the
notebook is not updated; the next run that touches `statutes.md` copies them, then adds
MSY 7, 9, 12 and 6502 art. 5 to `watchlist.json` and re-snapshots in that commit):
MSY 2/1, 4/1, 6/2, 7/1, 8/1, 9/1–2, 10/1, 12/3–4 and 15/1 opening words; 6502 art. 5/1–7 —
all `verified 2026-10-14`, source as above.

### 2.1 Unfair-terms regulation (read in this run)

Tüketici Sözleşmelerindeki Haksız Şartlar Hakkında Yönetmelik — **original text**, Resmî Gazete
17/6/2014 sayı 29033 (`resmigazete.gov.tr/eskiler/2014/06/20140617-8.htm`), read verbatim.
The consolidated mevzuat.gov.tr text was not located in this run; no amendment is known.
Status for `statutes.md`: `verified 2026-10-14 (original RG text; consolidated not read)`.

- Art. 5/4: the annexed list is deemed unfair, "sınırlayıcı olmayıp örnek niteliğindedir".
- Art. 6/2–3: same as 6502 art. 5/7 and 5/4 (price not reviewable if clear; unclear → consumer's favour).
- EK-1 (1)(ç): "Tüketicinin sözleşmeyi kurmaktan veya ifa etmekten vazgeçmesi hallerinde sözleşmeyi
  düzenleyene tüketicinin kendisine ödediği bedeli muhafaza etme hakkı tanıyan, ancak sözleşmeyi
  düzenleyenin aynı türden davranışları için tüketiciye benzer bir tazminat hakkı tanımayan şartlar"
- EK-1 (1)(e): "… sözleşmeyi düzenleyenin fesih hakkını kullanmasına rağmen, **henüz ifa etmediği
  edimler karşılığında almış olduklarını muhafaza etme hakkı veren şartlar**"
- EK-1 (1)(ğ): "Tüketicinin, sözleşmenin kurulmasından önce fiilen bilgi sahibi olamayacağı sözleşme
  şartlarını, geri dönülemez bir şekilde kabul ettiğini öngören şartlar"
- EK-1 (1)(h): unilateral change of terms "sözleşmede belirtilen haklı bir sebep olmaksızın".

(ç), (e) and (ğ) decide Q1–Q3 below; (h) decides the price-change sentence in Terms `plans.p5`.

## 3. Answers

### Q1 — Is the proportional refund compatible with 6502 / MSY?

**Short answer: yes, if it is framed as a contractual refund that sits on top of the statutory
withdrawal, and if the consumer sees the formula before paying. The arithmetic stays exactly
as the owner decided. One reading needs lawyer confirmation (below); priority `orta`.**

**(a) Which contract carries the withdrawal right.** One right, for the **pack**. The pack is one
distance contract concluded on the purchase day (MSY 4/1-(e)); its withdrawal period runs from
that day for a service (MSY 9/2) — the owner's "satın alındığı tarihten itibaren 14 gün" is the
statutory period. Spending a document is **performance** of that contract, not a new contract:
there is no new order and no new payment, so no new withdrawal right arises per spend. (The
single-document purchase remains a separate distance contract under MSY 15/1-(ğ), as today.)

**(b) When the exception applies.** Not at purchase: a pack is not "anında ifa edilen"
(15/1-(ğ)); its documents may be spent weeks later or never. (One could argue the balance is an
intangible good delivered instantly; this is aggressive and **not relied on**.) The candidate is
**15/1-(h)** — "cayma hakkı süresi sona ermeden önce, tüketicinin onayı ile ifasına başlanan
hizmetler" — and it applies at the **first spend made with the consumer's approval inside the
14 days**. Read literally, (h) excludes the *contract*, not the spent part: after the first approved
spend, the statutory withdrawal from the pack is gone (reading A). The spend checkbox is that
approval, and 5/1-(h) requires that the consumer was told at purchase "hangi koşullarda cayma
hakkını kaybedeceği" — hence Q3.

A second reading (B) treats the pack as severable: each unspent document keeps its statutory
withdrawal until day 14. MSY has no rule on proportional payment for a partly performed service
(unlike EU law), so reading B rests on doctrine, not on text. **Conclusion: A is the textual
reading; B is the risk. Avukat teyidi gerekir.**

**(c) The formula under each reading.**

| | Reading A (textual) | Reading B (severable) |
| --- | --- | --- |
| Zero used, within 14 days | Statutory withdrawal: the whole amount, within 14 days of the request, to the card, in one payment (MSY 12/3–4). The formula gives exactly that. | Same. |
| ≥ 1 used, within 14 days | No statutory withdrawal. The owner's refund is a **contractual extra**; MSY 15/1 opens with "Taraflarca aksi kararlaştırılmadıkça", so a seller may grant more than the statute. Deducting the single price is then a term on a voluntary benefit and cannot breach 9/1's "cezai şart ödemeksizin". | Unspent documents carry statutory withdrawal; the refund for them should be what was paid for them, i.e. the **pack unit price**. Deducting the single price per used document takes back more than that and can be read as a penalty for withdrawing (MSY 9/1, 6502 48/4) or as a retention under EK-1(ç). |
| After 14 days | No refund; rights stay usable without expiry, so nothing is forfeited. | Same. |

Size of the gap between the two formulas (owner's rule vs pack unit price; ₺, VAT incl.):

| Pack | Used | Owner's rule | Pack-unit rule | Gap |
| --- | --- | --- | --- | --- |
| Başlangıç (5 / 1.270) | 1 | 971 | 1.016 | 45 |
| Başlangıç | 3 | 373 | 508 | 135 |
| Başlangıç | 4 | 74 | 254 | 180 |
| Profesyonel (20 / 4.190) | 1 | 3.891 | 3.980,50 | 89,50 |
| Profesyonel | 10 | 1.200 | 2.095 | 895 |
| Profesyonel | 14 | 4 | 1.257 | 1.253 |
| Profesyonel | 15 | 0 | 1.047,50 | 1.047,50 |

(The figures are for this note only; no figure goes on a legal page.)

**(d) Fairness (6502 art. 5).** The pack price is outside review (5/7, clear text). The refund
formula is a consequence term and *is* reviewable. Two facts carry it: the consumer is never
left worse off than if they had bought the used documents singly at the advertised single price,
and the refund is never negative. That is a coherent, non-penal rationale (re-pricing a broken
bundle), and under reading A it is a benefit the statute does not require. What would make it
unfair is **surprise**: a standard term the consumer could not see before paying (EK-1(ğ); 6502
5/3–4). So the formula is written out in `/refunds` and summarised on the purchase step (Q3).

**(e) Two drafting conditions, both needed for reading A to hold:**
1. **Never call the proportional refund "cayma".** Call it "orantılı iade". If the text grants a
   contractual "cayma hakkı" for unspent documents, the statutory withdrawal regime (no penalty,
   full refund of what was paid for that part) arguably attaches to it, and we are back in B.
2. **Fix the deducted price at purchase**: "satın alma tarihinde geçerli tek belge fiyatı". If the
   single price later moves, a formula pointing at "the current price" is a unilateral change of
   a bought contract (EK-1(h)); Terms `plans.p5` already promises price changes do not affect
   paid-for items.

**(f) Closest compliant alternative if the lawyer adopts reading B.** Keep everything — 14 days,
FIFO, closure of unused documents on refund, floor at zero — and change only the deduction to
the **pack's own unit price** ("paket bedelinin paketteki belge adedine bölünmesiyle bulunan
birim bedel"). Do not adopt this unless the lawyer says B; it is a business decision with a cost
(table above).

**(g) The owner's checkbox semantics.** The owner described the spend checkbox as "o belge için
cayma hakkının sona ermesi". Under reading A that understates what happens (the whole pack's
statutory right ends at the first approved spend) and, read with 6502 5/4 (unclear → consumer's
favour), it invites reading B. The proposal in Q4 keeps the owner's structure (immediate delivery
+ end of withdrawal) but states the pack-level effect once, consistently with `/refunds`.

**(h) Facts the operator must keep in mind.**
- `record_pack_refund` treats **any** Lemon Squeezy partial refund on a pack as "close every
  unused document". That is right for the proportional refund and wrong for anything else: a
  goodwill or technical-error refund of one document's value would silently close the rest.
  The only partial refund the operator may issue on a pack is the proportional one. (Code note,
  not copy; listed in §5.)
- A proportional refund of a few lira (Profesyonel, 14 used → 4 ₺) closes six documents worth
  far more. The consumer must see the amount and the closure **before** it is done: the request
  article below says the amount is told in reply and the refund is made on confirmation.
- "Ödenen paket bedeli" = the amount actually charged (the USD round trip drifts a few kuruş,
  `docs/billing.md`). The proposed wording already uses that.
- Lemon Squeezy is merchant of record, so in law it may be the "satıcı/sağlayıcı" that owes the
  withdrawal (open lawyer question since 2026-09-29). The copy keeps the existing pattern:
  refunds are requested from the operator and made through Lemon Squeezy.

### Q2 — Unexpiring rights: account closure and end of the service

**End of the service, or termination by the operator → refund the unused documents.** EK-1(1)(e)
lists as unfair any term letting the drafter, after terminating, keep "henüz ifa etmediği edimler
karşılığında almış oldukları". Silence would leave the general law to work, but "belge hakları
süresizdir" next to silence is misleading: a reader takes "süresiz" to survive the Service. Here a
correct sentence beats silence. Amount: what was paid for the unused documents — the pack unit
price × unused (this is not a withdrawal, so the single-price deduction has no role). The same
sentence covers Terms `termination.p2` (suspension or termination for breach): the operator keeps
any damages claim under the general law, but the text must not grant retention.

**Closure on the user's request → owner decision; two options.**
- **Option 1 (recommended):** before closing, the operator tells the user how many documents
  are left (the script already prints `unused_documents`) and that closure ends them; inside the
  14 days the proportional refund is offered. After that, closing ends the rights without a
  refund. Risk under EK-1(ç) (the consumer "ifa etmekten vazgeçer", the drafter keeps the price):
  **düşük–orta**, because the consumer chooses it, is told the number first, and can instead keep
  the account and use the rights. Avukat teyidi gerekir.
- **Option 2 (safer, costs money):** on closure, refund the pack unit price × unused documents.
  No EK-1(ç) exposure. Rare in practice.

The proposed text below is written for **Option 1**; the one sentence that changes for Option 2
is given next to it. `docs/account-closure.md` step 4 needs one line either way (operator: tell
the user the unused-document count before closing) — owner/dev edit, not copy.

Retention is unaffected either way: the migration keeps a paid pack while documents remain on
an open account; after closure it goes with the 3-year rule.

### Q3 — Pre-contract information at pack purchase; is a recorded checkbox needed?

**Decision: a recorded checkbox is REQUIRED (gerekli).**

Reasons:
1. **MSY 7/1** — the seller must have the consumer *confirm* receipt of the pre-contract
   information "kullanılan uzaktan iletişim aracına uygun olarak"; otherwise "sözleşme kurulmamış
   sayılır". Online, the usable form of that confirmation is an explicit action.
2. **MSY 5/6 and 10/1** — burden of proof is on the seller; missing withdrawal information
   extends the period by up to a year. A server-side record (who, when, which text version) is
   the only proof that can be held; Lemon Squeezy's hosted page does not show the pack rules.
3. **MSY 5/1-(h)** — the loss of withdrawal on the first approved spend must be told at purchase.
4. **EK-1(ğ)** — the proportional-refund formula and the closure rule are standard terms the
   consumer must be able to know before paying.
5. Consistency: the single-document path already records consent before checkout for the same
   reasons (`docs/legal/log.md` 2026-09-30).

The checkbox is **not** consent to immediate performance (nothing is performed at purchase); it
is confirmation of the pre-contract information and of the refund terms. Keep it separate from
the spend checkbox. KVKK rule unaffected: this is not a privacy-notice checkbox, so "okudum ve
anladım" is not required here, but the wording below avoids "kabul ediyorum" anyway.

**What the purchase step shows, as one block immediately above the buy buttons** (MSY 6/2-(a):
items a, d, g, h "bir bütün olarak … hemen önce"):
1. What is bought: N belge hakkı; one is used on a contract's first PDF; later PDFs of that
   contract are free; drafting, editing and AI are free (5/1-(a)).
2. Price incl. VAT and per-document price (5/1-(d)) — `packLine`, with "KDV dahil".
3. Rights do not expire; they belong to the workspace.
4. Withdrawal: 14 days from purchase; full refund while no document has been used (5/1-(g)).
5. How withdrawal is lost: when the first document is used, withdrawal ends; the proportional
   refund then applies until day 14, formula in the Refund Policy (5/1-(h)).
6. Payment is taken on Lemon Squeezy's page.
7. Link to `/refunds`.

**Implementation note (code + migration; not done here).** The pack route records no consent
today. Because `20261014120000_document_packs.sql` is **not yet applied**, it can still be edited
rather than followed by a new migration: e.g. `consented_at timestamptz` and `policy_version text`
on `document_packs`, written by `create_pack_intent`, which then takes the version;
`/api/document-packs/checkout` refuses without `consent: true` and the current
`PDF_CONSENT_POLICY_VERSION`. Privacy `dataCategories.i9` below already names this record. If the
migration is applied first, this becomes a new migration. The Settings card needs one checkbox
above both buy buttons, empty each time the page opens, buttons disabled until it is ticked (the
same pattern as `PaymentConsent`).

### Q4 — Spend checkbox, existing `consentLabel`, policy version

- **`pdf.spendConsentLabel`: new text in §4.1.** It records approval to begin performance
  immediately (15/1-(h)) and states the pack-level effect consistently with `/refunds`.
- **`pdf.consentLabel` (single document): no change needed.** Its substance (immediate delivery,
  loss of withdrawal under 15/1-(ğ)) is unchanged by packs.
- **`PDF_CONSENT_POLICY_VERSION`: bump — to the deploy day of this copy** (`"2026-10-14"` only if
  it ships today). The version stands for "the Refund Policy and the checkbox texts live on that
  date" (`src/lib/payments/consent.ts`); `/refunds` changes in substance and two new consent texts
  are recorded against it. Use the **same** constant for the single-document, spend and
  pack-purchase consents (one Refund Policy); a spend consent is distinguishable by its `pack:`
  ref. Update the comment in `consent.ts` to name all three texts. `legal.refunds.lastUpdated` and
  `legal.effectiveDate` carry the same day.

## 4. Copy proposals

Format: **key** — current → proposed. "(new)" = key does not exist in `messages/tr.json` today
(the code on this branch already calls it, or the proposal adds it). ICU arguments and `<link>`
tags are kept as the code passes them. Legal pages (`legal.*`): no figure, no price, no "biz",
no future tense, no "kredi", no absolute "silinmez". App surfaces use "sen".

Owner's fixed points used everywhere: unit "belge" / "belge hakkı"; rights without expiry;
14 days from purchase; refund = paid − used × single price (fixed at purchase), floor zero;
FIFO; full refund of a pack closes the PDF rights opened from it; technical error / duplicate
payment always fully refunded.

### 4.1 Contract screen — `dashboard.contractScreen.*`

**`pdf.spendTitle`** (new)
> Paketinden 1 belge kullanılacak

**`pdf.spendBalance`** (new; `{count}` = balance before the spend)
> Kalan belge hakkın: {count}. Bu sözleşmenin sonraki PDF'leri ücretsizdir.

**`pdf.spendConsentLabel`** (new; `<link>` → `/refunds`) — see Q4 and Q1 (e), (g)
> Bu sözleşmenin PDF'inin hemen oluşturulup teslim edilmesini onaylıyorum. Paketten belge kullanıldığında paket için cayma hakkının sona erdiğini; kullanılmamış belgeler için iadenin yalnızca İade Politikası'ndaki orantılı iade kuralına göre yapıldığını biliyorum. <link>İade Politikası</link>

*If the owner keeps the per-document wording against the advice in Q1 (g), the only compliant
form is:* "… Bu belge için cayma hakkımın sona erdiğini biliyorum. <link>İade Politikası</link>"
*and then the refund deduction must be the pack unit price (Q1 (f)), not the single price.*

**`pdf.spendAction`** (new)
> Belgeyi kullan ve PDF'i oluştur

**`pdf.packsHint`** (new; `<link>` → `/settings#documents`)
> Daha çok sözleşme mi hazırlayacaksın? <link>Belge paketlerine bak</link>

**`pdf.consentLabel`** — no change (Q4).

**`formRequirement.confirm.charge`**
- Current: "Bu sözleşmenin ilk PDF'i ücretlidir; ödeme bir sonraki adımda alınır. Aynı sözleşmenin sonraki PDF'leri ücretsizdir."
- Proposed:
> Bu sözleşmenin ilk PDF'i ücretlidir: belge hakkın varsa bir sonraki adımda paketinden 1 belge kullanılır, yoksa ödeme alınır. Aynı sözleşmenin sonraki PDF'leri ücretsizdir.

### 4.2 Settings — `dashboard.pages.settings.documents.*` (all new)

| Key | Proposed |
| --- | --- |
| `title` | Belgelerin |
| `description` | Belge paketlerin ve kalan belge hakkın. Her sözleşmenin ilk PDF'inde 1 belge kullanılır; aynı sözleşmenin sonraki PDF'leri ücretsizdir. |
| `balance` (`{count}`) | Kalan belge hakkın: {count} |
| `confirming` | Ödemen işleniyor; belge hakların birkaç saniye içinde burada görünür. |
| `packs.starter` | Başlangıç |
| `packs.pro` | Profesyonel |
| `packLine` (`{documents}`, `{price}`, `{perDocument}`) | {documents} belge · {price} ₺, KDV dahil · belge başına {perDocument} ₺ |
| `buy` | Satın al |
| `redirecting` | Ödeme sayfası açılıyor… |
| `unavailable` | Belge paketleri şu anda satın alınamıyor; senden ücret alınmadı. |
| `error` | Ödeme sayfası açılamadı. Lütfen tekrar dene; senden ücret alınmadı. |
| `note` (`<link>` → `/refunds`) | İade koşullarının tamamı: <link>İade Politikası</link> |

**Pre-contract block + recorded checkbox (Q3; new keys, component change).** Rendered as one
block between the pack list and the buttons' effect — practically: list, then this block, then
the checkbox; both buy buttons disabled until it is ticked. Not a red element (design.md §3).

| Key | Proposed |
| --- | --- |
| `beforeBuy.title` | Satın almadan önce |
| `beforeBuy.i1` | Paket, çalışma alanına belge hakkı yazar. Bir sözleşmenin ilk PDF'i oluşturulurken 1 belge kullanılır; aynı sözleşmenin sonraki PDF'leri, taslak, düzenleme ve yapay zekâ işlemleri ücretsizdir. |
| `beforeBuy.i2` | Belge hakları süresizdir ve çalışma alanına aittir. Önce en eski paketin belgeleri kullanılır. |
| `beforeBuy.i3` | Satın aldığın günden itibaren 14 gün içinde, paketten hiç belge kullanmadıysan cayma hakkını kullanabilir ve ödediğin tutarın tamamını geri alabilirsin. |
| `beforeBuy.i4` | Paketten ilk belgeyi kullandığında cayma hakkın sona erer. Bundan sonra da satın alma gününden itibaren 14 gün içinde orantılı iade isteyebilirsin: ödediğin tutardan, kullandığın her belge için satın alma günündeki tek belge fiyatı düşülür; sonuç sıfırın altına inmez. İade yapılınca paketin kullanılmamış belgeleri kapanır. 14 günden sonra iade yapılmaz; teknik hata ve mükerrer ödeme bunun dışındadır. |
| `beforeBuy.i5` | Ödeme Lemon Squeezy'nin ödeme sayfasında alınır; makbuzu Lemon Squeezy gönderir. |
| `consentLabel` (`<link>` → `/refunds`, new tab) | Satın almadan önceki bilgileri okudum. Paketten ilk belgeyi kullandığımda cayma hakkımın sona ereceğini ve iadenin orantılı yapıldığını biliyorum. <link>İade Politikası</link> |

(`consentLabel` uses "ereceğini" — a future-tense verb is allowed on an app surface; the
no-future rule is for legal pages. Alternative without it: "…kullandığımda cayma hakkımın sona
erdiğini…".)

### 4.3 Landing pricing — `pricing.*` (three cards, no buttons, one red CTA)

Remove `pricing.tier.*` (name, price, tagline, features) once the component moves to `tiers`;
`check:i18n` will show the dead keys.

| Key | Current | Proposed |
| --- | --- | --- |
| `title` | Fiyatlandırma | Fiyatlandırma (unchanged) |
| `description` | Abonelik yok, önceden ödeme yok. Sözleşmeni ücretsiz hazırlarsın; yalnızca PDF'ini indirdiğin sözleşme için ödersin. | Abonelik yok. Sözleşmeni ücretsiz hazırlarsın; ücret yalnızca bir sözleşmenin ilk PDF'inde alınır. Tek belge öde ya da paket al, belge başına daha az öde. |
| `perDocument` | / belge | / belge (unchanged) |
| `tiers.single.name` | — | Tek belge |
| `tiers.single.documents` (`{count}`) | — | {count} belge |
| `tiers.single.price` (`{price}`) | — | {price} ₺ |
| `tiers.single.note` | — | Sözleşme ekranında, PDF'i oluştururken ödenir. |
| `tiers.starter.name` | — | Başlangıç |
| `tiers.starter.documents` | — | {count} belge |
| `tiers.starter.price` | — | {price} ₺ |
| `tiers.starter.perDocumentLine` (`{price}`) | — | Belge başına {price} ₺ |
| `tiers.pro.name` | — | Profesyonel |
| `tiers.pro.documents` | — | {count} belge |
| `tiers.pro.price` | — | {price} ₺ |
| `tiers.pro.perDocumentLine` | — | Belge başına {price} ₺ |
| `vatNote` | (was inside `tier.tagline`) | Fiyatlara KDV dahildir. |
| `commonLine` | (was inside `tier.tagline`) | Taslak, düzenleme ve yapay zekâ işlemleri ücretsizdir. Bir sözleşmenin ilk PDF'inde 1 belge kullanılır; aynı sözleşmenin sonraki PDF'leri ücretsizdir. Paketteki belge hakları süresizdir; paketler hesabındaki Ayarlar sayfasından alınır. |
| `features.f1`–`f4` | (`tier.features.*`) | unchanged text, moved to `pricing.features.*` |
| `cta` | Ücretsiz başla | unchanged |
| `paymentNote` (`<link>`) | Ödemeler Lemon Squeezy üzerinden alınır. PDF indirildikten sonra iade yapılmaz. Teknik hata veya mükerrer ödeme durumunda tam iade edilir. <link>İade Politikası</link> | Ödemeler Lemon Squeezy üzerinden alınır. Tek belgede PDF indirildikten sonra iade yapılmaz. Paketlerde satın alma tarihinden itibaren 14 gün içinde orantılı iade yapılır: kullanılan her belge tek belge fiyatıyla hesaplanıp ödenen tutardan düşülür. Teknik hata veya mükerrer ödeme durumunda tam iade edilir. <link>İade Politikası</link> |

`tiers.single.note` replaces a `perDocumentLine` on the single card (a "Belge başına 299 ₺" line
under a 299 ₺ price says nothing). If the component needs the same key on all three cards,
use `perDocumentLine` = the `note` text without an argument.

JSON-LD: the structured-data rule ("price parsed from the on-screen label") now has three
offers; that is a code/SEO edit, not copy — flagged in §5.

### 4.4 FAQ — `faq.items.*`

**`payment.question`** — unchanged ("Ücret ne zaman alınır?").

**`payment.answer`**
- Current: "Sohbet, taslak üretimi, düzenleme ve tutarlılık kontrolü ücretsizdir. Ödeme yalnızca sözleşmenin PDF'ini indirdiğinde alınır: nasıl hazırlandığından bağımsız olarak sözleşme başına tek bir ücret. Aynı sözleşmenin sonraki PDF'leri için tekrar ücret alınmaz."
- Proposed:
> Sohbet, taslak üretimi, düzenleme ve tutarlılık kontrolü ücretsizdir. Ücret yalnızca bir sözleşmenin ilk PDF'i oluşturulurken alınır: o sözleşme için tek belge ödersin ya da daha önce aldığın paketten 1 belge kullanılır. Nasıl hazırlandığına bakılmaz; aynı sözleşmenin sonraki PDF'leri için tekrar ücret alınmaz. Paketteki belge hakları süresizdir.

**`types.answer`** — last sentence only
- Current: "… İki yol da aynı ücrete tabidir ve ikisinde de AI özellikleri açıktır."
- Proposed: "… İki yol da aynı şekilde ücretlendirilir (sözleşme başına bir belge) ve ikisinde de AI özellikleri açıktır."

### 4.5 About — `about.approach.items.payAtPdf.*`

**`title`** — unchanged ("Ücret yalnızca PDF'te").

**`body`**
- Current: "Sohbet, eksik bilgi soruları, taslak üretimi, düzenleme ve kontroller ücretsizdir. Ödeme yalnızca sözleşmenin PDF'i indirilirken ve her sözleşme için bir kez alınır; aynı sözleşmenin sonraki PDF'leri ücretsizdir."
- Proposed:
> Sohbet, eksik bilgi soruları, taslak üretimi, düzenleme ve kontroller ücretsizdir. Ücret yalnızca bir sözleşmenin ilk PDF'i oluşturulurken ve her sözleşme için bir kez alınır: tek belge olarak ödenir ya da önceden alınmış bir paketten 1 belge kullanılır. Aynı sözleşmenin sonraki PDF'leri ücretsizdir.

### 4.6 Terms — `legal.terms.articles.*`

`documents.ts` change: in `plans`, insert `p3` and `p4` between `p2` and `p5` (the keys do not
exist today; numbering then reads p1–p6).

**`plans.p1`**
- Current: "Hizmet, abonelik yerine kullanım başına ücretlendirilir. Sözleşmenin hangi yolla hazırlandığına bakılmaksızın tek bir birim ücret uygulanır. Geçerli birim ücret Hizmet'in fiyatlandırma sayfasında yayımlanır ve bu Koşullar'ın eki niteliğindedir. Ücretler Türk lirası (TRY) cinsinden ve KDV dahil olarak belirlenir."
- Proposed:
> Hizmet, abonelik yerine kullanım başına ücretlendirilir. Ücretlendirmenin birimi belgedir: bir sözleşmenin PDF belgesinin ilk kez oluşturulması bir belgedir ve sözleşmenin hangi yolla hazırlandığına bakılmaksızın aynı birim uygulanır. Belge tek tek veya belge paketi olarak önceden satın alınabilir. Tek belge ve belge paketi fiyatları Hizmet'in fiyatlandırma sayfasında yayımlanır ve bu Koşullar'ın eki niteliğindedir. Ücretler Türk lirası (TRY) cinsinden ve KDV dahil olarak belirlenir.

**`plans.p2`**
- Current: "Belgenin hazırlanması, düzenlenmesi, önizlenmesi ve tutarlılık kontrolü ücrete tabi değildir. Ücrete tabi olan tek işlem, bir sözleşmenin PDF belgesinin ilk kez oluşturulmasıdır; ödeme bu aşamada alınır. Her ödeme tek bir sözleşmeye karşılık gelir. Aynı sözleşmenin sonraki PDF belgeleri ücretsizdir."
- Proposed:
> Belgenin hazırlanması, düzenlenmesi, önizlenmesi ve tutarlılık kontrolü ücrete tabi değildir. Ücrete tabi olan tek işlem, bir sözleşmenin PDF belgesinin ilk kez oluşturulmasıdır. Bu aşamada ya o sözleşme için tek belge ödemesi alınır ya da çalışma alanındaki belge haklarından biri kullanılır. Her ödeme ve kullanılan her belge hakkı tek bir sözleşmeye karşılık gelir. Aynı sözleşmenin sonraki PDF belgeleri ücretsizdir.

**`plans.p3`** (new)
> Belge paketi, satın alındığı çalışma alanına paketteki sayıda belge hakkı tanımlar. Belge hakları süresizdir ve çalışma alanına aittir; çalışma alanında sözleşme oluşturma yetkisi bulunan üyeler bu haklardan yararlanabilir. Belge hakkı kullanılırken önce en eski paketin hakları kullanılır. Belge hakkı kullanılmadan önce Kullanıcı'dan, PDF belgesinin hemen oluşturulmasına ilişkin onay alınır. Belge hakları başka bir çalışma alanına aktarılamaz. Belge paketlerine ilişkin cayma ve iade koşulları İade Politikası'nda yer alır.

(Fact check for "yetkisi bulunan üyeler": `spend_pack_document` allows workspace roles
`admin` and `editor`; `viewer` cannot spend. Today every workspace is personal.)

**`plans.p4`** (new) — Q2, written for Option 1
> Hizmet'in sona ermesi veya hesabın ya da bu Koşullar'ın İşletmeci tarafından sona erdirilmesi hâlinde, kullanılmamış belge haklarının bedeli iade edilir. Bu bedel, ilgili paket için ödenen tutarın paketteki belge sayısına bölünmesiyle bulunan birim bedelin kullanılmamış belge sayısıyla çarpımıdır. İşletmeci'nin genel hükümlerden doğan talepleri saklıdır. Hesabın Kullanıcı'nın talebiyle kapatılması hâlinde kullanılmamış belge hakları kapatmayla sona erer; talep sonuçlandırılmadan önce Kullanıcı'ya kalan belge sayısı bildirilir ve İade Politikası'ndaki iade süresi devam ediyorsa orantılı iade talep etme imkânı tanınır.

*Option 2 replaces the last sentence with:* "Hesabın Kullanıcı'nın talebiyle kapatılması hâlinde de kullanılmamış belge haklarının bedeli aynı yöntemle iade edilir."

**`plans.p5`**
- Current: "İşletmeci, birim ücreti değiştirme hakkını saklı tutar; değişiklik, ödemesi daha önce yapılmış sözleşmeleri etkilemez. Tüketici sıfatını haiz Kullanıcılar bakımından 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve ilgili mevzuattan doğan cayma ve iade hakları saklıdır."
- Proposed (the Act name stays; `statutes.md` row 6502 SK is `verified 2026-10-14`):
> İşletmeci, tek belge ve belge paketi fiyatlarını değiştirme hakkını saklı tutar; değişiklik, ödemesi daha önce yapılmış sözleşmeleri ve satın alınmış belge paketlerini, bu paketlere uygulanan iade hesabı dâhil, etkilemez. Tüketici sıfatını haiz Kullanıcılar bakımından 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve ilgili mevzuattan doğan cayma ve iade hakları saklıdır.

**`plans.p6`** — unchanged ("Hizmet'e ilişkin ödemeler…" already covers pack purchases).

**`refunds.p2`**
- Current: "PDF belgesi oluşturulup indirildikten sonra dijital içerik istisnası nedeniyle iade yapılmaz. İstisnalar ve ayrıntılar İade Politikası'ndadır."
- Proposed:
> Tek belge satın alımında PDF belgesi oluşturulup indirildikten sonra dijital içerik istisnası nedeniyle iade yapılmaz. Belge paketlerinde, satın alma tarihinden itibaren on dört gün içinde İade Politikası'nda gösterilen yöntemle orantılı iade yapılır; bu süreden sonra iade yapılmaz. Teknik hata ve mükerrer ödeme hâlleri ile ayrıntılar İade Politikası'ndadır.

**`termination.p3`** (one of the four retention places)
- Current: "Kullanıcı sözleşmelerini arşivleyebilir; arşivleme kaydın silinmesi anlamına gelmez. Ödeme kayıtları, cayma hakkına ilişkin onay kayıtları ile işlem ve kullanım kayıtları Hizmet üzerinden silinemez veya düzeltilemez; yapay zekâ işlem kayıtları ile etkinlik ve yönetici kayıtları ayrıca değiştirilemez biçimde tutulur. Bu kayıtlar, hesabın kapatılmasından sonra da Gizlilik Politikası'nın “Saklama süreleri” bölümünde gösterilen süreler boyunca saklanır. Hizmet içinde hesabı silme işlevi bulunmaz; hesabın kapatılması talebi başvuru yoluyla iletilir."
- Proposed (changes: "belge paketi kayıtları"; last sentence points to `plans`):
> Kullanıcı sözleşmelerini arşivleyebilir; arşivleme kaydın silinmesi anlamına gelmez. Ödeme ve belge paketi kayıtları, cayma hakkına ilişkin onay kayıtları ile işlem ve kullanım kayıtları Hizmet üzerinden silinemez veya düzeltilemez; yapay zekâ işlem kayıtları ile etkinlik ve yönetici kayıtları ayrıca değiştirilemez biçimde tutulur. Bu kayıtlar, hesabın kapatılmasından sonra da Gizlilik Politikası'nın “Saklama süreleri” bölümünde gösterilen süreler boyunca saklanır. Hizmet içinde hesabı silme işlevi bulunmaz; hesabın kapatılması talebi başvuru yoluyla iletilir. Hesap kapatıldığında kullanılmamış belge haklarına ilişkin hüküm “Ücretler” bölümündedir.

(`termination.p2` — operator suspension/termination — needs no edit: `plans.p4` covers the
unused documents in that case, which is what EK-1(e) requires.)

### 4.7 Refund Policy — `legal.refunds.*` and `REFUNDS_ARTICLES`

**New order** (insert `documentPacks` as article 4):

| # | id | key | change |
| --- | --- | --- | --- |
| 1 | `payment` | `payment` | unchanged |
| 2 | `chargeable` | `chargeable` | p1 revised, p2 new |
| 3 | `digital-content` | `digitalContent` | p1 revised (scope + **renumbered references**) |
| 4 | `document-packs` | `documentPacks` | **new** (p1–p5) |
| 5 | `eligibility` | `eligibility` | p1 unchanged; i1–i3 revised; i4 new |
| 6 | `how-to-request` | `request` | i2 revised; p1 new (after the list) |
| 7 | `abuse` | `abuse` | unchanged |
| 8 | `statutory-rights` | `statutoryRights` | unchanged |

Moving `eligibility` from 4 to 5 and `statutoryRights` from 7 to 8 forces the numbered sentence in
`digitalContent.p1` to change (CLAUDE.md "Public pages"). The new article refers to other
articles **by heading**, so a future reorder touches only `digitalContent.p1`.

**`lastUpdated`**
- Current: "Son güncelleme: 1 Ekim 2026" → Proposed: "Son güncelleme: 14 Ekim 2026" (= deploy day;
  move with `legal.effectiveDate` and `PDF_CONSENT_POLICY_VERSION` if the deploy slips).

**`metaDescription`**
- Current: "SözleşmeAI'da ödenen ücretin hangi hâllerde iade edildiği, PDF teslim edildikten sonraki durum ve iade talebinin e-posta ile nasıl iletileceği."
- Proposed:
> SözleşmeAI'da tek belge ve belge paketi ödemelerinin hangi hâllerde iade edildiği, paketlerde orantılı iade, PDF teslim edildikten sonraki durum ve iade talebinin e-posta ile nasıl iletileceği.

**`articles.chargeable.p1`**
- Current: "Taslak hazırlamak ve düzenlemek ücretsizdir. Ücret yalnızca bir sözleşmenin PDF belgesi ilk kez oluşturulurken alınır. Aynı sözleşmeden sonraki PDF'ler ücretsizdir."
- Proposed:
> Taslak hazırlamak ve düzenlemek ücretsizdir. Ücret yalnızca bir sözleşmenin PDF belgesi ilk kez oluşturulurken alınır: bu aşamada ya o sözleşme için tek belge ödemesi yapılır ya da önceden satın alınmış bir belge paketinden bir belge kullanılır. Aynı sözleşmeden sonraki PDF'ler ücretsizdir.

**`articles.chargeable.p2`** (new; `documents.ts` block)
> Belge paketi, satın alındığı çalışma alanına paketteki sayıda belge hakkı tanımlar. Belge hakları süresizdir.

**`articles.digitalContent.p1`**
- Current: "Satın alınan ürün, ödemeden hemen sonra oluşturulan ve teslim edilen dijital bir PDF belgesidir. Ödeme öncesinde belgenin hemen teslim edilmesine onay verdiğinizi ve bu nedenle cayma hakkınızı kaybettiğinizi kabul edersiniz. 4. maddede sayılan hâller ve 7. madde saklı kalmak kaydıyla, PDF belgesi oluşturulup indirildikten sonra iade yapılmaz."
- Proposed (scope to the single document; references renumbered 4 → 5, 7 → 8; the owner's sentence otherwise kept):
> Tek belge satın alımında satın alınan ürün, ödemeden hemen sonra oluşturulan ve teslim edilen dijital bir PDF belgesidir. Ödeme öncesinde belgenin hemen teslim edilmesine onay verdiğinizi ve bu nedenle cayma hakkınızı kaybettiğinizi kabul edersiniz. 5. maddede sayılan hâller ve 8. madde saklı kalmak kaydıyla, PDF belgesi oluşturulup indirildikten sonra iade yapılmaz.

**`articles.documentPacks.title`** (new)
> Belge paketleri

**`articles.documentPacks.p1`** (new) — statutory withdrawal, zero use
> Belge paketinde cayma süresi, paketin satın alındığı tarihten itibaren on dört gündür. Bu süre içinde paketten hiç belge kullanılmamışsa cayma hakkı kullanılabilir; ödenen tutarın tamamı iade edilir ve paketin belge hakları kapanır.

**`articles.documentPacks.p2`** (new) — loss of withdrawal + contractual proportional refund (Q1 (e))
> Paketten bir belge, PDF belgesinin hemen oluşturulmasına onay verilerek kullanıldığında paket için cayma hakkı sona erer. Bu durumda, satın alma tarihinden itibaren on dört gün içinde talep edilmesi kaydıyla orantılı iade yapılır. Orantılı iade tutarı, paket için ödenen tutardan, kullanılan her belge için satın alma tarihinde geçerli tek belge fiyatının düşülmesiyle bulunur; bu tutar sıfırın altına inmez.

*Reading-B fallback (Q1 (f)) changes only the last sentence:* "Orantılı iade tutarı, paket için
ödenen tutarın paketteki belge sayısına bölünmesiyle bulunan birim bedelin kullanılmamış belge
sayısıyla çarpımıdır."

**`articles.documentPacks.p3`** (new) — effect of a refund
> Orantılı iade yapıldığında paketin kullanılmamış belge hakları kapanır; kullanılmış belgelerle açılmış PDF hakları devam eder. Paket için ödenen tutarın tamamı iade edilirse, o paketten belge kullanılarak açılmış PDF hakları da kapanır.

**`articles.documentPacks.p4`** (new) — after 14 days; technical failure on a spent document
> Satın alma tarihinden itibaren on dört gün geçtikten sonra belge paketleri için iade yapılmaz; kullanılmamış belge hakları süre sınırı olmaksızın kullanılabilir. Paketten belge kullanıldıktan sonra PDF belgesi teknik bir hata nedeniyle oluşturulamazsa belge hakkı o sözleşmede kalır ve PDF belgesi ek ücret alınmadan yeniden oluşturulabilir. “İade yapılan durumlar” bölümü ile Hizmet'in sona ermesine ilişkin Kullanım Koşulları hükmü saklıdır.

(Fact check: a spend writes the contract's `paid` row before the PDF is rendered; a failed
render leaves the row, and later PDFs of a paid contract are free — so the sentence is true.)

**`articles.documentPacks.p5`** (new) — FIFO
> Belge kullanılırken önce en eski paketin belgeleri kullanılır; yeni satın alınan paketin belgeleri, daha önce satın alınmış paketlerin belgeleri bitmeden kullanılmaz.

**`articles.eligibility.p1`** — unchanged ("Aşağıdaki durumlarda ödemenin tamamı iade edilir:").

**`articles.eligibility.i1`**
- Current: "Ödeme tamamlandığı hâlde PDF oluşturulamamış veya teknik bir hata nedeniyle teslim edilememişse"
- Proposed:
> Tek belge ödemesi tamamlandığı hâlde PDF oluşturulamamış veya teknik bir hata nedeniyle teslim edilememişse

**`articles.eligibility.i2`**
- Current: "Aynı işlem için birden fazla ödeme alınmışsa"
- Proposed:
> Aynı işlem için birden fazla ödeme alınmışsa; bir sözleşmenin ilk PDF'i için paketten belge kullanılmışken aynı sözleşme için ayrıca tek belge ödemesi alınması da bu kapsamdadır ve bu durumda tek belge ödemesi iade edilir

**`articles.eligibility.i3`**
- Current: "PDF hiç indirilmemişse ve ödeme tarihinden itibaren 14 gün geçmemişse"
- Proposed:
> Tek belge ödemesinden sonra PDF hiç indirilmemişse ve ödeme tarihinden itibaren 14 gün geçmemişse

**`articles.eligibility.i4`** (new; add to the `ul` in `documents.ts`)
> Belge paketi için ödeme tamamlandığı hâlde belge hakları teknik bir hata nedeniyle çalışma alanına tanımlanmamışsa

**`articles.request.i1`** — unchanged.

**`articles.request.i2`**
- Current: "destek@sozlesmeai.com adresine ödeme tarihi ve ilgili sözleşme belirtilerek e-posta"
- Proposed:
> destek@sozlesmeai.com adresine ödeme tarihi ile ilgili sözleşme veya belge paketi belirtilerek e-posta

**`articles.request.p1`** (new; a `p` block after the list in `documents.ts`) — MSY 12/3–4; Q1 (h)
> Hiç belge kullanılmamış bir paketin iadesi, talebin ulaştığı tarihten itibaren on dört gün içinde yapılır. Orantılı iadede iade tutarı talebe verilen yanıtta bildirilir; iade, tutar onaylandıktan sonra yapılır ve paketin kullanılmamış belge hakları bu anda kapanır. İadeler Lemon Squeezy üzerinden, ödemenin yapıldığı ödeme aracına tek seferde yapılır.

(`legal.entity.email` is the single fill-in point for the address in prose elsewhere; `request.i2`
already hard-codes `destek@sozlesmeai.com` today — not changed here.)

### 4.8 Privacy — `legal.privacy.articles.*`

**`dataCategories.i9`**
- Current: "Ödeme ve onay kayıtları: Lemon Squeezy'den alınan ödeme kayıtları (işlem numarası, ödendi veya iade edildi durumu ve ilgili tarihler; kart bilgisi içermez) ile ödeme öncesinde verdiğiniz cayma hakkına ilişkin onayın kaydı (kullanıcı, sözleşme, onay zamanı, onaylanan metnin sürümü ve ödeme işlem numarası)."
- Proposed (the last clause ships **only** with the Q3 consent record; drop it otherwise):
> Ödeme, belge paketi ve onay kayıtları: Lemon Squeezy'den alınan ödeme kayıtları (işlem numarası, ödendi veya iade edildi durumu ve ilgili tarihler; kart bilgisi içermez); satın alınan belge paketlerinin kayıtları (çalışma alanı, satın alan kullanıcı, paket türü, belge sayısı, kullanılan belge sayısı, sipariş numarası, durum ve ilgili tarihler); ödeme veya paketten belge kullanımı öncesinde verdiğiniz cayma hakkına ilişkin onayın kaydı (kullanıcı, sözleşme, onay zamanı, onaylanan metnin sürümü ve ödeme işlem numarası ya da kullanılan paket) ile belge paketi satın alımı öncesinde verdiğiniz bilgilendirme onayının kaydı (kullanıcı, onay zamanı ve onaylanan metnin sürümü).

**`purposes.i3`** (no new citation; the letters printed today are kept)
- Current: "Ödemelerin ilgili sözleşmeyle eşleştirilmesi, sözleşme başına işlem sınırlarının uygulanması ve iade taleplerinin değerlendirilmesi — … Cayma hakkına ilişkin onay kaydının saklanması — …"
- Proposed:
> Ödemelerin ve belge paketlerinin ilgili sözleşme ve çalışma alanıyla eşleştirilmesi, kalan belge haklarının tutulması ve belge kullanımının kaydedilmesi, sözleşme başına işlem sınırlarının uygulanması ve iade taleplerinin değerlendirilmesi — sözleşmenin ifası ve hukuki yükümlülüğün yerine getirilmesi (KVKK m. 5/2-c ve m. 5/2-ç; GDPR m. 6/1-b ve m. 6/1-c). Cayma hakkına ve satın alma öncesi bilgilendirmeye ilişkin onay kayıtlarının saklanması — bir hakkın tesisi, kullanılması veya korunması (KVKK m. 5/2-e; GDPR m. 6/1-f).

**`retention.r4Value`** (label unchanged)
- Current: "Ödemenin sözleşmeyle eşleştirilmesi, ödenmiş sözleşmenin PDF hakkının sürdürülmesi, iade taleplerinin değerlendirilmesi ve cayma hakkına ilişkin onayın ispatı amacıyla saklanır. İlgili sözleşme durduğu sürece saklanır, çünkü PDF hakkı bu kayda bağlıdır. Sözleşme silinmişse kayıt, ödemeye ilişkin son işlemin (ödeme, PDF teslimi veya iade) tarihinden itibaren üç yıl dolduğunda aylık periyodik imhada silinir. Ödemeyle sonuçlanmayan cayma hakkı onayları otuz gün sonra silinir. Bu kayıtlar Hizmet üzerinden silinemez veya düzeltilemez."
- Proposed (two edits: "veya paketten kullanılan belgenin"; "veya belge kullanımıyla"):
> Ödemenin veya paketten kullanılan belgenin sözleşmeyle eşleştirilmesi, ödenmiş sözleşmenin PDF hakkının sürdürülmesi, iade taleplerinin değerlendirilmesi ve cayma hakkına ilişkin onayın ispatı amacıyla saklanır. İlgili sözleşme durduğu sürece saklanır, çünkü PDF hakkı bu kayda bağlıdır. Sözleşme silinmişse kayıt, ödemeye ilişkin son işlemin (ödeme, PDF teslimi veya iade) tarihinden itibaren üç yıl dolduğunda aylık periyodik imhada silinir. Ödemeyle veya belge kullanımıyla sonuçlanmayan cayma hakkı onayları otuz gün sonra silinir. Bu kayıtlar Hizmet üzerinden silinemez veya düzeltilemez.

(Fact check: a spend consent is bound with a `pack:` ref, so it is not "unpaid"; an unbound one
is purged at 30 days by the existing rule.)

**`retention.r9Label` / `r9Value`** (new row; `documents.ts`: insert directly after r4)
- Label:
> Belge paketi kayıtları
- Value (matches `purge_expired_records` in `20261014120000`):
> Paketin çalışma alanıyla eşleştirilmesi, kalan belge haklarının sürdürülmesi, iade taleplerinin değerlendirilmesi ve satın alma öncesi bilgilendirme onayının ispatı amacıyla saklanır. Ödemesi tamamlanmayan paket kayıtları otuz gün sonra silinir. Ödenmiş paket kaydı, paketten belge kullanılarak açılmış ödeme kayıtları durduğu sürece ve hesap açıkken paketin kullanılmamış belgesi bulunduğu sürece saklanır. Bu koşullar sona erdikten sonra kayıt, pakete ilişkin son işlemin (satın alma, belge kullanımı veya iade) tarihinden itibaren üç yıl dolduğunda aylık periyodik imhada silinir. Bu kayıtlar Hizmet üzerinden silinemez veya düzeltilemez.

(Drop "ve satın alma öncesi bilgilendirme onayının ispatı" if the Q3 record is not built.
Periods are the existing 30 days and 3 years — no new period. `docs/privacy-retention-ux.md` §1
table and `docs/account-closure.md` "What stays" table get a `document_packs` row in the same
change — owner/dev edit.)

**`retention.p3`** (closure paragraph) — two insertions, rest unchanged
- In the sentence beginning "Ödeme ve cayma hakkı onayı kayıtları, işlem ve kullanım kayıtları …": → "Ödeme, belge paketi ve cayma hakkı onayı kayıtları, işlem ve kullanım kayıtları …"
- Append at the end:
> Hesabın kapatılmasıyla kullanılmamış belge hakları sona erer; bu haklara ilişkin hüküm Kullanım Koşulları'nın “Ücretler” bölümündedir.

**`processors.r5Value`** — first sentence only
- Current: "Satın alımlarda ödemenin tahsili. Satın alma sırasında …"
- Proposed:
> Tek belge ve belge paketi satın alımlarında ödemenin tahsili ve iadelerin yapılması. Satın alma sırasında adınız, e-posta adresiniz, fatura adresiniz veya ülkeniz ile kart numarası gibi ödeme aracı bilgileriniz doğrudan Lemon Squeezy tarafından toplanır; ödeme aracı bilgileri İşletmeci tarafından işlenmez ve saklanmaz. İşletmeci, satın almanın hesabınızla eşleştirilebilmesi için e-posta adresinizi ve işlem tanımlayıcılarını Lemon Squeezy ile paylaşabilir.

(`processors.r6Value` — Resend — stays true: no e-mail is sent on a pack purchase; the
"satın alma sonrasında gönderilen PDF bildirimi" is the single-document one.)

### 4.9 The four retention places (CLAUDE.md "Public pages") — move together

1. Privacy `retention` — §4.8 (r4, new r9, p3).
2. **`dashboard.pages.settings.data.records`**
   - Current: "Ödeme ve cayma hakkı onayı kayıtları ile işlem kayıtları uygulama içinden silinemez; hesabın kapatılsa da saklanmaya devam eder."
   - Proposed:
   > Ödeme, belge paketi ve cayma hakkı onayı kayıtları ile işlem kayıtları uygulama içinden silinemez; hesabın kapatılsa da saklama süreleri boyunca saklanmaya devam eder.
   - And **`dashboard.pages.settings.data.account`** (Q2 Option 1):
     - Current: "Hesabını uygulama içinden silemezsin. Hesabının kapatılmasını ve verilerinin silinmesini, hesabına kayıtlı e-posta adresinden yazarak talep edebilirsin."
     - Proposed:
     > Hesabını uygulama içinden silemezsin. Hesabının kapatılmasını ve verilerinin silinmesini, hesabına kayıtlı e-posta adresinden yazarak talep edebilirsin. Kapatmadan önce kalan belge hakkın sana bildirilir; hesabın kapatılınca kullanılmamış belge hakların sona erer.
3. **`auth.signup.retentionNote`**
   - Current: "Hesap bilgilerin ve sözleşmelerin, hesabın açık olduğu sürece saklanır; ödeme ve işlem kayıtları, hesabını kapatsan da saklanmaya devam eder. <link>Saklama süreleri</link>"
   - Proposed:
   > Hesap bilgilerin ve sözleşmelerin, hesabın açık olduğu sürece saklanır; ödeme, belge paketi ve işlem kayıtları, hesabını kapatsan da bir süre saklanmaya devam eder. <link>Saklama süreleri</link>
4. Terms `termination.p3` — §4.6.

### 4.10 `/llms.txt` — `src/app/llms.txt/route.ts`

The file prints no price and no payment-model sentence; the only line is the pricing link.
Proposed (still no figure):
- Current: `- [Fiyatlandırma](${origin}/tr#pricing): güncel fiyat yalnızca burada yazar.`
- Proposed: `- [Fiyatlandırma](${origin}/tr#pricing): tek belge ve belge paketleri; ücret yalnızca bir sözleşmenin ilk PDF'inde alınır. Güncel fiyatlar yalnızca burada yazar.`

The "Ne YAPMAZ" list needs nothing: packs add no capability it denies (no subscription, no
e-signature, no dilekçe remain true).

### 4.11 Outside the requested list, found while reading (optional, low)

- **`dashboard.activity.kinds.pdf_paid`** — "Bir sözleşmenin PDF ödemesi alındı". `spend_pack_document`
  writes the same `pdf_paid` activity for a pack spend, where no payment is taken. Proposed:
  > Bir sözleşmenin PDF hakkı açıldı (ödeme veya paketten belge)
- **`dashboard.activity.kinds.pdf_refunded`** — "Bir sözleşmenin PDF ödemesi iade edildi". A full pack
  refund writes it for every contract opened from that pack. Proposed:
  > Bir sözleşmenin PDF hakkı iade nedeniyle kapandı
- **`dashboard.templates.builder.submitHelp`** — "… Ücret yalnızca sözleşmenin PDF'ini oluştururken düşer." Still true; optional:
  > Bu adım ücretsizdir. Ücret yalnızca sözleşmenin ilk PDF'i oluşturulurken alınır ya da paketinden 1 belge kullanılır.

## 5. Risks and owner decisions

**Risks (priority):**

1. **`yüksek` — pack purchase without pre-contract confirmation.** As built, `/api/document-packs/checkout`
   records nothing before sending the user to Lemon Squeezy. MSY 7/1 ("aksi halde sözleşme kurulmamış
   sayılır"), 5/1-(h) and 10/1 (withdrawal period extended up to a year) all point at this. Fix
   before packs go live: Q3 block + recorded checkbox. The migration is unapplied, so the columns
   can go into `20261014120000` itself.
2. **`orta` — reading B of MSY 15/1-(h).** If the pack is held severable, the single-price deduction
   is exposed (penalty / EK-1(ç)); the gap grows with usage (up to ~1.250 ₺ on Profesyonel).
   Mitigated by the drafting in Q1 (e) — never "cayma" for the proportional refund, formula shown
   before payment, deducted price fixed at purchase. Avukat teyidi gerekir.
3. **`orta` — partial refunds on a pack are all-or-nothing in code.** `record_pack_refund(full=false)`
   closes every unused document of the pack. Any partial refund other than the proportional one
   (goodwill, one-document technical error) would close the rest silently. Operator rule, and
   ideally a code guard. Not copy.
4. **`orta` — "süresiz" vs the end of the service.** Without `plans.p4`, "belge hakları süresizdir"
   reads as surviving the Service, and EK-1(1)(e) makes any retention on operator termination
   unfair. `plans.p4` fixes the copy; the operator then owes a pro-rata refund if the Service ends.
5. **`düşük–orta` — forfeiture on the user's own closure (Option 1).** EK-1(ç) exposure, reduced by
   notice before closing. Option 2 removes it at a small cost.
6. **`düşük` — tiny proportional refunds.** A 4 ₺ refund closes six documents; handled by "amount
   told in reply, refund after confirmation" (`request.p1`), which the operator must actually do.
7. **Carried over, unchanged by this work:** Lemon Squeezy as merchant of record may be the legal
   "satıcı/sağlayıcı" (who owes withdrawal and pre-contract information) — open since 2026-09-29;
   `legal.entity.address` empty while MSY 5/1-(b),(c) require identity, MERSİS/VKN and an open
   address in pre-contract information (launch blocker already on record); USD round-trip drift
   of a few kuruş between the label and the charge.

**Owner decisions needed (numbered):**

1. **Spend-checkbox semantics.** Accept the pack-level wording of `pdf.spendConsentLabel` (§4.1,
   recommended), **or** keep "o belge için cayma hakkı" — in which case the refund deduction must
   become the pack unit price (Q1 (f)).
2. **Deduction price under legal advice.** Keep "paid − used × single price fixed at purchase"
   (recommended, reading A) and obtain the lawyer's confirmation; switch to the pack unit price
   only if the lawyer adopts reading B.
3. **Pack-purchase checkbox (Q3).** Approve the recorded checkbox and the `beforeBuy.*` block; this
   needs a code change and two columns in the still-unapplied migration (or a new migration if it
   is applied first).
4. **Closure on request (Q2).** Option 1 (rights end after notice; proportional refund inside 14
   days) or Option 2 (pro-rata refund of unused documents). Copy for both is in §4.6 and §4.9.
5. **End of service / operator termination.** Approve `plans.p4` (pro-rata refund of unused
   documents at pack unit price). It is a money commitment.
6. **Refund timing.** Approve `request.p1` (zero-use refund within 14 days of the request; proportional
   refund after the user confirms the amount).
7. **Policy version + dates.** Bump `PDF_CONSENT_POLICY_VERSION`, `legal.refunds.lastUpdated` and
   `legal.effectiveDate` to the actual deploy day, together.
8. **JSON-LD / pricing component.** Three offers in structured data, parsed from the three card
   labels; dead `pricing.tier.*` keys removed (dev task).
9. **Optional §4.11** activity-label fixes.

**Not done in this run (by instruction):** no edit to `messages/tr.json`, `documents.ts`, code,
migrations, `docs/legal/log.md`, `docs/legal/state.json` or `docs/legal/statutes.md`. The
`statutes.md` rows in §2 / §2.1 and a log entry are owed by the next `/lawyer` run that may write
the notebook. When copy from this file is applied: `npm run check:i18n` → `rm tsconfig.tsbuildinfo`
→ `npx tsc --noEmit`; the e2e pricing/smoke specs read visible text from `tr.json` and will need
the new strings.

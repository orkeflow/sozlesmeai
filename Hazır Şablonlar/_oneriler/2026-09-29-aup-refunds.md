# 2026-09-29 — Review of the Acceptable Use Policy, refund article and AI-model notice

This is a hand-written INPUT to a copy edit in `messages/{tr,en}.json`. It is **not** a
template proposal: its name matches no template id, so `npm run export:templates` ignores
it on purpose. The reviewed text is uncommitted work of 2026-09-29 and was prepared for
Creem's account review.

Gates at review time: `check:i18n` green (1435 keys), `check:templates` green.

Verdict key: **OK** / **MUST CHANGE** / **NICE TO HAVE**.

Sources read on 2026-09-29 (recorded in `docs/legal/statutes.md`):
- Mesafeli Sözleşmeler Yönetmeliği, original text, Resmî Gazete 27.11.2014
  (resmigazete.gov.tr/eskiler/2014/11/20141127-6.htm): art. 15 exceptions, art. 5 pre-contract
  information. The 2022 amendment re-lettered art. 15 and Danıştay annulled some added items;
  the secondary sources read (Lexpera, hukukcularevi.com) **disagree on the current letters**,
  and the mevzuat.gov.tr PDF could not be parsed. The substance of the two relevant exceptions
  is the same in every source; the letters are not. **Cite no letter.**
- 6502 SK art. 48 (distance contracts; 14-day withdrawal; details delegated to the
  regulation) — secondary sources only.

---

## 1. Refund policy — `legal.terms.articles.refunds`

### The consumer-law question

Each purchase is tied to one contract (`/api/credits/checkout` requires `contractId`) and the
PDF is generated as soon as the webhook confirms payment. That is performance of an
electronic service / delivery of intangible content **immediately after payment**, which
falls within the withdrawal-right exceptions of the Distance Contracts Regulation
(art. 15 — the "performed instantly in electronic form / intangible goods delivered
instantly" exception, and the "service started with the consumer's approval before the
withdrawal period ends" exception). So "no refund once delivered" is **not in itself
contrary** to Turkish consumer law.

But it rests on two things the product does not currently do:

1. **Pre-contract information.** Art. 5 requires the seller to tell the consumer, before
   the contract is concluded, *that* the right of withdrawal cannot be used (or under which
   conditions it is lost) where an art. 15 exception applies. The checkout dialog
   (`dashboard.contractScreen.pdf.checkout.*`) says only "enter your card… the PDF downloads
   automatically". The Terms were accepted at signup, but the refund article is new today, so
   existing users never saw it.
2. **Consent.** The "started with the consumer's approval" exception needs that approval,
   and the seller bears the burden of proving it. Whether the "instant electronic" exception
   also needs consent is where Turkish sources diverge from the EU model. Creem, as merchant
   of record, is the legal seller and sells under its own (EU-style) consumer terms, which
   commonly require express prior consent plus an acknowledgement that withdrawal is lost.
   An explicit consent step satisfies both readings; its absence satisfies neither.

**Conclusion: an in-app consent step is needed** before the "no refund after delivery"
sentence can be relied on. Recommended (report only, not implemented):
- In the PDF checkout dialog, before the payment frame is enabled, a required checkbox:
  - TR: "Ödeme onaylanınca bu sözleşmenin PDF'inin hemen oluşturulup bana teslim edilmesini istiyorum. PDF teslim edildikten sonra cayma hakkımı kullanamayacağımı biliyorum."
  - EN: "I ask for this contract's PDF to be generated and delivered to me as soon as the payment is confirmed. I understand that once the PDF has been delivered I can no longer withdraw."
- Record the consent server-side (user, contract, timestamp, locale, text version) — the
  seller carries the burden of proof. That needs a column or table, i.e. a migration.
- Link the Terms `#refunds` anchor from the same dialog.
- Whether Turkish MSY applies at all when a foreign MoR sells to a Turkish consumer is a
  question this run cannot settle. **Avukat teyidi gerekir.** The consent step is the right
  answer under either regime, so the recommendation does not depend on it.

### p1 — **OK**
Matches the owner's decision in both locales. The 14-day window is a contractual promise;
see p4 below, which stops it from reading as a cut-off on statutory non-performance claims.

### p2 — **MUST CHANGE** (after the consent step ships)
The current text says "no refund" as a bare rule and then reserves statutory rights in the
next sentence. Without the consent step, **keep the current p2 unchanged** — it is the only
safe version, because the reservation leaves the statute room to work. Do not remove the
reservation and do not strengthen the "no refund" sentence until the consent step exists.
Once it exists, replace p2 with:

#### Proposal (TR)
Kullanıcı, ödemeden önce PDF belgesinin ödeme onaylanır onaylanmaz oluşturulup kendisine teslim edilmesini açıkça talep eder ve teslimle birlikte cayma hakkını kaybedeceğini onaylar. Bu nedenle PDF belgesi oluşturulup Kullanıcı'ya teslim edildikten sonra, aynı belge için cayma hakkı kullanılamaz ve ücret iadesi yapılmaz.

#### Proposal (EN)
Before paying, the User expressly asks for the PDF document to be generated and delivered as soon as the payment is confirmed, and acknowledges that the right of withdrawal is lost upon delivery. Accordingly, once the PDF document has been generated and delivered to the User, the right of withdrawal cannot be exercised and no refund is made for that document.

#### Rationale
States the fact (prior request + acknowledgement) the withdrawal exception depends on, so the
"no refund" sentence is explained rather than bare. It must not ship before the checkbox does:
a sentence claiming a consent that was never collected is a misleading clause.

### p4 (new, both locales) — **MUST CHANGE**
Move the consumer reservation out of p2 into its own last paragraph so it governs the whole
article, including p1's 14-day window. A consumer's remedies for a service that was defective
or never performed are mandatory and cannot be shortened by a 14-day request window.

#### Proposal (TR)
Bu madde, tüketici sıfatını haiz Kullanıcılar'ın ilgili mevzuattan doğan haklarını, özellikle hiç ifa edilmeyen veya ayıplı ifa edilen hizmete ilişkin haklarını sınırlamaz.

#### Proposal (EN)
This article does not limit the rights that Users who qualify as consumers have under the applicable legislation, in particular their rights where the service is not performed at all or is performed defectively.

#### Rationale
If this paragraph is adopted, drop the second sentence of the current p2 (or of the p2
proposal above). `documents.ts` needs one more `{ kind: "p" }` line (code change, reported
only). No statute is named, which is consistent with p2's "ilgili mevzuat".

### p3 — **OK**, with one **NICE TO HAVE**
"Kabul edilen iade" / "An accepted refund" suggests discretion where p1 grants a right.
- TR: "Koşulları sağlanan iade, kayıtlı satıcı sıfatıyla Creem tarafından ödemenin yapıldığı yönteme gerçekleştirilir."
- EN: "A refund that meets these conditions is made by Creem, as merchant of record, to the payment method used."

---

## 2. `legal.terms.articles.plans.p6` (edited sentence) — **MUST CHANGE**
p6 says refund and withdrawal requests are "processed through that channel" (= Creem), while
refunds p3 says requests go to the support email and Creem only executes the refund. A
consumer reading p6 would contact Creem. Replace the sentence:
- TR: "İade ve cayma talepleri \"İade politikası\" maddesinde belirtilen şekilde iletilir; kabul edilen iadeler Creem tarafından gerçekleştirilir."
- EN: "Refund and withdrawal requests are made as set out in the \"Refund policy\" article; refunds are carried out by Creem."

Pre-existing, outside today's diff, reported only: `plans.p5` names "6502 sayılı Tüketicinin
Korunması Hakkında Kanun". The row was `repo-asserted` until this run; it is now recorded as
`verified 2026-09-29` (identity of the Act and art. 48 only, secondary sources), so p5 may stay.

## 3. `legal.terms.articles.acceptableUse.p3` — **OK**
Incorporation by reference into the Terms. NICE TO HAVE: render the policy name as a link.

---

## 4. `legal.acceptableUse` (new document)

| Key | Verdict | Note |
| --- | --- | --- |
| `intro` | **NICE TO HAVE** | "the more restrictive provision applies" is ambiguous (restrictive for whom?) and, in standard terms, ambiguity is read against the drafter. Suggested TR: "Kullanım Koşulları'nın ayrılmaz parçasıdır; yasak içerik ve kullanımlar bakımından iki metin arasında çelişki bulunursa bu politika uygulanır." EN: "It forms an integral part of the Terms of Use; where the two texts conflict on prohibited content or use, this policy applies." |
| `scope.p1–p2` | OK | TR/EN parallel. |
| `prohibitedContent.p1, i1–i7` | OK | Parallel; no guarantee wording, no "we", no future-tense promise. Exactly what a MoR review looks for (NSFW, CSAM, fraud, impersonation, illegal goods, IP). |
| `prohibitedUse.i1, i2, i4` | OK | |
| `prohibitedUse.i3` | NICE TO HAVE | Unqualified reverse-engineering ban; the Terms version (i3) carries a purpose qualifier. TR: "Hizmet'i, yürürlükteki mevzuatın izin verdiği hâller dışında tersine mühendisliğe tabi tutmak ya da çıktılarını başka bir yapay zekâ modelini eğitmek amacıyla toplu olarak toplamak." EN: "Reverse engineering the Service except where applicable law permits it, or collecting its outputs in bulk to train another AI model." |
| `aiModels.p1, p3` | OK | Factual; p3's pointer to the Privacy Policy is accurate (its metaDescription covers AI-provider transfers). |
| `aiModels.p2` | OK | TR "desteklenmez veya onaylanmaz" ≈ EN "sponsored by or endorsed by". |
| `enforcement.p1` | NICE TO HAVE | Adds "close the account" beyond the Terms' remove/restrict/suspend; acceptable because the policy is incorporated. Consider "aykırılığın ağırlığıyla orantılı olarak" / "in proportion to the seriousness of the breach". |
| `enforcement.p2` | OK | "may" — no promise. |
| `reporting.p1` | OK | Contact block is rendered right below (`ENTITY_CONTACT`). |

"Şirket"/"Company" with an individual seller: OK — the Terms' `parties.p1` defines it as
"the business identified below", which covers a sole trader. (The identity block itself —
`legal.entity.address` — remains the known KVKK art. 10 launch blocker.)

## 5. `about.data.aiModels` — **OK**
TR/EN parallel, factual, no "we". NICE TO HAVE: match the AUP's fuller disclaimer
(TR "…bağlantılı değildir ve Anthropic tarafından desteklenmez veya onaylanmaz." /
EN "…not affiliated with, sponsored by or endorsed by Anthropic.").

## Out of scope, noticed
`legal.terms.articles.parties.p2` differs across locales: TR "kayıt sırasında bu Koşullar'ı
onaylayarak", EN "By ticking the consent boxes during registration". Pre-existing; not changed.

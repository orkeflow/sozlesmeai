# 2026-09-30 — Paddle compliance read of the owner's refund / checkout / terms / privacy texts

Hand-written INPUT to a copy edit in `messages/{tr,en}.json` (and, for the consent record, the
payment integration). Not a template proposal: the file name matches no template id, so
`npm run export:templates` ignores it. Read-only review — no shipped file was edited.

Verdict key: **OK** / **MINIMAL CHANGE** (a real conflict or a misleading absolute; smallest
fix given) / **NOTE** (implementation or residual risk, wording stays).

## Sources relied on

| Source | Status | Use here |
| --- | --- | --- |
| Mesafeli Sözleşmeler Yönetmeliği art. 15 (exceptions: services performed instantly in electronic form / intangible goods delivered instantly; services started with consumer approval within the withdrawal period) | `verified 2026-09-29`, substance only, **no item letter** | A.3, B, C |
| Mesafeli Sözleşmeler Yönetmeliği art. 5 (pre-contract information must state the exception / how the right is lost) | `verified 2026-09-29`, substance only | B |
| 6502 SK art. 48 (distance contracts, 14-day withdrawal) | `verified 2026-09-29`, identity + art. 48 substance only | A.7, Terms p5 |
| 6502 SK rules on defective services (ayıplı hizmet) | **not in statutes.md** — not cited; covered only by the A.7 saving clause | A.3 / A.4 |
| KVKK 5/2-c, 5/2-ç, 5/2-f | `repo-asserted` (already in shipped `legal.privacy`) — reused, no new text built on them beyond the existing pattern | Privacy |
| KVKK 5/2-e ("bir hakkın tesisi, kullanılması veya korunması için veri işlemenin zorunlu olması") | **checked this run, 2026-09-30** — kvkk.gov.tr "Kişisel Verilerin İşlenme Şartları" (kvkk.gov.tr/Icerik/4190) and consistent reproductions. **Not yet written into `statutes.md`** (this run was restricted to this file) — add the row before shipping the Privacy change below | Privacy consent-record purpose |
| Paddle Refund Policy (paddle.com/legal/refund-policy), read 2026-09-30 | fetched this run | see "Residual risk" |

**Residual risk (unchanged by any wording here).** Paddle Refund Policy s. 2.1: where local
consumer law grants unconditional withdrawal rights, those override Paddle's policy. s. 2.3
lists **Turkey** with a 14-day statutory withdrawal right; the express-consent/immediate-supply
exception is written only in s. 2.2.4 (EU/EEA/CH/UK). Turkish law itself (MSY art. 15,
verified substance) does exclude instantly performed electronic services / instantly delivered
intangible goods, so the owner's "no refund after download" is **not contrary to a mandatory
provision**. But Paddle is the seller and decides refunds; it may still refund a Turkish buyer
after delivery. The owner's text cannot bind Paddle — A.1 already says the policy applies
*together with* Paddle's, which is the honest framing. How Turkish distance-contract rules
apply to a foreign Merchant of Record still needs a lawyer's confirmation (avukat teyidi
gerekir). The server-side consent record (user_id, contract_id, timestamp, policy_version
`2026-09-30`, Paddle transaction_id) is the right evidence either way; also store the exact
checkbox wording's version so `policy_version` resolves to text.

---

## A) Refund Policy (`/refunds`) — full replacement

| Item | Verdict | Note |
| --- | --- | --- |
| Title / line under title | **OK** + NOTE | Implementation: the seller's name must come from `{ownerName}` (`legal.entity.*` is the single fill-in point, CLAUDE.md "Public pages"), not typed into the string. Date "30 Eylül 2026" is fine as literal copy. |
| A.1 Ödeme ve satıcı | **OK** | Matches Terms `plans.p6`. |
| A.2 Ücretlendirilen işlem | **OK** | Matches Terms `plans.p2`. |
| A.3 Dijital içerik istisnası | **MINIMAL CHANGE** (last sentence) | Substance consistent with MSY art. 15 and art. 5 (verified). Two problems: (1) "onay verdiğinizi … kabul edersiniz" is a deeming fiction — a policy page cannot create the consent; it is legitimate only because B actually collects it (mandatory, unticked by default, recorded). Wording can stay on that condition. (2) The last sentence is absolute and contradicts A.4(b) (duplicate payment is refunded even after download) and A.4(a) if a downloaded file is technically defective; a consumer's mandatory rights for defective performance are only rescued by A.7. Fix: qualify the last sentence. |
| A.4 İade yapılan durumlar | **OK** | (c) is a contractual refund more generous than the law; it does not conflict with A.3 (A.3 = after download, (c) = never downloaded). Logically consistent, provided A.3's last sentence carries the carve-out below. Note (c): "indirilmemiş" must be measurable — the app must log downloads (signed-URL issuance) per contract, or (c) cannot be applied/refused on evidence. |
| A.5 İade nasıl talep edilir? | **OK** | |
| A.6 Kötüye kullanım | **OK** | Mirrors Paddle Refund Policy ("Refunds will not be issued where there is evidence of fraud, refund abuse…"). |
| A.7 Yasal haklar | **OK** | Load-bearing saving clause; keep it. |

A.3 minimal alternative (last sentence only):

> TR: "4. maddede sayılan hâller ve 7. madde saklı kalmak kaydıyla, PDF belgesi oluşturulup indirildikten sonra iade yapılmaz."
>
> EN: "Subject to the cases listed in section 4 and to section 7, no refund is made once the PDF document has been generated and downloaded."

### English translation — A (with the A.3 fix applied; drop the fix to get the verbatim version)

**Refund Policy**

Applies to SözleşmeAI, operated by Seccat Buğra Aygün. Last updated: 30 September 2026.

**1. Payment and seller** — Purchases are made through Paddle.com Market Limited and its group companies ("Paddle"). As the Merchant of Record, Paddle collects the payment, applies taxes and issues the invoice. Refunds are also made by Paddle. This policy applies together with Paddle's Buyer Terms and Paddle's Refund Policy.

**2. The chargeable operation** — Preparing and editing a draft is free of charge. A fee is charged only when a contract's PDF document is generated for the first time. Later PDFs of the same contract are free of charge.

**3. Digital content exception** — The product purchased is a digital PDF document that is generated and delivered immediately after payment. You acknowledge that, before payment, you consented to the immediate delivery of the document and that you therefore lose your right of withdrawal. Subject to the cases listed in section 4 and to section 7, no refund is made once the PDF document has been generated and downloaded.
*(Verbatim owner version of the last sentence: "No refund is made once the PDF document has been generated and downloaded.")*

**4. When a refund is made** — The payment is refunded in full in the following cases: (a) payment was completed but the PDF could not be generated or could not be delivered because of a technical error; (b) more than one payment was taken for the same operation; (c) the PDF has never been downloaded and no more than 14 days have passed since the payment date.

**5. How to request a refund** — Through the support link in Paddle's receipt email; at paddle.net, using "Request refund"; or by emailing destek@sozlesmeai.com, stating the payment date and the contract concerned.

**6. Abuse** — Paddle reserves the right to refuse requests where fraud or clear abuse is suspected.

**7. Statutory rights** — This policy does not limit the rights you have under consumer legislation that cannot be excluded.

---

## B) Checkout checkbox + note

| Item | Verdict | Note |
| --- | --- | --- |
| Checkbox | **OK** + NOTE | Satisfies the MSY art. 5 information duty in substance (states the right is lost) and records the approval MSY art. 15 contemplates. Conditions: unticked by default, pay button disabled until ticked (already so in `PaymentConsent`), consent written server-side before/with the checkout and joined to the Paddle transaction by the webhook. Replaces the current UI-only consent — update `docs/open-items.md` line 14 and `docs/billing.md` when wired. |
| Note by button | **OK** | True: preview is free. |

EN:
- Checkbox: "I agree that the PDF document will be generated and delivered immediately after payment. I understand that, because the digital content is delivered, I will lose my right of withdrawal. [Refund Policy]"
- Note: "You can preview your draft free of charge before paying."

## C) Terms refund article — new sentence

**MINIMAL CHANGE.** Absolute "no refund" is contradicted by A.4(b) (duplicate payment) and
A.4(a). Smallest fix: say the Refund Policy holds the exceptions.

> TR: "PDF indirildikten sonra dijital içerik istisnası nedeniyle iade yapılmaz. İstisnalar ve ayrıntılar İade Politikası'ndadır."
>
> EN: "Once the PDF has been downloaded, no refund is made because of the digital content exception. The exceptions and details are set out in the Refund Policy."

Verbatim EN (if the owner keeps the original): "Once the PDF has been downloaded, no refund is made because of the digital content exception. Details are set out in the Refund Policy."

Also check consistency with Terms `plans.p5` (6502 rights reserved): no conflict — the
exception is part of that legislation.

## D) About page — "SözleşmeAI'ı kim işletiyor?"

**OK** + NOTE. No team/"we", no guarantee, accurately disclaims legal advice. Implementation:
the name via `{ownerName}` (see A). The KVKK art. 10 address gap (`legal.entity.address`) is a
separate, still-open launch blocker; this section does not cure it.

EN: **Who operates SözleşmeAI?** — "SözleşmeAI is a software product independently developed and operated by Seccat Buğra Aygün. It is not a law firm and does not provide legal advice. Contact: destek@sozlesmeai.com"

## E) Landing

| Item | Verdict | Note |
| --- | --- | --- |
| Consistency-check card | **OK** | Each named check maps to a real `FINDING_CODES` value in `src/lib/ai/review-tool.ts` (`party_name_mismatch`, `date_inconsistency`, `payment_mismatch`, `empty_critical_field`). The disclaimer sentence is right. Nice-to-have only: the check is model-based, so "işaretlenir" reads as certain detection; Terms `aiOutput.p3` already disclaims completeness. |
| Price-card line | **MINIMAL CHANGE** | "PDF indirildikten sonra iade yapılmaz. Teknik hata durumunda tam iade edilir." omits A.4(b) (duplicate payment, refunded even after download) — misleading by omission. Fix: "Teknik hata veya mükerrer ödeme durumunda tam iade edilir." |

EN:
- Card: "Differences in party names, conflicting dates, payment schedules that do not add up and empty required fields are flagged. This is a consistency check, not a legal assessment."
- Price card (with fix): "Payments are taken through Paddle. No refund is made once the PDF has been downloaded. A full refund is made in case of a technical error or a duplicate payment. [Refund Policy]"
- Price card (verbatim owner version): "…A full refund is made in case of a technical error. [Refund Policy]"

## F) Guides/blog info box

**OK.** EN: "This article is for general information only and is not legal advice."

---

## 3. Privacy Policy — replacing the credit wording

The shipped items name "kredi hareketleri" / "credit entries"; the credit system is being
removed. Legal bases reuse the shipped (repo-asserted) pattern; the one new basis is KVKK
5/2-e, checked this run (add the `statutes.md` row first). GDPR equivalent for proving a
claim: art. 6(1)(f) — already used in the shipped text for i4.

### `dataCategories.i5` (replace)

> TR: "İşlem ve kullanım kayıtları: her sözleşme için yapay zekâ işlemlerinin çalıştırılma sayıları, çalışma alanı etkinlik kayıtları ve yönetici işlemlerine ilişkin denetim kayıtları."
>
> EN: "Transaction and usage records: the number of times AI operations have been run for each contract, workspace activity records and audit logs of administrator actions."

### `dataCategories.i9` (new — payment and consent records)

> TR: "Ödeme ve onay kayıtları: Paddle'dan alınan ödeme kayıtları (işlem numarası, ödendi veya iade edildi durumu ve ilgili tarihler; kart bilgisi içermez) ile ödeme öncesinde verdiğiniz cayma hakkına ilişkin onayın kaydı (kullanıcı, sözleşme, onay zamanı, onaylanan metnin sürümü ve Paddle işlem numarası)."
>
> EN: "Payment and consent records: payment records received from Paddle (transaction number, paid or refunded status and the relevant dates; no card details) and the record of the consent concerning the right of withdrawal that you give before payment (user, contract, time of consent, version of the text consented to and the Paddle transaction number)."

(If a new key is undesirable, append this sentence to `i7` "Onay kayıtları" and move the payment half into `i5`.)

### `purposes.i3` (replace)

> TR: "Ödemelerin ilgili sözleşmeyle eşleştirilmesi, sözleşme başına işlem sınırlarının uygulanması ve iade taleplerinin değerlendirilmesi — sözleşmenin ifası ve hukuki yükümlülüğün yerine getirilmesi (KVKK m. 5/2-c ve m. 5/2-ç; GDPR m. 6/1-b ve m. 6/1-c). Cayma hakkına ilişkin onay kaydının saklanması — bir hakkın tesisi, kullanılması veya korunması (KVKK m. 5/2-e; GDPR m. 6/1-f)."
>
> EN: "Matching payments to the contract concerned, applying per-contract operation limits and assessing refund requests — performance of the contract and compliance with a legal obligation (KVKK art. 5/2-c and 5/2-ç; GDPR art. 6(1)(b) and 6(1)(c)). Keeping the record of the consent concerning the right of withdrawal — establishment, exercise or protection of a right (KVKK art. 5/2-e; GDPR art. 6(1)(f))."

### `retention.p3` (replace)

> TR: "Ödeme kayıtları, cayma hakkına ilişkin onay kayıtları, çalışma alanı etkinlik kayıtları ve yönetici işlem kayıtları, hesap verilebilirliğin sağlanması amacıyla değiştirilemez biçimde tutulur. Bu kayıtlar Hizmet üzerinden silinemez veya düzeltilemez."
>
> EN: "Payment records, records of consent concerning the right of withdrawal, workspace activity records and administrator action logs are kept in an unalterable form for accountability purposes. These records cannot be deleted or corrected through the Service."

NOTE: "değiştirilemez" is a factual claim — true only if the new payment/consent tables are
append-only like `credit_ledger` (triggers + RLS). Make that part of the migration, or drop
those two record types from this sentence. No retention period is stated; p4 already covers
statutory periods — no figure added because none is verified.

## 4. Terms

### `plans.p2` (replace; `p3` deleted)

> TR: "Sözleşme taslağının hazırlanması, düzenlenmesi, önizlenmesi ve tutarlılık kontrolü ücrete tabi değildir. Ücrete tabi olan tek işlem, bir sözleşmenin PDF belgesinin ilk kez oluşturulmasıdır; ödeme bu aşamada Paddle üzerinden alınır. Her ödeme tek bir sözleşmeye karşılık gelir. Aynı sözleşmenin sonraki PDF belgeleri ücretsizdir."
>
> EN: "Preparing, editing, previewing and consistency-checking a contract draft is not charged. The only chargeable operation is generating a contract's PDF document for the first time; payment is taken through Paddle at that stage. Each payment corresponds to a single contract. Later PDF documents of the same contract are free of charge."

No price figure (project rule). After deleting `p3`, confirm no code/test references
`plans.p3` and that `check:i18n` stays green (key removed from both files).

### `aiOutput.p3` (replace)

> TR: "Hizmet'in sunduğu tutarlılık kontrolü, dikkat çekmeyi amaçlayan otomatik bir incelemedir. Bu kontrol hukuki görüş değildir, metindeki tüm tutarsızlıkları tespit ettiği iddiasını taşımaz ve metnin geçerliliğine ilişkin bir teyit oluşturmaz."
>
> EN: "The consistency check offered by the Service is an automated review intended to draw attention to possible issues. It is not a legal opinion, it does not claim to identify every inconsistency in the text, and it does not confirm the validity of the text."

Related, not in scope of this copy edit: `REVIEW_TOOL.description` and the comment in
`src/lib/ai/review-tool.ts` still say "risk" — a `prompts`-mode edit, and a tool-schema edit is
unproven until one real call goes out.

## Housekeeping for whoever applies this

- Add KVKK 5/2-e to `docs/legal/statutes.md` (`verified 2026-09-30`, kvkk.gov.tr/Icerik/4190).
- Update `docs/open-items.md` line 14 and `docs/legal/log.md`: the "do not strengthen
  `deliveredDocuments.p2`" instruction is superseded by the owner's decision of 2026-09-30,
  with the Paddle s. 2.1/2.3 residual risk kept on record.
- Change a legal page → both locales; the `/refunds` page structure (keys) changes, so the
  `LegalDocument` article list and any e2e selector reading `/refunds` text move with it.

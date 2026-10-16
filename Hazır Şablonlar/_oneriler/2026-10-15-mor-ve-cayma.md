# Lemon Squeezy as Merchant of Record (R13) and cayma in multi-right orders (R9): reading and copy proposal (2026-10-15)

Mode: `/lawyer` run on the owner's request. This file is a proposal, not an edit.
Branch: `feat/rights-subscription` (the owner's uncommitted working-tree changes were left alone).

Nothing outside `docs/legal/*` and this file was edited:
- no template, `messages/tr.json`, `documents.ts`, prompt, e-mail template or migration;
- the factual claims on /terms, /privacy, /about and /llms.txt are untouched.

This run closes the three items the 2026-10-14 memo (`2026-10-14-hak-ve-abonelik.md`) left open: R13, R9 and the §7 watch-list additions.

## 0. Conclusions in short

1. **R13: who is the "satıcı/sağlayıcı"?** The operator is, under every available reading. Lemon Squeezy (LS) very probably is as well. For the copy, the allocation question no longer matters.
   - **Why the operator.** 6502 art. 3/1-(ı), MSY 4/1-(f) and Abonelik Yön. 4/1-(ğ) all define the sağlayıcı with two limbs: the commercial actor "tüketiciye hizmet sunan" **or** "hizmet sunanın adına ya da hesabına hareket eden".
     - The operator renders the service: rights, unlocking, subscription. It contracts with the user through the Terms of Use, prices the service, and runs the cancellation. That is limb 1.
     - LS's own Buyer Terms agree: "the product is licensed or sold … to you by the Supplier".
   - **Why LS too.** LS sells in its own name as the operator's "authorized reseller", so it acts on the operator's account (limb 2).
   - **LS is not an MSY "aracı hizmet sağlayıcı"** on its own documents. That definition (MSY 4/1-(i)) requires intermediating "satıcı veya sağlayıcı **adına**", and LS contracts in its own name.
   - Even if a regulator saw LS as an intermediary, the intermediary rules make it jointly liable **with** the seller (MSY 5/7, 6/6, 12/1–4, 12/A). They take nothing off the operator.
   - **No rule of Turkish law lets a foreign merchant of record take over the duties of the provider who actually performs the service.**
   - **Which law applies.** The consumer's mandatory Turkish protection survives LS's choice of English law. Two grounds:
     - MÖHUK art. 26/1;
     - LS's own clause: "except to the extent amended by any provisions of the law of the country in which you are a resident".
   - **Practical answer:** (i) the pre-contract information and cayma duties, and (ii) the subscription duties of Abonelik Yön. 5–8 and 22–25, fall on the **operator**, which must perform them itself. LS may be a co-obligor, but its Buyer Terms show it does not perform them for a Turkish consumer.
   - **(iii) The flow is consistent with that:**
     - the operator sends `subscription-started` and `subscription-cancelled` / `subscription-ended-now`;
     - the operator takes the requests;
     - LS executes the refunds, and LS's API supports partial refunds of orders and of subscription invoices.
   - **One sentence is not consistent.** `/refunds` `payment.p1` says "Ödemeye ilişkin işlemlere Lemon Squeezy Buyer Terms hükümleri de uygulanır." The Buyer Terms say:
     - "There are no refunds on unused subscription periods";
     - cancel "at least 48 hours before the end of the current billing period";
     - "cancellation will take effect at the next payment date";
     - refunds are "at the sole discretion of Lemon Squeezy";
     - the remedy for failed delivery is "as determined by Lemon Squeezy";
     - "Product prices may change at any time".

     Each of these runs against a mandatory provision read today (6502 art. 52/4–5; Abonelik Yön. 23/3, 24/1, 25/3; 6502 art. 15/1; 6502 art. 4/2). Pulling them into our own refund policy is the "worse than no clause" pattern. Proposed fix: §4.1.
   - **Risk:** `düşük` for the allocation question once §4.1 ships; `yüksek` for §4.1 itself before live keys.
   - **The sentence is already on the live `/refunds` page on `main`** (in the single-PDF wording). Production cannot take a payment yet, so no consumer can have relied on it in a purchase. It is recorded as live text, currently inert.
   - **Avukat teyidi gerekir** only for questions that do not change the consumer-facing copy: LS's joint liability and recourse between operator and LS, and the MÖHUK 26 mechanics.
2. **R9: which reading holds.**
   - **The text favours reading A.** MSY 15/1-(h) attaches the exception to the *contract* whose performance has begun, and one order is one contract (6502 art. 48/1; MSY 9/2). So the first approved spend takes the whole order out of statutory cayma.
   - **Reading B has a real purposive argument.** Unused rights are as restorable as undelivered goods, and for goods the regulation keeps cayma alive across a split delivery (MSY 9/3-(a)). Under B, today's sentences saying that cayma ends **for the whole purchase** would be incorrect cayma information. MSY 10/1 then frees the consumer from the 14-day period for the unused rights, for up to one more year. So today's copy is right under A only.
   - **Recommended fix: copy only, with identical mechanics.** Say that cayma ends **for the right used**, and that the unused rights keep it for 14 days (§4.3, Option 1). Under A this is a contractual grant, which MSY 15/1's opening words ("Taraflarca aksi kararlaştırılmadıkça") permit. Under B it is the statute. The refund amount, window and timing do not change, because the unit price is flat.
   - Option 2 (§4.4) keeps the owner's "orantılı iade" label and removes only the reading-A assertions.
3. **Watch list: done.**
   - New sources `abonelik-yon`, `reklam-yon` and `mohuk`.
   - Added to `tkhk`: arts. 3, 52, 73/A. Added to `msy`: arts. 4, 6–10, 12, 12/A.
   - Every new article text was checked against its `statutes.md` row before the snapshot moved.
   - Gate: `check:statutes -- --only abonelik-yon,reklam-yon,tkhk,msy,mohuk --skip-gazette` → 30 unchanged, exit 0. The full list `--skip-gazette` → 91 unchanged, exit 0.

## 1. Inputs read (this run)

- The 2026-10-14 memo (§0, §2, §3.1, §3.4, §5 R9/R13, §7) and the shipped copy on this branch (`messages/tr.json`, committed in 9905f38):
  - `legal.refunds.*`;
  - `legal.terms.articles.{parties,plans,refunds,termination,law}`;
  - `legal.privacy.articles.{processors,transfers}`;
  - `dashboard.contractScreen.pdf.*`;
  - `billing.rights.*`, `billing.subscription.*`;
  - `pricing.paymentNote`;
  - `legal.entity.*`.
- `main`'s `legal.refunds.articles` (the live page): single-PDF wording, with the same Buyer Terms sentence in `payment.p1`.
- The subscription e-mail bodies as seeded (`scripts/resend-template-seed.json` → `tr.subscriptionStarted/Cancelled/EndedNow`); the Resend dashboard is their source of truth and was not read.
- `docs/billing.md` and `docs/email-resend.md` (working tree, owner's changes; read only).
- `src/components/billing/billing-panel.tsx` (read only). After a period-end cancellation, the panel still offers "Aboneliği hemen sona erdir" (`periodEndOffered={!cancelled}` → `triggerNow`).

## 2. Verification (2026-10-15, this run)

**Statutes.**
- **Source.** mevzuat.gov.tr consolidated texts (`MevzuatFihristDetayIframe`, browser User-Agent), read verbatim:
  - 6502 (`1/6502/5`);
  - MSY (`7/20237/5`);
  - Abonelik Yön. (`7/20480/5`);
  - Ticari Reklam Yön. (`7/20435/5`);
  - MÖHUK (`1/5718/5`).
- **Same text as the script stores.** The texts I read are byte-identical to what `check:statutes` stored as snapshots. This was checked with a dry run against a scratch copy of the snapshot file before the real write.

| Provision | Verbatim / substance | Bearing |
| --- | --- | --- |
| **6502 art. 3/1-(ı), (i), (l)** | (ı) Sağlayıcı: "ticari veya mesleki amaçlarla tüketiciye hizmet sunan ya da hizmet sunanın adına ya da hesabına hareket eden gerçek veya tüzel kişi". (i) Satıcı: the same for goods. (l) Tüketici işlemi: any contract between the commercial actor "veya onun adına ya da hesabına hareket eden" and consumers. | R13: two limbs; the operator is limb 1, LS limb 2. |
| 6502 art. 48/1–7 | (2) The pre-contract information is given "satıcı veya sağlayıcı tarafından"; the burden of proof is on them. (4) 14 days; notice "satıcı veya sağlayıcıya yöneltilmiş olması yeterlidir"; defective information → not bound by 14 days, up to one year. (5)–(6) (added by 7392, 2022) Intermediaries that broker contracts "satıcı veya sağlayıcı adına" are jointly liable for pre-contract information and, where they collect the price, for performance and cayma. Footnote [14]: AYM 12/2/2026, E.2024/187, K.2026/42 annulled "…ile 11 inci…" in 48/6-(d), in force 2/3/2027 (goods only). | R13, R9. |
| 6502 art. 4/2 | "Sözleşmede öngörülen koşullar, sözleşme süresi içinde tüketici aleyhine değiştirilemez." | Against the Buyer Terms' "Product prices may change at any time" (§3.1); noted for Terms `plans.p5` (§5 R13-d). |
| 6502 art. 15/1 | For a faulty service the consumer may choose re-performance, free repair, a price reduction or rescission; "Sağlayıcı, tüketicinin tercih ettiği bu talebi yerine getirmekle yükümlüdür." | Against the Buyer Terms' "exclusive and sole remedy … as determined by Lemon Squeezy". |
| 6502 art. 52/1–7; 73/A/1 | As recorded 2026-10-14; text unchanged. | Subscription; mediation. |
| **MSY 4/1-(e),(f),(g),(i),(j)** | (f) Sağlayıcı: the same two limbs as 6502. (i) Aracı hizmet sağlayıcı: "Oluşturduğu sistem ile uzaktan iletişim araçlarını kullanmak veya kullandırmak suretiyle satıcı veya sağlayıcı **adına** mesafeli sözleşme kurulmasına aracılık eden". (j) Platform: the intermediary's system. | R13: LS contracts in its own name, so it is not (i) on its own documents. |
| MSY 5/1-(b),(c),(g),(h), 5/6, 5/7 | (b),(c) name, MERSİS/VKN, open address, telephone of the seller/provider **and** of any intermediary. (g) cayma conditions. (h) when cayma is lost. 5/6: burden of proof on the seller/provider and the intermediary. 5/7: on a platform the intermediary is jointly liable for the pre-contract information. | R13, R9. |
| MSY 6/2, 6/6, 7/1, 8/1 | 6/2-(a) the four items shown "tüketicinin ödeme yükümlülüğü altına girmesinden hemen önce"; 6/2-(b) payment methods. 6/6: platform intermediary jointly liable. 7/1: confirmation by "satıcı veya sağlayıcı ile aracı hizmet sağlayıcı"; "Aksi halde sözleşme kurulmamış sayılır". 8/1: the payment-obligation notice. | R13 (the hosted-checkout step, §5 R13-c). |
| **MSY 9/1–3, 10/1–2** | 9/2: for services the period runs from conclusion. **9/3-(a)**: "Tek sipariş konusu olup ayrı ayrı teslim edilen mallarda" the period runs from the **last** delivery. 10/1: if not properly informed about cayma, the consumer is not bound by 14 days, at most one year after its end. 10/2: proper information within that year restarts 14 days. | R9. |
| MSY 11/1 | The cayma notice is sufficient if sent "satıcı, sağlayıcı veya aracı hizmet sağlayıcıya". | R13: a notice to LS counts. |
| **MSY 12/3–4, 12/A/1–9** | 12/3: services → "tahsil edilen tüm ödemeleri" within 14 days of the notice (the provider, and a platform intermediary that collected the price). 12/4: in a way suited to the payment instrument, at no cost, in one payment; the intermediary jointly liable where it collected the price. 12/A: the intermediary keeps a request system open, forwards requests "derhal", is jointly liable for pre-contract information, keeps records 3 years, and is jointly liable for refunds where it collected the price. | R13, R9 timing. |
| MSY 15/1 opening, (ğ), (h) | "Taraflarca aksi kararlaştırılmadıkça …"; (h) "Cayma hakkı süresi sona ermeden önce, tüketicinin onayı ile ifasına başlanan hizmetlere ilişkin sözleşmeler." | R9. |
| MSY 20/1–2 | 20/1: the seller/provider keeps the records 3 years. 20/2: the intermediary keeps records 3 years. | R13: the operator's consent rows. |
| **Abonelik Yön. 4/1-(a),(ğ),(h)** | (a) subscription contract; (ğ),(h) the same two-limb sağlayıcı/satıcı definition. **No intermediary concept** anywhere in the regulation. | R13 (ii). |
| Abonelik Yön. 2/2, 5, 6, 7, 13, 22–25 | As recorded 2026-10-14; text unchanged. | R13 (ii). |
| **MÖHUK art. 26/1–2** | (1) Consumer contracts follow the chosen law, "tüketicinin mutad meskeni hukukunun emredici hükümleri uyarınca sahip olacağı asgarî koruma saklı kalmak kaydıyla". (2) Without a choice, the consumer's habitual-residence law applies if, among others, (a) the contract was concluded in that country following an "ilân" and the consumer's acts were done there. | R13: Turkish mandatory rules apply despite the Buyer Terms' English-law clause. |
| Ticari Reklam Yön. 7, 13, 14, 29 | As recorded 2026-10-14; text unchanged. 7/7 (not in the 2026-10-14 row): "Reklamlarda tüketicinin sahip olduğu yasal haklar, tüketicilere fazladan sunulan bir hak gibi gösterilemez." | Supports R4 of the 2026-10-14 memo. |

**Lemon Squeezy documents.** These were read through WebFetch, which returns a model-summarised page. Quotes are as returned and are not byte-for-byte guaranteed. No "last updated" date was shown on any of them.

| Document | What it says | Bearing |
| --- | --- | --- |
| Buyer Terms (`lemonsqueezy.com/buyer-terms`) | "These Buyer Terms and Conditions govern your transactions with Lemon Squeezy, the merchant of record …". "As merchant of record, Lemon Squeezy is an authorized reseller of the product for the Supplier … This means you purchase the product from Lemon Squeezy, but the product is licensed or sold (depending on the product) to you by the Supplier." Subscriptions: "automatically renew until cancelled"; cancel "at least 48 hours before the end of the current billing period"; "Your cancellation will take effect at the next payment date. There are no refunds on unused subscription periods." Refunds: "at the sole discretion of Lemon Squeezy and on a case-by-case basis and may be refused". Delivery failure: "your exclusive and sole remedy is either replacement of the product or refund of the price paid, as determined by Lemon Squeezy". "Product prices may change at any time." Digital content: acquiring it = consent to immediate performance and loss of withdrawal. Law: Utah for US consumers; for others English law, "except to the extent amended by any provisions of the law of the country in which you are a resident". Footer: "Sold through Link, LLC f/k/a Lemon Squeezy LLC". **Turkey is not mentioned.** | R13 |
| Seller Terms (`lemonsqueezy.com/terms`) §5 | LS acts "as your non-exclusive reseller of the Product via Lemon Squeezy Checkout"; "Facilitating product fulfillment by you to Buyers"; "Order support and being responsible for all aspects of Sales Tax". | R13: fulfilment is the operator's. |
| Docs: Merchant of Record | "The merchant of record is responsible for handling all payments and takes responsibility for everything relating to the purchase, including collecting sales tax, processing refunds and chargebacks, and ensuring PCI compliance." | R13 |
| Docs: Refunds and chargebacks | Sellers decide their own refund policy; refunds "can be issued at any time via the Lemon Squeezy dashboard"; LS "reserves the right to issue refunds within 60 days of purchase, at its own discretion, in order to prevent chargebacks". | R13 (iii) |
| API: Issue refund | `POST /v1/orders/:id/refund` "Issues a partial or full refund for an order"; the optional `amount` gives a partial refund. Subscription invoices: `POST /v1/subscription-invoices/:id/refund`. | The proportional rights refund and the subscription pro-rata refund are both executable. |

## 3. Analysis

### 3.1 R13: Lemon Squeezy as Merchant of Record

**Two contracts, one consumer.**
- On LS's own documents the consumer has:
  - a **sale/payment contract with LS**: LS is the reseller and the party to the Buyer Terms;
  - the **product licensed or supplied by the Supplier**, which is the operator.
- The operator also has a direct contract with the user: the Terms of Use, accepted at signup (`parties.p1`). It sets the price structure (`plans.p1–p4`), the rights and the subscription, termination (`plans.p7`) and refunds (via `/refunds`).
- In substance the operator is the one who "tüketiciye hizmet sunan". It unlocks the PDF, keeps the subscription running, takes the cancellation in-app and decides the refund.

**Definitions.**
- 6502 art. 3/1-(ı), MSY 4/1-(f) and Abonelik Yön. 4/1-(ğ) are disjunctive.
  - The operator is caught by the first limb.
  - LS, selling in its own name on the operator's account, is caught by the second ("hizmet sunanın … hesabına hareket eden").
- 6502 art. 3/1-(l) makes the transaction a "tüketici işlemi" with either of them.
- The MSY intermediary definition (4/1-(i)) needs brokering "satıcı veya sağlayıcı **adına**". LS does not contract in the operator's name, so on LS's own documents it is not an "aracı hizmet sağlayıcı".
- If a regulator nevertheless treated LS checkout as a "platform", MSY 5/7, 6/6, 7/1, 10/1, 12/1–4 and 12/A would make LS jointly liable with the operator. Joint liability adds an obligor and removes none.

**Which law.**
- MÖHUK 26/1 keeps the minimum protection of Turkish mandatory rules whatever law the parties chose.
- 26/2-(a) would point to Turkish law even without a choice: a Turkish-only site, a contract concluded from Turkey.
- LS's clause defers to "the law of the country in which you are a resident" anyway.
- So 6502, the MSY and the Abonelik Yön. govern the consumer's rights against both the operator and LS.

**Conclusion.**
- (i) **Pre-contract information and cayma**: the operator. 6502 art. 48/2 and 48/4 and MSY 5/6 and 10/1 put the burden of proof on the "satıcı veya sağlayıcı". The operator already holds what proves it: `pdf_payment_consents`, with timestamp and text version. LS may also be bound. A cayma notice sent to LS is valid (6502 48/4; MSY 11/1), and the operator must treat such a notice as received when LS forwards it.
- (ii) **Abonelik Yön. 5–8, 22–25**: the operator.
  - The regulation has no intermediary concept. Its sağlayıcı is whoever provides the subscribed service, or acts in its name or on its account.
  - The operator provides it and controls when it ends.
  - LS's Buyer Terms say the opposite of 52/4–5, 23/3, 24/1 and 25/3, so the duties cannot be left to LS.
  - Those Buyer Terms clauses are unenforceable against a Turkish consumer to the extent they contradict mandatory rules (MÖHUK 26/1). As unnegotiated standard terms they are also open to challenge as unfair terms under 6502 art. 5 (read today; 5/2: "kesin olarak hükümsüzdür").
- (iii) **The current flow is consistent**, with three notes:
  - **Durable-medium copy and termination notice.** The operator sends `subscription-started` (52/2; Yön. 5/1, 6), `subscription-cancelled` and `subscription-ended-now` (Yön. 25/1). This is correct for the party that carries the duty. The seller block still lacks an **address and telephone** (Yön. 6/1-(a); MSY 5/1-(c)): this is the recorded launch blocker. Yön. 7 keeps the contract valid but requires the gap to be remedied "derhal".
  - **Refunds.** The operator decides and executes them in the LS dashboard or API. Partial refunds exist for orders and for subscription invoices. LS's discretionary 60-day refunds only add to the consumer, and the webhook already revokes on a full refund (`/refunds` `contractRights.p4`).
  - **Cancellation through LS.** A consumer can cancel in LS's customer portal, or by writing to LS as the Buyer Terms invite. LS ends the subscription at the period end, and the webhook then sends `subscription-cancelled`.
    - Under Yön. 24/1 the provider must carry out a termination request within 7 days. Deferring it to the period end is lawful only as the consumer's choice.
    - The in-app panel still offers "hemen" after such a cancellation, but the e-mail does not say so. A one-sentence fix is in §4.2 (`düşük`).

**The one inconsistency.** `/refunds` `payment.p1` ends with "Ödemeye ilişkin işlemlere Lemon Squeezy Buyer Terms hükümleri de uygulanır."
- That sentence imports into our own refund policy the clauses quoted in §2, each of which contradicts a mandatory provision read today:
  - no refund of unused subscription periods (6502 52/5; Yön. 25/3);
  - the 48-hour notice and "takes effect at the next payment date" (52/4; Yön. 23/3, 24/1);
  - refunds at LS's sole discretion, and a remedy "as determined by Lemon Squeezy" (6502 15/1);
  - prices changing "at any time" (6502 4/2).
- `/refunds` `statutoryRights.p1` already says the policy does not limit non-waivable rights. A generic saving clause does not cure a concrete sentence pointing the consumer at "no refunds on unused subscription periods".
- On this branch the conflict is direct, because `/refunds` `subscription.p2` promises the pro-rata refund. Priority `yüksek` before live keys. Proposed fix: §4.1.

**Risk level.** `düşük` for "who is the seller" once §4.1 ships: the operator owes everything under every reading, and the copy and flow already act on that. Avukat teyidi gerekir, but not as a blocker, for:
- (a) whether LS is a co-sağlayıcı, an intermediary or neither, which matters only for recourse and indemnity between the operator and LS (LS's seller terms §10.2 make the seller indemnify LS);
- (b) the MÖHUK 26 mechanics for a US reseller;
- (c) the residual points in §5.

### 3.2 R9: MSY 15/1-(h) in a multi-right order

**Reading A** (the 2026-10-14 position): the first approved spend ends cayma for the whole order.
- 15/1-(h) speaks of "ifasına başlanan hizmetlere ilişkin **sözleşmeler**". The exception is framed per contract, and one order is one contract: 6502 48/1, and MSY 9/2 runs the period from "sözleşmenin kurulduğu gün".
- Once performance of that contract has begun with consent, the contract is outside cayma.

**Reading B**: cayma survives for the unused rights.
- The purpose of (h) is that a performed service cannot be given back. The unused rights can.
- The regulation's goods rule points the same way. For "tek sipariş konusu olup ayrı ayrı teslim edilen mallar" the period runs from the **last** delivery (MSY 9/3-(a)), so a split performance of one order does not consume the right for the rest.
- A hakem heyeti inclined to read consumer rules in the consumer's favour could well adopt B. I found no decision either way.

**The reading I hold.**
- A is the better reading of the text: the exception is drafted per contract, and the regulation gives no rule splitting one service contract into units.
- I do not hold it with enough confidence to let the copy depend on it. Avukat teyidi gerekir, as before.

**Is today's copy correct under both readings? No; only under A.** These sentences say cayma ends for the **whole purchase**:
- `legal.refunds.articles.contractRights.p2` ("o satın alma için cayma hakkı sona erer");
- `contractRights.p3` ("Cayma hakkı sona erdikten sonra da");
- `dashboard.contractScreen.pdf.purchaseInfo.i3` ("bu satın alma için cayma hakkın ödemeyle sona erer");
- `immediateConsentLabel` ("bu satın alma için cayma hakkımın ödemeyle sona ereceğini");
- `spendConsentLabel` ("o hakkın alındığı satın alma için cayma hakkımın sona erdiğini");
- `billing.rights.info.i4` ("ilk hakkı … kullandığında cayma hakkın sona erer");
- `billing.rights.consentLabel` ("ilk hakkı kullandığımda cayma hakkımın sona ereceğini").

**What goes wrong under B.**
- Those sentences are incorrect cayma information (MSY 5/1-(g),(h)).
- MSY 10/1 then frees the consumer from the 14-day period for the unused rights, until one year after it ends. "14 günden sonra iade yapılmaz" (`contractRights.p5`, `purchaseInfo.i4`, `billing.rights.info.i4`) would not hold for unused rights in that year.
- A consent box that makes the consumer acknowledge losing cayma over rights not yet performed would also be read as an attempted waiver beyond 15/1-(h).
- Exposure per case: unused rights × the unit price, for up to about 12½ months. The amount is small, but it is real and the fix costs nothing.

**These are already correct under both readings:**
- `contractRights.p1` (cayma when nothing is used), `p4` and `p5`;
- `purchaseInfo.i4`, `billing.rights.info.i3`, Terms `refunds.p2` and `pricing.paymentNote`.

None of them asserts the whole-order loss.

**Why the fix costs nothing.**
- With a flat unit price, the contractual proportional refund already gives exactly what B would: the same amount (unused × unit price paid), the same 14-day window, and the same timing (MSY 12/3–4: 14 days from the request, the same instrument, one payment).
- The only thing that differs between the readings is the **sentence about cayma**. So the copy should make no claim that is false under B.
- **Option 1 (recommended).**
  - Say plainly that a used right loses cayma, and that the unused rights keep it for 14 days from purchase.
  - Under A this is a contractual extension, which MSY 15/1's opening words ("Taraflarca aksi kararlaştırılmadıkça") allow. Under B it is the statute.
  - The information is complete under both, so MSY 10/1 cannot be triggered.
  - Mechanics, amounts and code stay the same.
  - It reverses only the 2026-10-14 **label** decision ("orantılı iade, not cayma"). That decision was made for pack pricing, where A and B gave different amounts, and that reason is gone.
- **Option 2.**
  - Keep the "orantılı iade" label; replace each whole-purchase assertion with "o hak için"; and make `p3` start without "Cayma hakkı sona erdikten sonra da".
  - Correct under both readings in substance.
  - Under B a heyet could still say the unused-rights right was described but not *called* cayma. Weaker than Option 1, but acceptable.

## 4. Proposed copy

Format: **key** → proposed text. Shipped text is in `messages/tr.json` on this branch.

Legal pages carry no figure, no "biz" and no future tense; app surfaces use "sen". **No article number is printed.**

### 4.1 R13: `legal.refunds.articles.payment.p1` (`yüksek`, before live keys)

Current (branch):
> Ödemeler, Merchant of Record ve ödeme işleyen taraf olarak Lemon Squeezy aracılığıyla alınır. Lemon Squeezy sözleşme hakkı ve abonelik ödemelerini tahsil eder; iadeler de Lemon Squeezy üzerinden yapılır. Ödemeye ilişkin işlemlere Lemon Squeezy Buyer Terms hükümleri de uygulanır.

**Proposed (recommended):**
> Ödemeler, Merchant of Record ve ödeme işleyen taraf olarak Lemon Squeezy aracılığıyla alınır. Lemon Squeezy sözleşme hakkı ve abonelik ödemelerini tahsil eder; iadeler de Lemon Squeezy üzerinden yapılır. Cayma, aboneliğin sona erdirilmesi ve iade talepleri bu Politika'da gösterilen yollarla iletilir ve bu Politika'ya göre sonuçlandırılır. Lemon Squeezy'nin alıcı koşullarında (Buyer Terms) bu Politika'dakinden veya tüketici mevzuatından tüketici aleyhine farklı bir hüküm bulunması, bu Politika'daki ve tüketici mevzuatındaki hakları ortadan kaldırmaz.

**Alternative:** delete the last sentence of the current text and add nothing. This is simpler, but the consumer still meets the Buyer Terms at checkout and is not told which text governs.

**`main` (live page, single-PDF wording):** if a fix is wanted before this branch ships, use the same text with "sözleşme hakkı ve abonelik ödemelerini" → "ödemeyi" and with "aboneliğin sona erdirilmesi" dropped. No sale is possible on Production today, so shipping it with this branch is enough.

Not proposed: Terms `plans.p6`, Privacy `processors.*` and `transfers.p2`. They name LS as Merchant of Record and payment processor, which LS's documents confirm, and they incorporate nothing.

### 4.2 R13: `subscription-cancelled` e-mail body (Resend dashboard; `düşük`)

Add after `p2`:
> Aboneliğinin bu tarihten önce, hemen sona ermesini istersen bunu Planlar ve haklar sayfasından seçebilir ya da destek@sozlesmeai.com adresine yazabilirsin; bu durumda ödenmiş dönem ücretinin kalan günlere düşen kısmı, sona erme tarihinden itibaren 15 gün içinde iade edilir.

Why: a cancellation made in LS's portal, or by writing to LS, is applied at the period end without offering the choice. This e-mail is the operator's one sure contact point. Under Yön. 24/1 a termination request is carried out within 7 days unless the consumer prefers the period end. The in-app "hemen" button already exists in that state.

### 4.3 R9, Option 1 (recommended): cayma kept for the unused rights

**`legal.refunds.articles.contractRights.p1`**
> Sözleşme hakkı satın alımında cayma süresi, satın alma tarihinden itibaren on dört gündür. Bu süre içinde satın almadaki kullanılmamış haklar için cayma hakkı kullanılabilir; bu durumda ödenen tutarın kullanılmamış haklara düşen kısmı iade edilir ve satın almanın kullanılmamış hakları kapanır. Satın almadaki haklardan hiçbiri kullanılmamışsa ödenen tutarın tamamı iade edilir.

**`contractRights.p2`**
> Bir hak, PDF belgesinin hemen açılmasına onay verilerek bir sözleşme için kullanıldığında o hak için cayma hakkı sona erer; satın almadaki kullanılmamış haklar için cayma hakkı satın alma tarihinden itibaren on dört gün boyunca devam eder. Satın alma bir sözleşmenin ekranından yapılmışsa, haklardan biri ödeme alındığında o sözleşme için kullanıldığından bu hak için cayma hakkı ödemeyle sona erer.

**`contractRights.p3`**
> Kullanılmamış haklara düşen tutar, satın alma için ödenen tutardan, kullanılan her hak için satın alma sırasında bir hak için ödenen fiyatın düşülmesiyle bulunur; bu tutar sıfırın altına inmez. İade yapıldığında satın almanın kullanılmamış hakları kapanır; kullanılmış haklarla açılmış sözleşmeler açık kalır.

**`contractRights.p4`, `p5`**: unchanged.

**`legal.refunds.articles.request.p1`**
> Cayma hâlinde iade, talebin ulaştığı tarihten itibaren on dört gün içinde yapılır; iade tutarı, iadenin yapıldığı andaki kullanılmamış hak sayısına göre hesaplanır ve talebe verilen yanıtta bildirilir. Aboneliğin hemen sona erdirilmesinde iade, sona erme tarihinden itibaren on beş gün içinde yapılır. İadeler Lemon Squeezy üzerinden, ödemenin yapıldığı ödeme aracına tek seferde yapılır.

**`dashboard.contractScreen.pdf.purchaseInfo.i3`**
> Bu satın almada haklardan biri ödeme alınır alınmaz bu sözleşme için kullanılır; bu nedenle o hak için cayma hakkın ödemeyle sona erer.

**`purchaseInfo.i4`**
> Kullanılmamış hakların için satın alma gününden itibaren 14 gün içinde cayma hakkını kullanabilirsin: ödediğin tutardan, kullanılan her hak için satın alırken bir hak için ödediğin fiyat düşülür, kalan tutar iade edilir ve bu satın almanın kullanılmamış hakları kapanır. Yalnızca 1 hak alırsan o hak bu sözleşme için kullanıldığından iade yapılmaz. 14 günden sonra iade yapılmaz; teknik hata ve mükerrer ödeme bunun dışındadır.

**`immediateConsentLabel`** (box ii; one thing only)
> Ödeme alınır alınmaz haklarımdan birinin bu sözleşme için kullanılmasını ve PDF'inin hemen açılmasını istiyorum. Bu nedenle bu hak için cayma hakkımın ödemeyle sona ereceğini biliyorum.

**`spendConsentLabel`**
> Bu sözleşmenin PDF'inin hemen açılması için haklarımdan birinin kullanılmasını istiyorum. Hak kullanıldığında bu hak için cayma hakkımın sona erdiğini biliyorum. <link>İade Politikası</link>

**`billing.rights.info.i3`**
> Satın aldığın günden itibaren 14 gün içinde, bu satın almadaki kullanılmamış hakların için cayma hakkını kullanabilirsin. Hiç hak kullanmadıysan ödediğin tutarın tamamını geri alırsın.

**`billing.rights.info.i4`**
> Bir hakkı bir sözleşme için kullandığında o hak için cayma hakkın sona erer. Cayma hâlinde ödediğin tutardan, kullanılan her hak için satın alırken bir hak için ödediğin fiyat düşülür, kalan tutar iade edilir ve bu satın almanın kullanılmamış hakları kapanır. 14 günden sonra iade yapılmaz; teknik hata ve mükerrer ödeme bunun dışındadır.

**`billing.rights.consentLabel`**
> Satın almadan önceki bilgileri okudum. Bir hakkı kullandığımda o hak için cayma hakkımın sona ereceğini biliyorum. <link>İade Politikası</link>

**Terms `refunds.p2`**: first sentence only (the rest unchanged):
> Sözleşme haklarında, satın alma tarihinden itibaren on dört gün içinde İade Politikası'nda gösterilen yöntemle kullanılmamış haklar için cayma hakkı kullanılabilir; kullanılmış haklar için ve bu süreden sonra iade yapılmaz.

**`pricing.paymentNote`**: may stay as it is ("orantılı iade" is a true description under both readings), or replace "orantılı iade yapılır" with "cayma hakkı kullanılabilir" for one vocabulary.

### 4.4 R9, Option 2: keep the "orantılı iade" label

Same as Option 1 for `purchaseInfo.i3`, `immediateConsentLabel` and `spendConsentLabel`, plus:

- **`contractRights.p2`**:
  > Bir hak, PDF belgesinin hemen açılmasına onay verilerek bir sözleşme için kullanıldığında o hak için cayma hakkı sona erer. Satın alma bir sözleşmenin ekranından yapılmışsa, haklardan biri ödeme alındığında o sözleşme için kullanıldığından bu hak için cayma hakkı ödemeyle sona erer.
- **`contractRights.p3`**: replace "Cayma hakkı sona erdikten sonra da, satın alma tarihinden" with "Haklardan bir kısmı kullanılmış olsa da, satın alma tarihinden"; the rest unchanged.
- **`billing.rights.info.i4`**: replace the first sentence with "Bir hakkı bir sözleşme için kullandığında o hak için cayma hakkın sona erer." and delete "yine" from the second; the rest unchanged.
- **`billing.rights.consentLabel`**:
  > Satın almadan önceki bilgileri okudum. Bir hakkı kullandığımda o hak için cayma hakkımın sona ereceğini ve kullanılmamış haklarım için iadenin orantılı yapılacağını biliyorum. <link>İade Politikası</link>
- `contractRights.p1`, `request.p1`, `purchaseInfo.i4`, `billing.rights.info.i3`, Terms `refunds.p2`: unchanged.

### 4.5 Moving parts when applying (owner/dev)

- **Consent version.** `PDF_CONSENT_POLICY_VERSION` (`src/lib/payments/consent.ts`) bumps in the same change: the spend and purchase consent texts change under either option.
- **Dates.** `legal.refunds.lastUpdated` and `legal.effectiveDate` move to the deploy day.
- **Option 1 only.** `docs/billing.md` "Refunds" and the 2026-10-14 decision line ("orantılı iade, not cayma") are rewritten to "cayma kept for unused rights (contractual under reading A)". No code or migration changes: `record_rights_refund(partial)` already closes the unused rights and keeps the spent ones.
- **Gates.** `npm run check:i18n` → `rm tsconfig.tsbuildinfo` → `npx tsc --noEmit`. The e2e specs read visible text and may need the new strings.

## 5. Risks

| # | Priority | Risk | Fix |
| --- | --- | --- | --- |
| R13-a | `yüksek` before live keys (text live but inert on `main`) | `/refunds` `payment.p1` incorporates LS Buyer Terms clauses that contradict 6502 52/4–5, 15/1, 4/2 and Abonelik Yön. 23/3, 24/1, 25/3. | §4.1 |
| R13-b | `düşük` | A cancellation made through LS's portal or LS support is applied at the period end without the "hemen" choice (Yön. 24/1). | §4.2; the in-app "hemen" button already exists. |
| R13-c | `düşük` | **Hosted checkout.** Our pre-contract block sits one step before LS's pay button. MSY 6/2-(a) wants it "hemen önce" the payment obligation, and 8/1 wants the payment-obligation notice at the button, which is LS's page, unverified in Turkish. Nothing better is possible with hosted checkout. | Keep the block directly above our button (already so); verify LS's button label in a test-mode run. |
| R13-d | `düşük` (noted, not analysed) | 6502 art. 4/2 ("koşullar … tüketici aleyhine değiştirilemez") against Terms `plans.p5` (subscription price change with 30 days' notice and a free exit). 52/4's second sentence presupposes a provider's change of terms, with a termination right as the remedy. The notice-and-exit design is the usual reading, but it is not settled. | Avukat teyidi gerekir; no copy change proposed. |
| R13-e | carried over | Seller identity in the pre-contract information and the subscription contract: the operator's open address, telephone and VKN are empty (MSY 5/1-(b),(c); Abonelik Yön. 6/1-(a)). LS's identity is shown on LS's own checkout page (not verified in Turkish). | Existing launch blocker (`legal.entity.address`, `phone`, `taxOffice`). |
| R13-f | lawyer, not blocking | Whether LS is a co-sağlayıcı (limb 2), an intermediary, or neither. This bears on recourse and indemnity (LS seller terms §10.2), not on the consumer copy. | Avukat teyidi gerekir. |
| R9 | `düşük–orta` | Under reading B, today's "cayma ends for the whole purchase" sentences are incorrect cayma information, and MSY 10/1 extends the period for the unused rights by up to a year. | §4.3 (Option 1) or §4.4 (Option 2), copy only. |

## 6. Owner decisions needed

1. **R13-a:** apply §4.1 (recommended) or the alternative (delete the sentence) on this branch. Optionally hotfix `main` first; that is not needed while Production cannot take a payment.
2. **R9:** Option 1 (cayma kept for unused rights; recommended) or Option 2 (keep the "orantılı iade" label). Either one moves `PDF_CONSENT_POLICY_VERSION`.
3. **R13-b:** add the §4.2 sentence to the `subscription-cancelled` template in the Resend dashboard.
4. **R13-c:** in the next Lemon Squeezy test-mode run, note the pay-button label and the receipt's support link for a Turkish buyer (does the link reach `destek@` or LS support?). `request.i1` names that link as a refund channel.
5. **Lawyer:** R13-d, R13-f and the residual R9 question. None blocks this branch.

## 7. Watch list (done in this run)

`docs/legal/watchlist.json`:
- **new** `abonelik-yon` (`7/20480/5`, "ABONELİK SÖZLEŞMELERİ YÖNETMELİĞİ"), articles 2, 4, 5, 6, 13, 22, 23, 24, 25;
- **new** `reklam-yon` (`7/20435/5`, "TİCARİ REKLAM VE HAKSIZ TİCARİ UYGULAMALAR YÖNETMELİĞİ"), articles 7, 13, 14, 29;
- **new** `mohuk` (`1/5718/5`). Its `expectTitle` is "MİLLETLERARASI ÖZEL HUKUK VE USUL HUKUKU", because the title wraps before "HAKKINDA KANUN" in the page text. Article 26; `number` "5718", so gazette amendments hit;
- `tkhk` + 3, 52, 73/A. The script keys "MADDE 73/A-" as `73/A`, like Noterlik `61/A`;
- `msy` + 4, 6, 7, 8, 9, 10, 12, 12/A;
- `usedBy` updated for `tkhk` and `msy`.

Arts. 3 (6502), 4 and 12/A (MSY), 4 (Abonelik Yön.) and MÖHUK 26 go beyond the 2026-10-14 §7 list. R13 rests on them, and the watch list's own rule is "when a row is added [to statutes.md], add its article here".

Order kept:
1. Run without the flag → exit 1, only the 25 new articles missing a snapshot. The existing 6502 16, 48 and MSY 5, 15, 20 were unchanged.
2. Dry run of `--update-snapshots` into a scratch copy, compared byte-for-byte with the texts read for §2 → all 30 identical.
3. The real `--update-snapshots`. Only the `fetchedAt` dates of `tkhk`/`msy` moved among existing entries; no hash changed.
4. Gate without the flag → 30 unchanged, exit 0. Full `--skip-gazette` → 91 unchanged, exit 0.

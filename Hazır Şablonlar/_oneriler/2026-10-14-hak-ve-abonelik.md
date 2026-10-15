# Sözleşme hakkı (adetli) ve Aylık Sınırsız abonelik: hukuk okuması ve metin önerisi (2026-10-14)

Mode: `audit`-style copy review. This file is the only deliverable; it is a proposal.
Branch: `feat/rights-subscription`.

Nothing else was edited: no template, message, `documents.ts`, prompt or migration. The
main session applies whatever the owner approves.

The base is the pack memo (`git show f3b129d:"Hazır Şablonlar/_oneriler/2026-10-14-belge-paketleri.md"`)
together with the owner's decisions of 2026-10-14. Those decisions are taken as settled and
are not argued again here:
- the unit is called "sözleşme hakkı";
- one right is spent on a contract's first PDF, with the spend checkbox;
- rights never expire;
- the 14-day proportional refund is "orantılı iade", not "cayma" (reading A);
- the purchase checkbox sits directly above the buy button;
- on closure the user is told the unused count first, and the rights then end;
- the pack memo's p4 (refund if the Service ends) is rejected;
- prices are shown VAT-inclusive only, with no struck-through price;
- legal pages carry no price figures.

## 0. Conclusions in short

1. **Free quantity (1..100).** The pack memo's analysis carries over unchanged:
   - one order is one distance contract;
   - there are 14 days from purchase;
   - the statutory right to withdraw (cayma) ends at the first approved spend (MSY 15/1-(h), reading A);
   - after that, the proportional refund is contractual.

   **What changed, and it helps:**
   - The unit price is flat and equals the price actually charged per right (`unit_price_kurus`). So "paid − used × unit price" equals "unused × unit price paid". Reading A and reading B now give the **same amount**, and the pack memo's `orta` risk (a deduction that might count as a penalty) disappears.
   - The step "refund only after the user confirms the amount" is no longer needed. With a flat price nothing of value is lost, so the refund can follow the statutory timetable (MSY 12/3–4: 14 days, the same card, one payment).
   - The reading-A caveat is kept. Avukat teyidi gerekir, but at `düşük`.
2. **Buying from a contract screen** (purchase + one spend on payment) is acceptable. It needs **two separate boxes, neither pre-ticked, both above the button**:
   - (i) confirmation of the pre-contract information (MSY 7/1);
   - (ii) express consent to immediate performance for *this* contract (MSY 15/1-(h)). This box must say that cayma for that order ends **on payment**.

   With N = 1 the result equals the old single-PDF model: no withdrawal and no refund, apart from technical error or duplicate payment.
3. **Subscription: three `yüksek` points.**
   - **(a) No "no refund on cancellation" sentence anywhere.** 6502 art. 52/5 obliges the provider to refund "ödenmiş olan ücretin geri kalan kısmını kesinti yapmaksızın" within 15 days of the termination taking effect, and Yön. 24/1 requires a termination request to be carried out within 7 days. So the user must be able to choose: end **at period end** (no refund is due, because nothing remains) **or end now** with a pro-rata refund of the remaining days.
   - **(b) Indefinite-term wording.** A fixed-term contract that renews itself is prohibited (52/3, Yön. 13/1). If the subscription read as "1 month, auto-renewing", Yön. 13/2 would make every renewal charge unclaimable.
   - **(c) Durable-medium copies.** The subscription contract must reach the consumer on a durable medium (52/2, Yön. 5/1), and so must the notice that it has been terminated (Yön. 25/1). In practice that means two e-mails we send ourselves. Whether Lemon Squeezy's own mails satisfy this is unverified.
4. **Subscription withdrawal:** 14 days in principle (MSY 9/1–2). It ends when the subscription starts with the consumer's prior consent (15/1-(h)), which is the second box at subscription checkout. The cancellation right in 52/4 and the refund of the remainder in 52/5 are separate rights and survive.
5. **"Sınırsız"** may be used only next to its qualifier, in the same visual unit: unlimited **first-PDF unlocks**, while the 5-per-24-hour creation cap and the per-contract AI limits apply to everyone. Do **not** use:
   - "sınırsız risk analizi" or "öncelikli destek" (no mechanism behind either);
   - free-for-all features listed as subscription features;
   - "istediğin zaman iptal" as a feature bullet. Annex A-9 of the Reklam Yön. makes presenting a statutory right as a distinguishing feature of the offer deceptive per se.
6. **"İlk ay X ₺, sonra aylık Y ₺"** is safe as a **two-part price** when (a) it carries no "indirim", "%", "kampanya" or struck-through Y, (b) both figures are VAT-inclusive and in the same field, (c) any once-only condition is stated, and (d) it has no time limit. If the owner frames it as a campaign, or puts an end date on it, then m.14/1 applies: the start and end dates and the genuine previous price (m.14/3 for services: the price immediately before the discounted one) must be shown.

   Lemon Squeezy's checkout shows a "discount" line, and that residual risk is `orta`. **"En avantajlı": do not use it** (m.7/5, m.9/1, m.29/2-c).
7. **Carried over, not resolved:**
   - Lemon Squeezy as Merchant of Record may be the legal "satıcı/sağlayıcı";
   - `legal.entity.address` is empty, and a **telephone number** is now also required (MSY 5/1-(c); Abonelik Yön. 6/1-(a));
   - the charged amount can drift by a few kuruş from the price on screen.

## 1. Inputs read (this run)

- The pack memo (f3b129d) and the copy drafted for packs.
- `Txt.md` (owner's brief; superseded where it says "kontör", "KDV Hariç", "üstü çizili", "En avantajlı", and in its feature list).
- `docs/billing.md` (working tree).
- `supabase/migrations/20261015120000_contract_rights_subscriptions.sql` (unapplied): its header, `contract_right_purchases`, `workspace_subscriptions`, `workspace_subscription_id`, `record_rights_refund`, `spend_contract_right`, `unlock_contract_with_subscription` and the purge rules.
- `src/components/billing/billing-panel.tsx`, `rights-quantity-picker.tsx`, `draft-panel.tsx` (purchase and spend steps), `pricing-section.tsx`, `pricing-rights-card.tsx`.
- `src/app/api/billing/subscription/[action]/route.ts` and the webhook route.
- `supabase/migrations/20260926110000_daily_contract_limit.sql` (5 per user per rolling 24 h).
- The current `messages/tr.json` keys named in the task, and `src/components/legal/documents.ts`.

Facts from the code that the copy relies on:

- **Rights.**
  - `quantity` is 1..100 per order. `unit_price_kurus` is written from the Lemon Squeezy order item, so the refund uses the price actually charged.
  - Spending takes rights from the **oldest** purchase first (FIFO).
  - Rights belong to the **workspace**. Viewers cannot buy.
  - If the order started on a contract screen, one right is spent on that contract in the same transaction as the payment.
- **Refund of a rights order.**
  - A full refund closes the purchase and every PDF right opened from it.
  - A partial refund closes the unused rights; the spent ones stay.
- **Subscription.**
  - It counts as active when its status is `active`, `on_trial` or `past_due`, or when it is `cancelled` with `ends_at` still in the future.
  - With an active subscription, a contract's first PDF unlocks with no click and no right spent, and **stays unlocked after the subscription ends**.
  - `subscription_payment_refunded` only logs, so contracts unlocked in that period stay unlocked.
  - In-app cancellation calls Lemon Squeezy and ends the subscription at `ends_at` (the end of the period). There is **no immediate-termination path** today.
- **Account closure.** `close:account` refuses while a subscription is not cancelled.

## 2. Statute verification (2026-10-14, this run)

The sources were read verbatim:
- mevzuat.gov.tr consolidated texts via `MevzuatFihristDetayIframe`, fetched with a browser User-Agent (without it the server hangs): 6502 (`MevzuatTur=1&MevzuatNo=6502`), MSY (`7/20237`), **Abonelik Sözleşmeleri Yönetmeliği (`7/20480`)** and **Ticari Reklam ve Haksız Ticari Uygulamalar Yönetmeliği (`7/20435`)**. The last two numbers were found by scanning, and their titles were checked.
- The Haksız Şartlar Yönetmeliği, from its original Resmî Gazete text (17.06.2014/29033, `resmigazete.gov.tr/eskiler/2014/06/20140617-8.htm`). No consolidated copy was read.

| Provision | Verbatim / substance | Bearing |
| --- | --- | --- |
| **6502 art. 52/1–7** | (1) definition. (2) a copy of a written or distance subscription contract "kâğıt üzerinde veya kalıcı veri saklayıcısı ile tüketiciye verilmesi zorunludur". (3) "Belirli süreli abonelik sözleşmelerine sözleşmenin belirlenen süre kadar uzayacağına ilişkin hükümler konulamaz…". (4) An indefinite contract may be terminated "herhangi bir gerekçe göstermeksizin ve cezai şart ödemeksizin istediği zaman"; the provider "sözleşmenin tesis edilmesini sağlayan yöntemden daha ağır koşullar içeren bir yöntem belirleyemez". (5) The provider carries out the termination within the regulation's periods; "fesih bildiriminin hüküm ifade etmesinden itibaren on beş gün içinde tüketici tarafından ödenmiş olan ücretin geri kalan kısmını kesinti yapmaksızın iade etmekle yükümlüdür". (6) An uninterrupted system for termination requests. | Subscription: §3.2. **The research note "52, not 51" is confirmed.** |
| **Abonelik Yön. 2/2** | Outside electricity, water, gas and e-communications "yalnızca 5 inci, 6 ncı, 7 nci, 8 inci, 13 üncü, 22 nci, 23 üncü, 24 üncü ve 25 inci maddeleri uygulanır". | **Research note confirmed.** Arts. 9–12, 14–21 and 26 do not apply, including the payment-notice rules in 19–20. |
| Abonelik Yön. 5 | (1) A subscription contract is compulsory, and a copy goes to the consumer "kâğıt üzerinde veya kalıcı veri saklayıcısı ile". (2) At least 12-point type, plain language. | Durable-medium copy: an e-mail. |
| Abonelik Yön. 6/1–2 | Compulsory content. Items (e), (f), (g), (ı), (k) and (m) are not needed outside utilities. What remains: (a) name/trade name, **open address, telephone**, MERSİS if any; (b) subject and duration if any; (c) date; (ç) start date; (d) total price incl. all taxes; (ğ) force majeure if stated; (h) rights under 6502 art. 11 or 15 for faulty performance; (i) other mandatory charges; (j) consequences of default; (l) termination and its consequences; (n) consumer court / arbitration committee. | The Terms subscription article + confirmation e-mail (§4.6, §5 R3). |
| Abonelik Yön. 7 | A missing item from art. 6 does not affect validity. The drafter remedies it at once, without charge; otherwise the consumer may terminate without any penalty. | Lowers the stakes of R3; does not remove the duty. |
| Abonelik Yön. 8/2 | Charging starts with actual provision; "ön ödemeli hizmetlerde bu fıkra hükmü uygulanmaz". | Prepaid monthly billing is fine. |
| **Abonelik Yön. 13/1–2** | (1) = 6502 art. 52/3. (2) If service continues after the end of a fixed term without the consumer's request or approval, "hiçbir bedel talep edemez". | Why the wording must be indefinite-term (R2). |
| Abonelik Yön. 22/1, 22/4 | (1) Indefinite contracts: termination at any time, without reason or penalty. (4) A termination system "kesintisiz olarak açık". | In-app cancel plus e-mail. |
| **Abonelik Yön. 23/1, 23/3** | (1) Notice on paper or a durable medium suffices. (3) No method "sözleşmenin tesis edilmesini sağlayan yöntemden daha ağır koşullar içeren veya tüketicinin sözleşmeyi feshetmesini zorlaştıran". | In-app; one dialog; no retention maze (R6). |
| **Abonelik Yön. 24/1** | "…satıcı veya sağlayıcı, tüketicinin fesih talebini, bildirimin kendisine ulaştığı tarihten itibaren en geç yedi gün içinde yerine getirmekle yükümlüdür." | Immediate-termination option (R1). |
| **Abonelik Yön. 25/1–3** | (1) The provider notifies the consumer of the termination in writing or on a durable medium. (2) After the deadline no charge, even if the service was used. (3) Within 15 days of the termination taking effect, "ödenmiş olan tutarın geri kalan kısmını … kesinti yapmaksızın iade". | Cancellation e-mail; pro-rata refund. |
| MSY 5/1-(a),(b),(c),(d),(g),(ğ),(h),(k); 5/4 | (k) as amended RG 24.05.2025/32909: consumer arbitration committee, **or consumer court with the mediation precondition of 6502 art. 73/A**. **5/4**: "toplam fiyatın, belirsiz süreli sözleşmelerde … her faturalama dönemi bazında toplam masrafları içermesi zorunludur." | Pre-purchase blocks; Terms `law.p3` (R9). |
| MSY 6/2-(a),(b) | (a) Items (a), (d), (g) and (h) shown "bir bütün olarak, tüketicinin ödeme yükümlülüğü altına girmesinden hemen önce". **(b) Accepted payment methods** stated "en geç tüketici siparişini vermeden önce". | The block sits directly above the button and names the payment methods. |
| MSY 7/1, 8/1 | 7/1: the consumer confirms the pre-contract information, "Aksi halde sözleşme kurulmamış sayılır". 8/1: immediately before the order is confirmed, the consumer is told that the order means an obligation to pay. | Box (i); Lemon Squeezy's pay button. |
| MSY 9/1–2, 10/1 | 14 days; for services, from the day the contract is concluded. Missing information extends the period by up to one year. | As in the pack memo. |
| MSY 12/3–4 | Services: "tahsil edilen tüm ödemeleri" within 14 days of the notice; the same payment instrument; one payment; no cost to the consumer. | Timetable for withdrawal and the proportional refund. |
| MSY 15/1 opening words, (ğ), (h) | "Taraflarca aksi kararlaştırılmadıkça …"; (h) "Cayma hakkı süresi sona ermeden önce, tüketicinin onayı ile ifasına başlanan hizmetlere ilişkin sözleşmeler." | Rights spend; subscription start. |
| 6502 art. 13–15 | 13: faulty service (including features stated in ads or on the web portal). 15: the consumer's elective rights (re-performance, price reduction, termination…). | Abonelik Yön. 6/1-(h) information. |
| 6502 art. 73/A/1 | Before suing in a consumer court, applying to a mediator is a condition of the action, except for disputes within the arbitration committee's jurisdiction. | Terms `law.p3` (R9). |
| **Ticari Reklam Yön. 13/1, 13/2, 13/4, 13/9** | (1) No misleading through "eksik bilgi … veya anlam karışıklığı". (2) The price shown must be "tüm vergiler dâhil toplam satış fiyatı". (4) In TL / ₺. (9) "Fiyatın geçerliliği ile ilgili bir süre … var ise, bu süre … açıkça belirtilir." | VAT-inclusive; the intro price and the price after it together; dates if the price is time-limited. |
| **Ticari Reklam Yön. 14/1, 14/2, 14/3, 14/7** | (1) Any wording or image showing a discount needs the "indirimden önceki fiyat, indirimli satışın başlangıç ve bitiş tarihleri". (2) No impression of a larger discount than real. (3) (amended RG 01.07.2026/33297) for **services**, the previous price is "indirimli fiyattan bir önceki fiyat". (7) (added by the same amendment) conditional-sale ads, where a discount or benefit depends on buying an amount or performing a transaction, are subject to this article. **The amendment is in force from 01.08.2026** (footnote (3) of the consolidated text). | §3.3. |
| Ticari Reklam Yön. 7/5-(b),(ç); 9/1; 29/2-(a),(b),(c); EK A-7, A-9 | Ads must not mislead about the qualities of the service or its real total price (7/5). The advertiser proves its claims (9/1). Deceptive acts: the content of the service, the scope of commitments, "belirli bir fiyat avantajı" (29/2). Per se deceptive: false limited-time pressure (A-7), and "Kanunun tüketiciye tanıdığı hakları ticari uygulamada bulunanın önerisinin ayırdedici bir niteliği olarak göstermek" (A-9). | "Sınırsız", features, "En avantajlı", "istediğin zaman iptal". |
| Haksız Şartlar Yön. 6/2–3; EK-1(1)(ç),(e),(f),(ğ),(h),(ı) | 6/2: no review of the price/performance balance if the wording is clear. 6/3: unclear wording is read in the consumer's favour. EK-1: (ç) retention when the consumer withdraws, without reciprocity; (e) arbitrary termination by the drafter, or keeping what was received for unperformed obligations after the drafter terminates; (f) termination of an indefinite contract without reasonable notice, save for just cause; (ğ) terms not knowable before contracting; (h) unilateral change of terms "sözleşmede belirtilen haklı bir sebep olmaksızın"; (ı) unilateral change of the service's qualities without just cause. | Price and limit changes; operator termination; closure. |

**Not verified, so cited nowhere in the proposed text:**
- the Reklam Kurulu's practice on "sınırsız" with fair-use limits (no decision located);
- Lemon Squeezy's buyer terms, its subscription e-mails (receipt, renewal reminder, cancellation), its accepted payment methods for Turkish buyers, and whether a discount code can be limited to once per customer;
- the consolidated Haksız Şartlar Yönetmeliği.

None of the proposed legal-page text prints an article number. The substance is stated in plain words.

## 3. Analysis

### 3.1 Free quantity, and buying from a contract screen

**Rule.**
- One order is one distance contract (6502 art. 48/1; MSY 9/2: the period runs from conclusion).
- Pre-contract information comes first (MSY 5/1, 6/2-(a)), and the consumer confirms it (7/1).
- The withdrawal exception is "ifasına başlanan hizmet" with the consumer's approval (15/1-(h)).

**Conclusion.**
- The quantity changes nothing in the structure. Spending a right is performance of the order, not a new contract.
- Under reading A, the first approved spend ends cayma for the whole order. The remaining rights carry the contractual proportional refund until day 14.
- Because every right in an order costs the same (`unit_price_kurus`), the refund "paid − used × unit price" equals what was paid for the unused rights. That is exactly what reading B would award as a statutory refund. The only difference left under B is **timing**: the refund is due within 14 days of the request, to the same card, in one payment (MSY 12/3–4). §4.5 `request.p1` adopts that timing.
- The pack memo's "refund only after the user confirms the amount" step was there because a pack refund could forfeit documents worth more than the refund. With a flat price that cannot happen, so the step can go.

**Risk:** `düşük` (was `orta`). Avukat teyidi gerekir for reading A; the flat price makes it nearly academic.

**Pre-purchase block: what changes with quantity.**
- (a) The **total for the chosen quantity**, VAT-inclusive, must be inside the block that sits directly above the button (MSY 5/1-(d), 6/2-(a)). The picker's total line is that element and must stay adjacent.
- (b) Accepted payment methods (6/2-(b)). This item is new; it was missing from the pack memo.
- (c) The account-closure rule (Option 1, owner's decision). It is a standard term the consumer must be able to know before paying (Haksız Şartlar EK-1(ğ)), so it goes in the block.

**Contract-screen purchase (combined consent).**
- Acceptable. Bundling the information confirmation with the immediate-performance consent into **one** box is not: the consent in 15/1-(h) must be the consumer's own act, and 6/3 reads any ambiguity in the consumer's favour.
- So use two boxes, unticked by default, each saying one thing, both above the button. The button stays disabled until both are ticked, as the code already does.
- Box (ii) names **this** contract and states the consequence: cayma for this order ends on payment.
- The block also says that one of the N rights is used immediately and the rest stay in the account.
- With N = 1 there is no refund: the one right is used, so used × unit price = paid. Technical error and duplicate payment still give a full refund. The info line says this plainly.

**What the product must do:** use the copy in §4.2. `PURCHASE_INFO_KEYS` and `RIGHTS_INFO_KEYS` grow from 4 to 6 items.

### 3.2 "Aylık Sınırsız" subscription

**(a) Contract type and term.**
- An indefinite subscription billed monthly is lawful.
- A fixed one-month term that renews itself is not (52/3; Yön. 13/1). If the text could be read that way, Yön. 13/2 would bar the price of every renewal.
- **Wording:** "belirsiz süreli; iptal edilene kadar her ay yenilenir". Never "1 aylık abonelik otomatik uzar".
- `yüksek` (drafting).

**(b) Withdrawal (cayma).**
- Distance service: 14 days from conclusion (MSY 9/1–2).
- Performance starts at payment, with the second box ticked at checkout, so 15/1-(h) applies and cayma ends when the subscription starts.
- The consumer must be told this **before** paying (5/1-(h)), and the box is the record (5/6).
- Renewals are performance of the same contract and create no new right to withdraw.
- One consent at checkout covers every unlock during the subscription. No per-contract click is needed, because unlocking is performance of the subscription, not a new contract.
- `orta`, mitigated by the copy below.

**(c) Pre-contract disclosure** (MSY 5/1, 5/4, 6/2; Abonelik Yön. 6). Immediately above the button, the block must show:
- what the subscription gives, with its limits;
- the **price per billing period**, VAT-inclusive: the first-month price **and** the price from the second month, in the same field;
- any once-only condition on the first-month price;
- that the subscription is indefinite and renews monthly on the start day;
- that the renewal date can be seen in-app;
- how to cancel, and the two end options (period end, or now with a pro-rata refund);
- that cayma ends at the start;
- the payment methods.

The rest of Yön. 6 goes in the Terms article (§4.6 `plans.p4`, `plans.p7`) and in the confirmation e-mail. Address and telephone are R3. Default consequences ("temerrüt") are stated: Lemon Squeezy retries, then the subscription ends; no late interest.

**(d) Pre-renewal notice.**
- No statutory duty for an indefinite subscription. Yön. 17 (notice before a commitment ends) is excluded by 2/2, and 13 concerns fixed terms only.
- The intro-to-standard price step is disclosed at signup and is not a change of terms.
- **Price changes for existing subscribers** are a change of terms. The Terms must state a just cause (EK-1(h)) and give notice before the change applies, with a free exit. The exit costs nothing extra under 52/4, but the notice is what keeps the clause fair. Recommended: 30 days, by e-mail (owner decision).
- **Fair-use limits** follow the same rule (EK-1(ı)).
- A courtesy reminder before the first full-price renewal is recommended, not required (`düşük`).

**(e) Cancellation and refund.**
- The consumer may terminate at any time (52/4; Yön. 22/1).
- The provider carries out the request within 7 days (24/1) and refunds the unused remainder within 15 days of the termination taking effect, with no deduction (52/5; 25/3).
- The current product offers only "ends at `ends_at`". That is lawful **as the consumer's choice of effective date**, not as the only option. A consumer who asks to end now must get it, with "ödenen dönem ücreti × kalan gün / dönemdeki gün".
- A sentence such as "iptal edilen dönem için iade yapılmaz" would contradict a mandatory provision. Silence is better than that sentence, and the correct sentence is better than silence.
- **Contracts unlocked during the paid days stay unlocked.** That is the benefit the consumer received, and the code already keeps them.

**The product must:**
- (i) give the cancel dialog two options, "dönem sonunda" (default) and "hemen + kalan günlerin iadesi". The second may simply record the request for the operator, who refunds through Lemon Squeezy within 15 days.
- (ii) Until (i) is built, the dialog states the e-mail route. Requiring e-mail for the refunding option may be "daha ağır" than the in-app signup (23/3), so this interim is `orta`.
- (iii) Send an e-mail confirming the termination and its effective date (25/1). `yüksek`.

**Abuse note (business, not legal).** Pro-rata is by time, not by use. Someone can subscribe, unlock up to 5 new contracts a day, end on day 2 and get about 28/30 back. The daily cap bounds this, and the price of the intro month bounds it further. Owner decision whether to accept it. The law gives no use-based deduction ("kesinti yapmaksızın").

**(f) Refunded subscription payment.**
- Contracts unlocked in that period stay unlocked (the code agrees). This favours the consumer and needs no disclosure beyond the plain sentence in §4.5.
- Do not promise this for chargebacks or fraud. The `abuse` article already reserves those cases.
- If the owner ever wants a full refund to re-lock contracts, that must be written **before** purchase (EK-1(ğ)). It must never apply to a pro-rata refund, because the used days were paid for.

**(g) Operator termination** (Terms `termination.p2`). For a subscriber, keeping the fee for unperformed days after the operator terminates is an EK-1(1)(e) term. So `termination.p2` gains one sentence that refunds the remainder.

This is **not** the rejected pack p4. It covers subscription days only, not unused rights, and not the Service ending. On rights the owner's rejection stands. The EK-1(e) risk for unused rights on operator termination or Service end is noted once more and then left alone: `düşük–orta`.

**(h) Account closure with an active subscription.**
- Closure is a termination by the consumer, so 52/5 applies: either the subscription ends now with the remainder refunded, or the user waits until period end.
- `close:account` already refuses while a subscription is not cancelled.
- **The operator must:** ask which of the two the user wants; cancel in Lemon Squeezy; refund the remainder if the user chose "now". One line in `docs/account-closure.md` (owner/dev).
- Copy is in §4.6 `termination.p3` and §4.7 `retention.p3`.

### 3.3 Advertising and price display

- **m.13.**
  - Every price is VAT-inclusive, in ₺ or TL. Write "KDV dahil" next to each figure, never "KDV hariç" (Txt.md said "hariç"; that is superseded).
  - The first-month price never appears without the subsequent monthly price in the same field (13/1; 7/5-(ç)).
  - Make the **monthly price the headline** and the intro the secondary line. `pricing-section.tsx` already does this.
  - If the first-month price is limited in time or to one use per customer, say so next to it (13/9, 13/1).
- **m.14: is "İlk ay X ₺, sonra aylık Y ₺" a discount ad?**
  - Without discount wording, a percentage or a strike-through, a standing two-part tariff for every new subscriber is a **price structure**, not an "indirim" claim. Read this way, m.14 does not apply and m.13 suffices.
  - 14/7 (from 01.08.2026) widens m.14 to benefits that depend on "belirli bir işlem gerçekleştirme". Subscribing is the purchase itself, not a condition on top of it, so 14/7 is not engaged. That is my reading; Avukat teyidi gerekir.
  - **It becomes a discount ad** (dates plus the genuine previous price, 14/1 and 14/3) as soon as any of the following appears: "indirim", "%90", "kampanya", a struck-through Y, an end date, or a countdown.
  - For a service the previous price is "indirimli fiyattan bir önceki fiyat". A subscription that has never been sold at Y has no previous price. Any "%90 indirim" would then be an inflated-discount impression (14/2), which is why the owner's decision against a struck-through price is right.
  - **Residual risk:** Lemon Squeezy's hosted checkout shows the discount as a line against Y. Recommended: the discount name in Lemon Squeezy reads "İlk ay fiyatı", not "%90 indirim", and Y is a price actually charged from month 2 and to returning subscribers. `orta`.
- **"En avantajlı": do not use it.**
  - Whether the subscription is the better deal depends on how many contracts a month the user makes. For a light user it is false (7/5, 29/2-(c)), and the claim must be provable (9/1).
  - A neutral audience line is offered instead.
- **No false urgency** ("son gün", countdowns) unless it is true (EK A-7).

### 3.4 Lemon Squeezy as Merchant of Record

Still open, as in the pack memo. If Lemon Squeezy is the "satıcı/sağlayıcı", it owes:
- the cayma and the pre-contract information;
- the subscription-contract duties of Yön. 5–8 and 22–25.

It may also be the party that must send the durable-medium copy and the termination notice. The copy keeps the existing pattern: requests go to the operator, and refunds are made through Lemon Squeezy. Lawyer question; not resolved here.

## 4. Proposed copy

Format: **key** → proposed text. "(new)" marks a key not yet in `messages/tr.json`.

ICU arguments are kept as the code on this branch passes them. App surfaces use "sen".

Legal pages (`legal.*`) follow these rules:
- no figure, no price;
- no "biz";
- no future tense;
- no "kredi" or "kontör";
- no absolute "silinmez".

Where an app line uses the 5-per-24-hour figure, it is a product fact, not a price. If the limit changes, the line changes with it.

### 4.1 Landing: `pricing.*` (two cards)

| Key | Proposed |
| --- | --- |
| `description` | Sözleşmeni ücretsiz hazırlarsın; ücret yalnızca bir sözleşmenin ilk PDF'inde söz konusu olur. İhtiyacın kadar sözleşme hakkı al ya da aylık abone ol. |
| `rights.name` (new) | Sözleşme hakkı |
| `rights.price` (new) | {price} ₺ |
| `rights.unit` (new) | / sözleşme, KDV dahil |
| `rights.tagline` (new) | Bir hak, bir sözleşmenin ilk PDF'ini açar; aynı sözleşmenin sonraki PDF'leri ücretsizdir. İstediğin adette al; hakların süresizdir. |
| `rights.features.f1`–`f4` (new) | The four current `tier.features` texts, unchanged ("Şablondan veya sorularla oluştur" …). |
| `rights.cta` (new; `{count}`) | {count} sözleşme hakkı al |
| `subscription.name` (new) | Aylık Sınırsız |
| `subscription.audience` (new) | Her ay düzenli olarak sözleşme hazırlayanlar için. |
| `subscription.price` (new; `{price}`) | {price} ₺ |
| `subscription.unit` (new) | / ay, KDV dahil |
| `subscription.intro` (new; `{first}`, `{monthly}`) | İlk ay {first} ₺, sonra her ay {monthly} ₺ (KDV dahil). |
| `subscription.tagline` (new) | Abonelik sürerken her sözleşmenin ilk PDF'i, sözleşme hakkı kullanılmadan açılır. |
| `subscription.features.f1` (new) | Abonelik süresince açtığın her sözleşmenin ilk PDF'i ek ücretsiz |
| `subscription.features.f2` (new) | Açılan sözleşmeler abonelik bittikten sonra da açık kalır |
| `subscription.features.f3` (new) | Sözleşme hakların abonelik süresince kullanılmaz, korunur |
| `subscription.fairUse` (new; **must sit directly under the name/price, not in a footnote**) | “Sınırsız”, PDF'i açılabilecek sözleşme sayısı içindir. Günde en fazla 5 yeni sözleşme açılabilir ve yapay zekâ işlemleri her sözleşmede aynı sınırlarla çalışır; bu sınırlar herkes için aynıdır. |
| `subscription.cta` (new) | Aboneliği incele |
| `paymentNote` (`<link>`) | Ödemeler Lemon Squeezy üzerinden alınır. Sözleşme haklarında, satın alma tarihinden itibaren 14 gün içinde kullanılmamış haklar için orantılı iade yapılır. Aboneliğini hemen sona erdirirsen kalan günlerin ücreti iade edilir. Teknik hata veya mükerrer ödeme durumunda tam iade edilir. <link>İade Politikası</link> |
| `tier.*` | delete once the component no longer reads them (`check:i18n` will show the dead keys) |

**Not proposed, on purpose:**
- "En avantajlı";
- "%90", "indirim", or a struck-through price;
- "Sınırsız risk analizi" and "öncelikli destek";
- "Tüm şablonlar", "PDF indirme, link paylaşımı" as subscription features (they are free for everyone);
- "İstediğin zaman iptal et" as a feature bullet (EK A-9; it may appear as information in the pre-purchase block, §4.3).

If the owner frames the intro price as a campaign with an end date, `subscription.intro` becomes:
"{from}–{until} tarihleri arasında başlatılan aboneliklerde ilk ay {first} ₺, sonra her ay {monthly} ₺ (KDV dahil)."
In that case the previous price must be a price genuinely charged (§3.3).

### 4.2 Contract screen: `dashboard.contractScreen.pdf.*`

**Spend step (balance > 0)**

| Key | Proposed |
| --- | --- |
| `spendTitle` (new) | Haklarından 1'i kullanılacak |
| `spendBalance` (new; `{count}`) | Kalan sözleşme hakkın: {count}. Bu sözleşmenin sonraki PDF'leri ücretsizdir. |
| `spendConsentLabel` (new; `<link>` → `/refunds`) | Bu sözleşmenin PDF'inin hemen açılması için haklarımdan birinin kullanılmasını istiyorum. Hak kullanıldığında, o hakkın alındığı satın alma için cayma hakkımın sona erdiğini ve kullanılmamış haklarım için iadenin yalnızca İade Politikası'ndaki orantılı iade kuralına göre yapıldığını biliyorum. <link>İade Politikası</link> |
| `spendAction` (new) | Hakkı kullan ve PDF'i oluştur |

**Purchase step (balance 0): two boxes, both unticked, both above the button**

| Key | Proposed |
| --- | --- |
| `purchaseTitle` (new) | Bu sözleşmenin PDF'i için sözleşme hakkı al |
| `purchaseLead` (new) | İstediğin adette hak alırsın. Biri ödeme alınır alınmaz bu sözleşme için kullanılır; kalanlar sonraki sözleşmelerin için hesabında durur. |
| `purchaseInfo.i1` (new) | Her hak, bir sözleşmenin ilk PDF'ini açar. Aynı sözleşmenin sonraki PDF'leri ile taslak, düzenleme ve yapay zekâ işlemleri ücretsizdir. |
| `purchaseInfo.i2` (new) | Ödeyeceğin toplam tutar, seçtiğin adede göre yukarıda KDV dahil gösterilir. Haklar süresizdir ve çalışma alanına aittir; önce en eski satın almanın hakları kullanılır. |
| `purchaseInfo.i3` (new) | Bu satın almada haklardan biri ödeme alınır alınmaz bu sözleşme için kullanılır; bu nedenle bu satın alma için cayma hakkın ödemeyle sona erer. |
| `purchaseInfo.i4` (new) | Satın alma gününden itibaren 14 gün içinde kullanılmamış hakların için orantılı iade isteyebilirsin: ödediğin tutardan, kullanılan her hak için satın alırken bir hak için ödediğin fiyat düşülür. İade yapılınca bu satın almanın kullanılmamış hakları kapanır. Yalnızca 1 hak alırsan o hak bu sözleşme için kullanıldığından iade yapılmaz. 14 günden sonra iade yapılmaz; teknik hata ve mükerrer ödeme bunun dışındadır. |
| `purchaseInfo.i5` (new; extend `PURCHASE_INFO_KEYS`) | Hesabının kapatılmasını istersen kalan hak sayın önce sana bildirilir; hesabın kapatılınca kullanılmamış hakların sona erer. |
| `purchaseInfo.i6` (new; extend `PURCHASE_INFO_KEYS`) | Ödeme, Lemon Squeezy'nin ödeme sayfasında, orada gösterilen ödeme yöntemleriyle alınır; makbuzu Lemon Squeezy gönderir. |
| `purchaseConsentLabel` (new; `<link>`) | Satın almadan önceki bilgileri okudum. <link>İade Politikası</link> |
| `immediateConsentLabel` (new) | Ödeme alınır alınmaz haklarımdan birinin bu sözleşme için kullanılmasını ve PDF'inin hemen açılmasını istiyorum. Bu nedenle bu satın alma için cayma hakkımın ödemeyle sona ereceğini biliyorum. |
| `purchaseAction` (new; `{count}`) | {count} sözleşme hakkı satın al |
| `redirectNote` | unchanged |
| `consentLabel`, `price`, `priceNote`, `proceedToPayment` | delete once no component reads them (the old single-PDF path) |

`i6` assumes Lemon Squeezy shows its methods on the page. If the owner can confirm "banka veya kredi kartı", name it (MSY 6/2-(b)).

**`formRequirement.confirm.charge`**

> Bu sözleşmenin ilk PDF'i ücretlidir: aboneliğin varsa abonelik kapsamında açılır; yoksa bir sonraki adımda haklarından biri kullanılır ya da hak satın alırsın. Aynı sözleşmenin sonraki PDF'leri ücretsizdir.

### 4.3 Billing page: `billing.*` (namespace new)

**Rights card**

| Key | Proposed |
| --- | --- |
| `rights.title` | Sözleşme hakkı al |
| `rights.lead` | Her hak, bir sözleşmenin ilk PDF'ini açar. İstediğin adeti seç; toplam tutar KDV dahil gösterilir. |
| `rights.info.i1` | Aynı sözleşmenin sonraki PDF'leri ile taslak, düzenleme ve yapay zekâ işlemleri ücretsizdir. |
| `rights.info.i2` | Haklar süresizdir ve çalışma alanına aittir; önce en eski satın almanın hakları kullanılır. |
| `rights.info.i3` | Satın aldığın günden itibaren 14 gün içinde, bu satın almadan hiç hak kullanmadıysan cayma hakkını kullanabilir ve ödediğin tutarın tamamını geri alabilirsin. |
| `rights.info.i4` | Bu satın almadan ilk hakkı bir sözleşme için kullandığında cayma hakkın sona erer. Satın alma gününden itibaren 14 gün içinde kullanılmamış hakların için yine orantılı iade isteyebilirsin: ödediğin tutardan, kullanılan her hak için satın alırken bir hak için ödediğin fiyat düşülür. İade yapılınca bu satın almanın kullanılmamış hakları kapanır. 14 günden sonra iade yapılmaz; teknik hata ve mükerrer ödeme bunun dışındadır. |
| `rights.info.i5` (extend `RIGHTS_INFO_KEYS`) | Hesabının kapatılmasını istersen kalan hak sayın önce sana bildirilir; hesabın kapatılınca kullanılmamış hakların sona erer. |
| `rights.info.i6` (extend `RIGHTS_INFO_KEYS`) | Ödeme, Lemon Squeezy'nin ödeme sayfasında, orada gösterilen ödeme yöntemleriyle alınır; makbuzu Lemon Squeezy gönderir. |
| `rights.consentLabel` (`<link>`) | Satın almadan önceki bilgileri okudum. Bu satın almadan ilk hakkı kullandığımda cayma hakkımın sona ereceğini ve sonrasında iadenin orantılı yapılacağını biliyorum. <link>İade Politikası</link> |
| `rights.action` (`{count}`) | {count} sözleşme hakkı satın al |
| `rights.redirectNote` | Ödeme, Lemon Squeezy'nin güvenli ödeme sayfasında alınır; ardından bu sayfaya dönersin. |
| `picker.total` (`{count}`, `{total}`) | {count} hak · toplam {total} ₺, KDV dahil |
| `balance.count` (`{count}`) | Kalan sözleşme hakkın: {count} |

**Subscription card: two boxes, both unticked, both above the button**

| Key | Proposed |
| --- | --- |
| `subscription.title` | Aylık Sınırsız |
| `subscription.audience` | Her ay düzenli olarak sözleşme hazırlayanlar için. |
| `subscription.price` (`{monthly}`) | Her ay {monthly} ₺, KDV dahil |
| `subscription.priceWithIntro` (`{first}`, `{monthly}`) | İlk ay {first} ₺, sonra her ay {monthly} ₺ (KDV dahil) |
| `subscription.features.f1`–`f3` | Same as `pricing.subscription.features.*` (§4.1). |
| `subscription.fairUse` | Same as `pricing.subscription.fairUse` (§4.1). |
| `subscription.info.i1` | Abonelik belirsiz sürelidir: sen iptal edene kadar her ay, başladığı gün yenilenir ve aylık ücret her yenilemede ödeme yönteminden alınır. Sonraki yenileme tarihini bu sayfada görürsün. |
| `subscription.info.i2` | İlk ay ve sonraki aylar için ödeyeceğin tutarlar yukarıda KDV dahil gösterilir. İlk ay fiyatı aboneliğin yalnızca ilk ayına uygulanır. |
| `subscription.info.i3` | Abonelik sürerken çalışma alanındaki her sözleşmenin ilk PDF'i sözleşme hakkı kullanılmadan açılır ve abonelik bittikten sonra da açık kalır. Bu sürede sözleşme hakların kullanılmaz. |
| `subscription.info.i4` | Aboneliğin ödeme alınır alınmaz başlar. Hemen başlamasını istediğin için cayma hakkın abonelik başladığında sona erer. |
| `subscription.info.i5` (extend `SUBSCRIPTION_INFO_KEYS`) | Aboneliğini bu sayfadan iptal edebilirsin. İptal ederken aboneliğin içinde bulunduğun ayın sonunda mı yoksa hemen mi sona ereceğini seçersin; hemen sona ererse kalan günlerin ücreti 15 gün içinde iade edilir. İptal edildiğini e-postayla da bildiririz. |
| `subscription.info.i6` (extend `SUBSCRIPTION_INFO_KEYS`) | Ödeme, Lemon Squeezy'nin ödeme sayfasında, orada gösterilen ödeme yöntemleriyle alınır; her aylık ödemenin makbuzunu Lemon Squeezy gönderir. |
| `subscription.consentLabel` (`<link>`) | Abonelik bilgilerini okudum. Aboneliğin ben iptal edene kadar her ay yenileneceğini ve aylık ücretin her yenilemede ödeme yöntemimden alınacağını biliyorum. <link>İade Politikası</link> |
| `subscription.startConsentLabel` | Aboneliğimin ödeme alınır alınmaz başlamasını istiyorum; bu nedenle cayma hakkımın abonelik başladığında sona ereceğini biliyorum. |
| `subscription.action` | Aboneliği başlat ve ödemeye geç |

Conditions on these lines:
- `info.i2`'s second sentence is true only if Lemon Squeezy's discount is `duration: once` **and** the owner wants one intro per subscription. If returning subscribers should pay the full price from month 1, write "İlk ay fiyatı yalnızca bu hesapla başlatılan ilk aboneliğe uygulanır" and enforce it (Lemon Squeezy discount limits are unverified).
- `info.i5`'s last sentence ships only together with the cancellation e-mail (R3). Until then, drop it.
- In `info.i6`, "her aylık ödemenin makbuzunu" is unverified against Lemon Squeezy. Drop the clause if Lemon Squeezy does not mail renewal receipts.

**Cancellation dialog** (two options recommended; §3.2-(e))

| Key | Proposed |
| --- | --- |
| `subscription.cancel.trigger` | Aboneliği iptal et |
| `subscription.cancel.title` | Aboneliğin ne zaman sona ersin? |
| `subscription.cancel.description` (`{endsAt}`) | Ayın sonunda sona ererse aboneliğin {endsAt} tarihine kadar sürer ve sonrasında ücret alınmaz. Hemen sona ererse kalan günlerin ücreti 15 gün içinde ödeme yöntemine iade edilir. İki durumda da abonelik sürerken ilk PDF'i açılan sözleşmeler açık kalır. |
| `subscription.cancel.confirm` (new meaning: period end) | {endsAt} tarihinde sona ersin |
| `subscription.cancel.confirmNow` (new) | Hemen sona ersin, kalan günler iade edilsin |
| `subscription.cancel.cancel` | Vazgeç |
| `subscription.cancel.done` (new; `{endsAt}`) | Aboneliğin iptal edildi; {endsAt} tarihinde sona erecek. Bilgisi e-posta adresine de gönderildi. |
| `subscription.cancel.doneNow` (new) | Aboneliğin hemen sona erdirilmek üzere iptal edildi. Kalan günlerin ücreti 15 gün içinde iade edilir; bilgisi e-posta adresine de gönderildi. |

**Interim, until `confirmNow` exists** (one confirm button; `orta`, §3.2-(e)):
- `subscription.cancel.description`: "Aboneliğin {endsAt} tarihine kadar sürer ve sonrasında ücret alınmaz. Hemen sona ermesini ve kalan günlerin ücretinin iade edilmesini istersen destek@sozlesmeai.com adresine yaz; talebin en geç yedi gün içinde yerine getirilir. Abonelik sürerken ilk PDF'i açılan sözleşmeler açık kalır."
- `confirm`: "Aboneliği iptal et".

In both `done` lines, "Bilgisi e-posta adresine de gönderildi" ships only with the e-mail (R3).

The dialog's `endsAt` is fed from `renewsAt` (`billing-panel.tsx:243`). That is the right date for a period-end cancellation.

### 4.4 FAQ, About, `/llms.txt`

**`faq.items.payment.answer`**
> Sohbet, taslak üretimi, düzenleme ve tutarlılık kontrolü ücretsizdir. Ücret yalnızca bir sözleşmenin ilk PDF'i açılırken söz konusu olur: önceden aldığın sözleşme haklarından biri kullanılır ya da aylık aboneliğin varsa sözleşme hak kullanılmadan açılır. Aynı sözleşmenin sonraki PDF'leri için tekrar ücret alınmaz. Sözleşme hakları süresizdir.

**`faq.items.types.answer`**: last sentence only
> … İki yol da aynı şekilde ücretlendirilir ve ikisinde de AI özellikleri açıktır.

**`about.approach.items.payAtPdf.body`** (the title "Ücret yalnızca PDF'te" stays)
> Sohbet, eksik bilgi soruları, taslak üretimi, düzenleme ve kontroller ücretsizdir. Ücret yalnızca bir sözleşmenin ilk PDF'i açılırken ve her sözleşme için bir kez söz konusu olur: bir sözleşme hakkı kullanılır ya da aylık abonelik varsa sözleşme hak kullanılmadan açılır. Aynı sözleşmenin sonraki PDF'leri ücretsizdir.

**`/llms.txt`** (`src/app/llms.txt/route.ts`, the pricing line; still no figure)
`- [Fiyatlandırma](${origin}/tr#pricing): adetli sözleşme hakkı ve aylık abonelik; ücret yalnızca bir sözleşmenin ilk PDF'i açılırken söz konusu olur. Güncel fiyatlar yalnızca burada yazar.`

The comment at the top of the route names `pricing.tier.price` as the only price location. Update it to name the new keys (dev). The "Ne YAPMAZ" list needs nothing.

### 4.5 Refund Policy: `legal.refunds.*` and `REFUNDS_ARTICLES`

**New order.** No new text refers to another article **by number**; the numbered sentence in `digitalContent.p1` disappears with that article. The CLAUDE.md "Public pages" line ("article 3 cites articles 4 and 7 by number") must then be deleted (owner/dev).

| # | id | key | change |
| --- | --- | --- | --- |
| 1 | `payment` | `payment` | p1 revised |
| 2 | `chargeable` | `chargeable` | p1 revised |
| 3 | `contract-rights` | `contractRights` | **new** (p1–p5) |
| 4 | `subscription` | `subscription` | **new** (p1–p3) |
| 5 | `eligibility` | `eligibility` | i1 revised; i3 removed (see note) |
| 6 | `how-to-request` | `request` | i2 revised; p1 new (a `p` block after the list) |
| 7 | `abuse` | `abuse` | unchanged |
| 8 | `statutory-rights` | `statutoryRights` | unchanged |
| — | `digital-content` | `digitalContent` | **removed**: it describes the single-PDF sale, which no longer exists. Its rule ("a used right is not refunded") is now `contractRights.p3`/`p5`. |

**`lastUpdated`**: "Son güncelleme: {deploy day}". Moves together with `legal.effectiveDate` and `PDF_CONSENT_POLICY_VERSION`.

**`metaDescription`**
> SözleşmeAI'da sözleşme hakkı ve abonelik ödemelerinin hangi hâllerde iade edildiği, sözleşme haklarında orantılı iade, aboneliğin sona erdirilmesi ve iade talebinin e-posta ile nasıl iletileceği.

**`articles.payment.p1`**
> Ödemeler, Merchant of Record ve ödeme işleyen taraf olarak Lemon Squeezy aracılığıyla alınır. Lemon Squeezy sözleşme hakkı ve abonelik ödemelerini tahsil eder; iadeler de Lemon Squeezy üzerinden yapılır. Ödemeye ilişkin işlemlere Lemon Squeezy Buyer Terms hükümleri de uygulanır.

**`articles.chargeable.p1`**
> Taslak hazırlamak ve düzenlemek ücretsizdir. Ücret yalnızca bir sözleşmenin PDF belgesi ilk kez oluşturulurken söz konusu olur: bu aşamada bir sözleşme hakkı kullanılır ya da etkin bir abonelik varsa sözleşme hak kullanılmadan açılır. Aynı sözleşmeden sonraki PDF'ler ücretsizdir.

**`articles.contractRights.title`** (new)
> Sözleşme hakları

**`articles.contractRights.p1`** (new): statutory withdrawal, nothing used
> Sözleşme hakkı satın alımında cayma süresi, satın alma tarihinden itibaren on dört gündür. Bu süre içinde satın almadaki haklardan hiçbiri kullanılmamışsa cayma hakkı kullanılabilir; ödenen tutarın tamamı iade edilir ve satın almanın hakları kapanır.

**`articles.contractRights.p2`** (new): how withdrawal is lost
> Satın almadaki bir hak, PDF belgesinin hemen açılmasına onay verilerek bir sözleşme için kullanıldığında o satın alma için cayma hakkı sona erer. Satın alma bir sözleşmenin ekranından yapılmışsa, haklardan biri ödeme alındığında o sözleşme için kullanıldığından cayma hakkı ödemeyle sona erer.

**`articles.contractRights.p3`** (new): contractual proportional refund (never "cayma")
> Cayma hakkı sona erdikten sonra da, satın alma tarihinden itibaren on dört gün içinde talep edilmesi kaydıyla kullanılmamış haklar için orantılı iade yapılır. Orantılı iade tutarı, satın alma için ödenen tutardan, kullanılan her hak için satın alma sırasında bir hak için ödenen fiyatın düşülmesiyle bulunur; bu tutar sıfırın altına inmez. İade yapıldığında satın almanın kullanılmamış hakları kapanır; kullanılmış haklarla açılmış sözleşmeler açık kalır.

**`articles.contractRights.p4`** (new): full refund (matches `record_rights_refund(full)`)
> Satın alma için ödenen tutarın tamamı iade edilirse, o satın almadaki haklarla açılmış sözleşmelerin PDF hakları da kapanır.

**`articles.contractRights.p5`** (new): after 14 days; technical failure; FIFO
> Satın alma tarihinden itibaren on dört gün geçtikten sonra sözleşme hakları için iade yapılmaz; kullanılmamış haklar süre sınırı olmaksızın kullanılabilir. Hak kullanıldıktan sonra PDF belgesi teknik bir hata nedeniyle oluşturulamazsa hak o sözleşmede kalır ve PDF belgesi ek ücret alınmadan yeniden oluşturulabilir. Hak kullanılırken önce en eski satın almanın hakları kullanılır.

**`articles.subscription.title`** (new)
> Aylık abonelik

**`articles.subscription.p1`** (new): withdrawal
> Aylık abonelikte cayma süresi, aboneliğin başladığı günden itibaren on dört gündür. Abonelik, ödeme öncesinde verilen onayla ödemenin alındığı anda başladığından cayma hakkı abonelik başladığında sona erer.

**`articles.subscription.p2`** (new): termination and the remainder refund (52/5; Yön. 24/1, 25/3)
> Abone, aboneliğini dilediği zaman sona erdirebilir ve aboneliğin içinde bulunulan dönemin sonunda ya da hemen sona ermesini seçebilir. Dönem sonunda sona erdirilen abonelik o tarihe kadar sürer ve sonraki dönem için ücret alınmaz. Hemen sona erdirilmesi istenen abonelik, talebin ulaşmasından itibaren en geç yedi gün içinde sona erdirilir; ödenmiş dönem ücretinin, sona erme tarihinden dönem sonuna kadar olan günlere düşen kısmı sona erme tarihinden itibaren on beş gün içinde kesinti yapılmadan iade edilir.

**`articles.subscription.p3`** (new): unlocked contracts
> Abonelik sürerken ilk PDF'i açılan sözleşmeler, abonelik sona erdikten sonra da açık kalır.

The owner may add "veya bir dönem ücreti iade edildikten sonra"; the code already behaves that way (§3.2-(f)). This proposal leaves it out so that chargebacks are not invited.

**`articles.eligibility.i1`**
> Ödeme tamamlandığı hâlde sözleşme hakları çalışma alanına tanımlanmamış, abonelik başlatılmamış ya da teknik bir hata nedeniyle PDF oluşturulamamışsa

**`articles.eligibility.i2`**: unchanged ("Aynı işlem için birden fazla ödeme alınmışsa").

**`articles.eligibility.i3`**: **remove**. "PDF hiç indirilmemişse ve 14 gün geçmemişse" belonged to the single-PDF sale. No live single sale exists, because Production has no live Lemon Squeezy keys.

Owner decision: whether a right that was spent but whose PDF was **never downloaded** counts as unused in the 14-day refund. `first_delivered_at` exists on the payment row, so this can be built. If yes, add to `contractRights.p3`:
"Bir sözleşme için kullanılmış ancak PDF belgesi hiç indirilmemiş hak, orantılı iade hesabında kullanılmamış sayılır."
Then the refund also re-locks that contract (dev).

**`articles.request.i2`**
> destek@sozlesmeai.com adresine ödeme tarihi ile ilgili sözleşme hakkı satın alımı veya abonelik belirtilerek e-posta

**`articles.request.p1`** (new): timing (MSY 12/3–4; 52/5)
> Cayma hâlinde ve orantılı iadede iade, talebin ulaştığı tarihten itibaren on dört gün içinde yapılır; orantılı iade tutarı, iadenin yapıldığı andaki kullanılmamış hak sayısına göre hesaplanır ve talebe verilen yanıtta bildirilir. Aboneliğin hemen sona erdirilmesinde iade, sona erme tarihinden itibaren on beş gün içinde yapılır. İadeler Lemon Squeezy üzerinden, ödemenin yapıldığı ödeme aracına tek seferde yapılır.

This replaces the pack memo's "refund after the user confirms the amount". `docs/billing.md` "Refunds" ("only after the user has confirmed the amount") should follow (owner/dev).

### 4.6 Terms: `legal.terms.articles.*`

`documents.ts`: in `plans`, insert `p3`, `p4` and `p7` so the order reads p1, p2, p3, p4, p7, p5, p6. Renumbering the keys is optional; anchors are article-level.

**`plans.p1`**
> Hizmet'te ücretlendirme, sözleşme hakkı veya aylık abonelik üzerinden yapılır. Bir sözleşme hakkı, bir sözleşmenin PDF belgesinin ilk kez oluşturulmasını sağlar; sözleşmenin hangi yolla hazırlandığına bakılmaz. Sözleşme hakkının birim fiyatı ile aylık abonelik ücreti Hizmet'in fiyatlandırma sayfasında yayımlanır ve bu Koşullar'ın eki niteliğindedir. Ücretler Türk lirası (TRY) cinsinden ve KDV dahil olarak belirlenir.

**`plans.p2`**
> Belgenin hazırlanması, düzenlenmesi, önizlenmesi ve tutarlılık kontrolü ücrete tabi değildir. Ücrete tabi olan tek işlem, bir sözleşmenin PDF belgesinin ilk kez oluşturulmasıdır. Bu aşamada çalışma alanında etkin bir abonelik varsa sözleşme abonelik kapsamında açılır; yoksa çalışma alanındaki sözleşme haklarından biri kullanılır veya sözleşme hakkı satın alınır. Aynı sözleşmenin sonraki PDF belgeleri ücretsizdir.

**`plans.p3`** (new): rights
> Sözleşme hakkı tek bir siparişte istenen adette satın alınabilir ve satın alındığı çalışma alanına tanımlanır. Sözleşme hakları süresizdir, çalışma alanına aittir ve başka bir çalışma alanına aktarılamaz; çalışma alanında sözleşme oluşturma yetkisi bulunan üyeler bu haklardan yararlanabilir. Hak kullanılırken önce en eski satın almanın hakları kullanılır. Hak kullanılmadan önce Kullanıcı'dan PDF belgesinin hemen açılmasına ilişkin onay alınır; satın alma bir sözleşmenin ekranından yapılıyorsa bu onay ödemeden önce alınır ve haklardan biri ödeme alındığında o sözleşme için kullanılır. Sözleşme haklarına ilişkin cayma ve iade koşulları İade Politikası'nda yer alır.

Fact check for "sözleşme oluşturma yetkisi bulunan üyeler": confirmed. `spend_contract_right` admits `admin` and `editor` only; `viewer` cannot spend.

**`plans.p4`** (new): subscription (Abonelik Yön. 6/1-(b),(ç),(d),(j))
> Aylık abonelik belirsiz süreli bir abonelik sözleşmesidir. Abonelik ödemenin alındığı gün başlar ve abone iptal edene kadar her ay aynı gün yenilenir; aylık ücret her yenilemede ödeme aracından tahsil edilir. Fiyatlandırma sayfasında ilk ay için ayrı bir fiyat gösteriliyorsa ilk ay bu fiyat, sonraki aylar için aylık abonelik ücreti uygulanır. Abonelik sürdüğü sürece çalışma alanındaki sözleşmelerin PDF belgeleri sözleşme hakkı kullanılmadan ilk kez oluşturulabilir; bu şekilde açılan sözleşmeler abonelik sona erdikten sonra da açık kalır. Günlük sözleşme oluşturma sınırı ile sözleşme başına yapay zekâ işlem sınırları aboneler için de aynen uygulanır. Yenileme ücreti tahsil edilemezse ödeme sağlayıcısı tahsilatı bir süre yeniden dener; bu süre içinde tahsil edilemeyen abonelik sona erer. Gecikme faizi veya ek bir ücret uygulanmaz.

**`plans.p7`** (new): ending the subscription (52/2, 52/4–5; Yön. 22–25)
> Abone, aboneliğini dilediği zaman Hizmet içindeki ödeme sayfasından veya “İletişim” bölümündeki e-posta adresine yazarak sona erdirebilir; aboneliğin içinde bulunulan dönemin sonunda ya da hemen sona ermesini seçebilir. Hemen sona erdirilmesi istenen abonelik talebin ulaşmasından itibaren en geç yedi gün içinde sona erdirilir ve ödenmiş dönem ücretinin kalan günlere düşen kısmı İade Politikası'ndaki şekilde iade edilir. Aboneliğe ilişkin bilgiler abonelik başladığında, aboneliğin sona erdirildiği ise sona erme tarihiyle birlikte aboneye e-postayla bildirilir.

The last sentence ships only with the two e-mails (R3). Until then, keep the first two sentences.

**`plans.p5`**: price and limit changes (EK-1(h),(ı))
> İşletmeci, sözleşme hakkı fiyatını ve aylık abonelik ücretini; vergi oranlarındaki değişiklikler veya Hizmet'in sunulmasına ilişkin maliyetlerdeki değişiklikler gibi haklı sebeplerle değiştirebilir. Değişiklik, satın alınmış sözleşme haklarını ve bunlara uygulanan iade hesabını etkilemez. Aylık abonelik ücretindeki değişiklik ile aboneler için geçerli kullanım sınırlarının daraltılması, uygulanacağı ilk yenilemeden en az otuz gün önce aboneye e-postayla bildirilir; abone, değişiklik uygulanmadan önce aboneliğini ek bir ücret ödemeden sona erdirebilir. Tüketici sıfatını haiz Kullanıcılar bakımından 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve ilgili mevzuattan doğan cayma, fesih ve iade hakları saklıdır.

"Otuz gün" is an owner decision; there is no statutory figure.

**`plans.p6`**: unchanged.

**`refunds.p2`**
> Sözleşme haklarında, satın alma tarihinden itibaren on dört gün içinde İade Politikası'nda gösterilen yöntemle kullanılmamış haklar için orantılı iade yapılır; kullanılmış haklar için ve bu süreden sonra iade yapılmaz. Aylık abonelikte cayma hakkı abonelik başladığında sona erer; aboneliğin hemen sona erdirilmesi hâlinde ödenmiş dönem ücretinin kalan günlere düşen kısmı iade edilir. Teknik hata ve mükerrer ödeme hâlleri ile ayrıntılar İade Politikası'ndadır.

**`termination.p2`**: append one sentence (EK-1(1)(e); §3.2-(g))
> … Askıya alma, mümkün olduğu ölçüde önceden bildirimle yapılır. Aboneliği bulunan Kullanıcı'nın sözleşmesinin İşletmeci tarafından feshedilmesi hâlinde, ödenmiş dönem ücretinin fesih tarihinden dönem sonuna kadar olan günlere düşen kısmı iade edilir; İşletmeci'nin genel hükümlerden doğan talepleri saklıdır.

**`termination.p3`** (one of the four retention places)
> Kullanıcı sözleşmelerini arşivleyebilir; arşivleme kaydın silinmesi anlamına gelmez. Ödeme, sözleşme hakkı ve abonelik kayıtları, cayma hakkına ilişkin onay kayıtları ile işlem ve kullanım kayıtları Hizmet üzerinden silinemez veya düzeltilemez; yapay zekâ işlem kayıtları ile etkinlik ve yönetici kayıtları ayrıca değiştirilemez biçimde tutulur. Bu kayıtlar, hesabın kapatılmasından sonra da Gizlilik Politikası'nın “Saklama süreleri” bölümünde gösterilen süreler boyunca saklanır. Hizmet içinde hesabı silme işlevi bulunmaz; hesabın kapatılması talebi başvuru yoluyla iletilir. Talep sonuçlandırılmadan önce Kullanıcı'ya kalan sözleşme hakkı sayısı bildirilir; hesap kapatıldığında kullanılmamış sözleşme hakları sona erer, İade Politikası'ndaki iade süresi devam ediyorsa orantılı iade talep edilebilir. Etkin bir abonelik, hesap kapatılmadan önce Kullanıcı'nın seçimine göre dönem sonunda veya hemen sona erdirilir; hemen sona erdirilmesinde kalan günlere düşen ücret iade edilir.

**`law.p3`**: pre-existing gap, `orta` (MSY 5/1-(k) as amended in 2025; 6502 art. 73/A/1; Abonelik Yön. 6/1-(n))
> Tüketici sıfatını haiz Kullanıcılar, parasal sınırlar içindeki uyuşmazlıklarda Tüketici Hakem Heyetlerine, bu sınırları aşan uyuşmazlıklarda dava açmadan önce arabulucuya başvurmak kaydıyla Tüketici Mahkemelerine başvurabilir. Diğer uyuşmazlıklarda genel hükümler uyarınca yetkili mahkeme ve icra daireleri görevlidir.

This is not a venue clause; it names no court.

### 4.7 Privacy: `legal.privacy.articles.*`

**`dataCategories.i9`**
> Ödeme, sözleşme hakkı, abonelik ve onay kayıtları: Lemon Squeezy'den alınan ödeme kayıtları (işlem numarası, ödendi veya iade edildi durumu ve ilgili tarihler; kart bilgisi içermez); sözleşme hakkı satın alımlarının kayıtları (çalışma alanı, satın alan kullanıcı, adet, kullanılan hak sayısı, bir hak için ödenen fiyat, sipariş numarası, durum ve ilgili tarihler); abonelik kayıtları (çalışma alanı, abone olan kullanıcı, Lemon Squeezy abonelik numarası, abonelik durumu, yenileme ve sona erme tarihleri); satın alma veya abonelik öncesinde verdiğiniz bilgilendirme onayının kaydı (onay zamanı ve onaylanan metnin sürümü) ile PDF belgesinin hemen açılmasına ve cayma hakkına ilişkin onayın kaydı (kullanıcı, sözleşme, onay zamanı, onaylanan metnin sürümü ve ilgili ödeme ya da satın alma).

**`purposes.i3`** (no new citation; the letters printed today are kept)
> Ödemelerin, sözleşme hakkı satın alımlarının ve aboneliklerin ilgili sözleşme ve çalışma alanıyla eşleştirilmesi, kalan sözleşme haklarının ve abonelik durumunun tutulması, hak kullanımının kaydedilmesi, sözleşme başına işlem sınırlarının uygulanması ve iade ile abonelik sona erdirme taleplerinin değerlendirilmesi — sözleşmenin ifası ve hukuki yükümlülüğün yerine getirilmesi (KVKK m. 5/2-c ve m. 5/2-ç; GDPR m. 6/1-b ve m. 6/1-c). Satın alma öncesi bilgilendirmeye, cayma hakkına ve aboneliğin hemen başlamasına ilişkin onay kayıtlarının saklanması — bir hakkın tesisi, kullanılması veya korunması (KVKK m. 5/2-e; GDPR m. 6/1-f).

**`retention.r4Value`**: two insertions
> Ödemenin, kullanılan sözleşme hakkının veya aboneliğin sözleşmeyle eşleştirilmesi, ödenmiş sözleşmenin PDF hakkının sürdürülmesi, iade taleplerinin değerlendirilmesi ve cayma hakkına ilişkin onayın ispatı amacıyla saklanır. İlgili sözleşme durduğu sürece saklanır, çünkü PDF hakkı bu kayda bağlıdır. Sözleşme silinmişse kayıt, ödemeye ilişkin son işlemin (ödeme, PDF teslimi veya iade) tarihinden itibaren üç yıl dolduğunda aylık periyodik imhada silinir. Ödemeyle veya hak kullanımıyla sonuçlanmayan cayma hakkı onayları otuz gün sonra silinir. Bu kayıtlar Hizmet üzerinden silinemez veya düzeltilemez.

**`retention.r9Label` / `r9Value`** (new; `documents.ts`: directly after r4). Matches `purge_expired_records` in `20261015120000`.
- Label: Sözleşme hakkı satın alımları
- Value:
> Satın almanın çalışma alanıyla eşleştirilmesi, kalan hakların sürdürülmesi, iade taleplerinin değerlendirilmesi ve satın alma öncesi bilgilendirme onayının ispatı amacıyla saklanır. Ödemesi tamamlanmayan satın alma kayıtları otuz gün sonra silinir. Ödenmiş satın alma kaydı, bu satın almadaki haklarla açılmış ödeme kayıtları durduğu sürece ve hesap açıkken kullanılmamış hakkı bulunduğu sürece saklanır. Bu koşullar sona erdikten sonra kayıt, satın almaya ilişkin son işlemin (satın alma, hak kullanımı veya iade) tarihinden itibaren üç yıl dolduğunda aylık periyodik imhada silinir. Bu kayıtlar Hizmet üzerinden silinemez veya düzeltilemez.

**`retention.r10Label` / `r10Value`** (new; after r9)
- Label: Abonelik kayıtları
- Value:
> Aboneliğin çalışma alanıyla eşleştirilmesi, abonelik süresince sözleşmelerin açılması, iade ve sona erdirme taleplerinin değerlendirilmesi ve abonelik öncesi onayların ispatı amacıyla saklanır. Ödemesi tamamlanmayan abonelik kayıtları otuz gün sonra silinir. Abonelik sürdüğü sürece kayıt saklanır. Abonelik sona erdikten sonra kayıt, abonelikle açılmış ödeme kayıtları durduğu sürece saklanır; bu kayıtlar da kalmadığında, aboneliğe ilişkin son işlemin tarihinden itibaren üç yıl dolduğunda aylık periyodik imhada silinir. Bu kayıtlar Hizmet üzerinden silinemez veya düzeltilemez.

Fact note for dev: a `paused` subscription is never purged by the migration. "Abonelik sürdüğü sürece" covers that, but only if a paused subscription is regarded as still running. Lemon Squeezy pausing is not offered in the UI, so `düşük`.

**`retention.p3`**: one insertion and one appended sentence
- "Ödeme ve cayma hakkı onayı kayıtları, …" → "Ödeme, sözleşme hakkı, abonelik ve cayma hakkı onayı kayıtları, …"
- Append:
> Hesabınızın kapatılmasından önce kalan sözleşme hakkı sayınız size bildirilir; hesabın kapatılmasıyla kullanılmamış sözleşme hakları sona erer. Etkin bir aboneliğiniz varsa hesap kapatılmadan önce sona erdirilir; bu konudaki hüküm Kullanım Koşulları'nın “Ücretler” ve “Askıya alma ve fesih” bölümlerindedir.

**`processors.r5Value`**: first sentence, plus one new sentence at the end
> Sözleşme hakkı ve abonelik ödemelerinin tahsili, aboneliklerin yenilenmesi ve iadelerin yapılması. Satın alma sırasında adınız, e-posta adresiniz, fatura adresiniz veya ülkeniz ile kart numarası gibi ödeme aracı bilgileriniz doğrudan Lemon Squeezy tarafından toplanır; ödeme aracı bilgileri İşletmeci tarafından işlenmez ve saklanmaz. İşletmeci, satın almanın hesabınızla eşleştirilebilmesi için e-posta adresinizi ve işlem tanımlayıcılarını Lemon Squeezy ile paylaşabilir. Abonelikte ödeme yönteminizi ve faturalarınızı Lemon Squeezy'nin müşteri portalında yönetirsiniz.

**`processors.r6Value`** (Resend): only when the R3 e-mails exist, replace "satın alma sonrasında gönderilen PDF bildirimi" with:
"satın alma sonrasında gönderilen PDF bildirimi, aboneliğin başladığına ve sona erdirildiğine ilişkin bildirimler".

**Four retention places, moved together** (CLAUDE.md "Public pages"):
1. Privacy `retention`: above.
2. **`dashboard.pages.settings.data.records`**
   > Ödeme, sözleşme hakkı, abonelik ve cayma hakkı onayı kayıtları ile işlem kayıtları uygulama içinden silinemez; hesabın kapatılsa da saklama süreleri boyunca saklanmaya devam eder.

   **`dashboard.pages.settings.data.account`**: append
   > Kapatmadan önce kalan sözleşme hakkın sana bildirilir; hesabın kapatılınca kullanılmamış hakların sona erer. Aboneliğin varsa kapatmadan önce sona erdirilir.
3. **`auth.signup.retentionNote`**
   > Hesap bilgilerin ve sözleşmelerin, hesabın açık olduğu sürece saklanır; ödeme, sözleşme hakkı, abonelik ve işlem kayıtları, hesabını kapatsan da bir süre saklanmaya devam eder. <link>Saklama süreleri</link>
4. Terms `termination.p3`: §4.6.

### 4.8 Two e-mails (R3; app mail via Resend templates, owner/dev)

These are not legal pages, so figures are allowed. Proposed contents only; the templates live in the Resend dashboard.

- **`subscription-started`**: sent when `record_subscription_state` first writes `active`. It must carry:
  - the seller's name / trade name, address, telephone and e-mail (address and telephone are still empty);
  - "Aylık Sınırsız, belirsiz süreli";
  - the start date;
  - the first-month price and the monthly price, VAT-inclusive;
  - the next renewal date;
  - what the subscription gives, and its limits;
  - that cayma ended at the start (with consent);
  - how to cancel, and the two end options with the pro-rata refund;
  - default consequences (retry, then end; no late fee);
  - the consumer arbitration committee / court with mediation;
  - links to the Terms and `/refunds`.

  This is the durable-medium copy (52/2; Yön. 5/1, 6). A link alone is not enough. The essential terms must be in the e-mail body.
- **`subscription-cancelled`**: sent when the cancellation is recorded. It gives the effective end date and, for "hemen", the amount to be refunded and the 15-day period (Yön. 25/1).

## 5. Risks

| # | Priority | Risk | Fix |
| --- | --- | --- | --- |
| R1 | `yüksek` | Cancellation offers only "ends at period end"; any text saying the current period is not refunded contradicts 6502 52/5 and Yön. 24/1, 25/3. | Two-option dialog (§4.3); `/refunds` `subscription.p2`; never write "iptalde iade yapılmaz". |
| R2 | `yüksek` | Wording that reads as a fixed one-month term renewing itself → 52/3; Yön. 13/2 bars every renewal charge. | "belirsiz süreli … iptal edilene kadar her ay yenilenir" everywhere (`info.i1`, `plans.p4`, e-mail). |
| R3 | `yüksek` | No durable-medium copy of the subscription contract (52/2; Yön. 5/1) and no termination notice (Yön. 25/1). The compulsory content needs the address **and a telephone** (Yön. 6/1-(a); MSY 5/1-(c)); both are empty or missing. | Two e-mails (§4.8); fill `legal.entity.address` and add a phone. Carries the launch blocker already on record over to both products. |
| R4 | `orta` | "Sınırsız" without an adjacent qualifier; Txt.md's feature list (öncelikli destek, sınırsız risk analizi, free features as subscription features, "istediğin zaman iptal" as a feature). | `fairUse` next to the name; feature list as in §4.1 (Reklam Yön. 7/5, 29/2, EK A-9). |
| R5 | `orta` | Intro price turns into a discount ad (wording, strike-through, end date) without dates or a genuine previous price; Lemon Squeezy checkout's discount line. | Two-part price wording; discount named "İlk ay fiyatı"; dates if it becomes a campaign (m.14/1, 14/3). |
| R6 | `orta` | Interim: immediate termination only by e-mail, while signup is in-app (Yön. 23/3). | Build `confirmNow`. |
| R7 | `orta` | Pre-existing: Terms `law.p3` omits the mediation precondition (MSY 5/1-(k) as amended 2025; 6502 73/A). | §4.6 `law.p3`. |
| R8 | `düşük–orta` | Unused rights forfeited on the user's own closure (EK-1(ç)); unused rights on operator termination or Service end (EK-1(e)). Owner has decided; noted once. | Notice before closure (already in copy); `docs/account-closure.md` line. |
| R9 | `düşük` | Reading A of 15/1-(h): with a flat unit price the amount no longer differs; timing now follows MSY 12/3–4. Avukat teyidi gerekir. | `request.p1`. |
| R10 | `düşük` | Payment methods not named before the order (MSY 6/2-(b)). | `purchaseInfo.i6`, `rights.info.i6`, `subscription.info.i6`. |
| R11 | `düşük` | Lemon Squeezy's USD round trip: the charge can differ by a few kuruş from the VAT-inclusive total shown (MSY 5/1-(d), 5/3). Carried over. | Store tax-inclusive setting; operator refunds any excess. |
| R12 | `düşük` | Price or limit change for subscribers without notice (EK-1(h),(ı)). | `plans.p5`. |
| R13 | open | Lemon Squeezy as Merchant of Record may be the "satıcı/sağlayıcı" (§3.4). | Lawyer. |

Business note, not legal: `past_due` counts as active. Contracts unlocked during Lemon Squeezy's retry window stay unlocked even if the renewal finally fails.

## 6. Owner decisions needed

1. **Cancellation:** build the two-option dialog (`confirmNow`, recommended), or ship the interim e-mail route first (R6).
2. **Pro-rata refund on "hemen":** accept time-based pro-rata with no use-based deduction. That is what the law gives; see the abuse note in §3.2-(e).
3. **Subscription e-mails** `subscription-started` and `subscription-cancelled` (R3), and whether Lemon Squeezy's own mails are relied on instead (unverified).
4. **Seller identity:** fill `legal.entity.address`, and add a telephone number (new `legal.entity.phone`) for the subscription contract.
5. **Intro price:** a standing two-part price (recommended; no dates), or a campaign with start and end dates. If it should be once per customer, decide that, and enforce it in Lemon Squeezy.
6. **Name "Aylık Sınırsız":** keep it with the adjacent `fairUse` line (proposed), or rename it (for example "Aylık abonelik") to remove R4 entirely.
7. **Price-change notice period** in `plans.p5`: 30 days proposed.
8. **Operator termination of a subscriber:** approve the remainder-refund sentence in `termination.p2` (EK-1(e)). It is not the rejected rights p4.
9. **Closure with an active subscription:** the user chooses period end or now with refund (proposed in `termination.p3`); add one line to `docs/account-closure.md`.
10. **Refunded subscription payment:** keep contracts unlocked but say nothing (proposed), or add "veya bir dönem ücreti iade edildikten sonra" to `/refunds` `subscription.p3`.
11. **`eligibility.i3`:** remove it (proposed). Optionally, a spent-but-never-downloaded right counts as unused in the 14-day refund (needs dev).
12. **Refund timing:** drop the pack memo's "confirm the amount first" step (proposed, `request.p1`); `docs/billing.md` follows.
13. **Dates and versions:** `PDF_CONSENT_POLICY_VERSION`, `legal.refunds.lastUpdated` and `legal.effectiveDate` all move to the deploy day together. The consent comment in `consent.ts` should name the five texts recorded against the version: rights purchase, contract-screen purchase, immediate spend, subscription information, subscription start.
14. **CLAUDE.md "Public pages":** "No page speaks of credits or a balance" and the numbered-reference note for `/refunds` both need updating for this model (owner/dev).

## 7. statutes.md rows to add

Added in this run to `docs/legal/statutes.md` ("Consumer and data protection"), all `verified 2026-10-14`:
- **6502 SK art. 52/1–7**, art. 13–15, art. 73/A/1;
- **Abonelik Sözleşmeleri Yönetmeliği** art. 2/2, 5, 6/1–2, 7, 8/2, 13/1–2, 22/1, 22/4, 23/1, 23/3, 24/1, 25/1–3;
- **MSY** art. 5/1-(k), 5/4, 6/2-(a),(b), 7/1, 8/1, 9/1–2, 10/1, 12/3–4, and the opening words of 15/1;
- **Ticari Reklam ve Haksız Ticari Uygulamalar Yönetmeliği** art. 7/5, 9/1, 13/1–2, 13/4, 13/9, 14/1–3, 14/7, 29/2, EK A-7, A-9 (amendment RG 01.07.2026/33297, in force 01.08.2026);
- **Haksız Şartlar Yönetmeliği** art. 6/2–3 and EK-1(1)(ç),(e),(f),(ğ),(h),(ı) (original RG text; the consolidated text was not read).

**Watch list (not done in this run; the snapshot must move in the same commit as the rows):**
- add source `abonelik-yon` (`mevzuat: { tur: 7, no: "20480", tertip: 5 }`, `expectTitle: "ABONELİK SÖZLEŞMELERİ YÖNETMELİĞİ"`, articles 2, 5, 6, 13, 22, 23, 24, 25);
- add source `reklam-yon` (`{ tur: 7, no: "20435", tertip: 5 }`, `"TİCARİ REKLAM VE HAKSIZ TİCARİ UYGULAMALAR YÖNETMELİĞİ"`, articles 7, 13, 14, 29);
- add 6502 art. 52 and 73/A to `tkhk`;
- add MSY art. 6, 7, 8, 9, 10, 12 to `msy`;
- then run `npm run check:statutes -- --only abonelik-yon --skip-gazette` (and likewise for the others), followed by `--update-snapshots` in the same commit.

The script's mevzuat fetch needs a browser User-Agent. Plain `curl` hung in this run, so check `check-statutes.mjs`.

## 8. Gates when applying

- `messages/tr.json`: `npm run check:i18n` → `rm tsconfig.tsbuildinfo` → `npx tsc --noEmit`.
- `documents.ts` (new refunds articles, retention r9/r10, `plans` order): `npx tsc --noEmit`.
- The e2e pricing and smoke specs read visible text and will need the new strings.
- No migration change is proposed. The facts above match the unapplied `20261015120000`. If the dev changes the purge rules, r9/r10 move with them.

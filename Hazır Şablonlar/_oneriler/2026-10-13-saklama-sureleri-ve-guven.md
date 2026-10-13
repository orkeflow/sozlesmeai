# 2026-10-13 — Retention periods, closure runbook, `llm_usage` disclosure, privacy checkbox, trust badges

Hand-written INPUT to a copy edit in `messages/tr.json`, to `src/components/legal/documents.ts` (new rows) and to
the migration that installs the monthly purge. Not a template proposal: the file name matches no template id, so
`npm run export:templates` ignores it. **Read-only run.** No code, message, migration or template file was edited.

This continues `2026-10-13-gizlilik-saklama-okumasi.md`, whose proposals shipped in dda08a2 with `retention.p3`
Option B. Owner's new decisions (2026-10-13):
- (a) a closure script and runbook exist or will exist;
- (b) retention periods are set in this work and a monthly pg_cron job enforces them;
- (c) disclose `llm_usage`;
- (d) rethink the privacy checkbox;
- (e) verifiable trust badges only, no "zero log" claim.

**Placeholder convention.** `{…}` inside a proposed Turkish sentence marks a period the owner picks in part (b).
The text inside the braces is the **recommended** option. **Replace the braces with literal words before shipping**:
next-intl parses `{…}` as an ICU argument, and `{üç yıl}` is not a valid argument name, so it throws at render.

Verdict key: **LIVE DEFECT** (shipped text contradicts a rule in force) / **CHANGE** / **MINOR** / **OK**.

---

## Sources relied on (this run)

| Source | Status | Used for |
| --- | --- | --- |
| KVKK 4/2-(d), 7/1–3, 11/1-(e), 13/1–3; Yönetmelik 7/1, 12/1; Başvuru Tebliği 5/1 | `verified 2026-10-13` (earlier run today) | (a), (b) |
| Silme Yönetmeliği art. 4 (definitions: *anonim hale getirme* = "başka verilerle eşleştirilse dahi hiçbir surette kimliği belirli veya belirlenebilir bir gerçek kişiyle ilişkilendirilemeyecek hale getirilmesi"; *periyodik imha*), art. 5/1–3, art. 7/3, art. 11/1–4 | **verified 2026-10-13**, kvkk.gov.tr/Icerik/5441 (model-summarised fetch; sentences returned verbatim). Art. 5/1: the policy duty attaches to controllers obliged to register with VERBİS. 5/3: controllers without that duty keep the deletion duty. 7/3: every deletion/destruction/anonymisation operation is recorded, and the records are kept "en az üç yıl". 11/1–2: first periodic destruction, interval ≤ 6 months. 11/3: no policy duty → within three months. 11/4: Board may shorten. | (b), (a) |
| VERBİS exemption: Board decision 2025/1572 (04.09.2025; RG 01.10.2025/33034) and 2025/2393 (25.12.2025) | **secondary-sourced 2026-10-13** (erdem-erdem.av.tr summary; consistent search extracts). Exempt: fewer than 50 employees **and** balance sheet below 100 million TL, main activity not special-category data. For controllers that keep **no balance-sheet books, only the employee criterion applies.** | (b) branch |
| KVKK Board principle decision 2026/347 (18.02.2026; RG 24.03.2026/33203) | **verified 2026-10-13 (substance)**: Lexpera and hukukihaber.net, both via model-summarised fetches, which agree. Aydınlatma and açık rıza must be separate. "Okudum ve kabul ediyorum" / "okudum ve onaylıyorum" in an aydınlatma context is unlawful; "**okudum ve anladım**" is named as the appropriate statement; "aydınlatma metinleri sözleşme niteliği taşımamaktadır". | (d) |
| Aydınlatma Tebliği art. 5/1-(f): where processing rests on explicit consent, aydınlatma and consent are carried out separately | secondary-sourced (search extracts); nothing printed | (d) |
| KVKK 5/2-(f): "İlgili kişinin temel hak ve özgürlüklerine zarar vermemek kaydıyla, veri sorumlusunun meşru menfaatleri için veri işlenmesinin zorunlu olması" | **verified 2026-10-13**: an exact-phrase search matched multiple reproductions (cottgroup and others). mevzuat.gov.tr did not resolve, and the kvkk.gov.tr/Icerik/4190 PDF did not parse. | (c) `purposes.i4` |
| GDPR art. 6(1)(f), 12(3) (one month, extendable by two), 13(2)(a) (storage period "or if that is not possible, the criteria") | **verified 2026-10-13**, gdpr-info.eu | (a), (b), (c) |
| Mesafeli Sözleşmeler Yönetmeliği art. 20/1: "Satıcı veya sağlayıcı … cayma hakkı, bilgilendirme, teslimat ve diğer hususlardaki yükümlülüklerine dair her bir işleme ilişkin bilgi ve belgeyi üç yıl boyunca saklamak zorundadır." (amended RG 23.08.2022/31932) | **verified 2026-10-13**, Lexpera consolidated text (model-summarised fetch, sentence returned verbatim) | (b) cat. 1 |
| TBK 146: "Kanunda aksine bir hüküm bulunmadıkça, her alacak on yıllık zamanaşımına tabidir." | **verified 2026-10-13**, av-saimincekas.com verbatim | (b) cat. 1 |
| 6502 SK art. 16: provider liable for a defective service for two years from performance unless a longer period is set | secondary-sourced (substance only, several law-firm pages); nothing printed | (b) cat. 1 |
| VUK 253 (five years, counted from the year after the record's year); TTK 82 (ten years for merchants) | secondary-sourced (substance only); nothing printed | (b) cat. 1 MoR analysis |
| Supabase Auth `SoftDeleteUser` / `SoftDeleteUserIdentities` (`supabase/auth`, `internal/models/user.go`, master) | **read 2026-10-13**: email/phone → `sha256(id + value)` obfuscation; `encrypted_password` → null; tokens cleared; `deleted_at` set; **every key of `raw_user_meta_data` and `raw_app_meta_data` set to null**; `Logout`; identities: `identity_data` keys nulled, `provider_id` obfuscated | (a) |
| Vercel docs: functions default to `iad1` (Washington, D.C.) for new projects unless changed in project settings or `vercel.json` | search extract 2026-10-13; the repo has no `regions` setting, so this project's actual region is **not established** | (e) badge 1 |

**No proposed sentence prints a statute number** except `purposes.i4`, which already prints `KVKK m. 5/2-f; GDPR
m. 6/1-f`, both now `verified`. No Policy article number is printed: cross-references use section titles. I checked
those titles against `tr.json`: “Saklama süreleri”, “İletişim ve başvuru”, “Yapay zekâ sağlayıcılarına aktarım”,
“Verilerin saklandığı yer ve yurt dışına aktarım”, “Çerezler”, “İşleme amaçları ve hukuki sebepler”, “İlgili kişi
olarak haklarınız”.

## Fact check against code and the live DB (read-only)

| Fact | Evidence | Consequence |
| --- | --- | --- |
| `contract_payments`, `pdf_payment_consents`, `contract_operation_runs`, `llm_usage` have **no FK to `contracts`** (only `workspace_id → workspaces` restrict) | `pg_constraint` | Deleting a contract leaves these rows with a dangling `contract_id`. The owner's plan works without a schema change, and "contract no longer exists" can be tested with `not exists`. |
| `contract_versions`, `contract_messages`, `contract_findings`, `contract_documents`, `contract_shares`, `contract_interviews` cascade from `contracts` | `pg_constraint` | Cascade covers what the owner listed. **`contract_documents` holds the Storage paths and cascades away**, so the runbook must read the paths *before* deleting contracts. |
| `workspace_activity.metadata` is empty for all 24 rows (kinds: contract_created 12, member_joined 5, pdf_paid 5, pdf_refunded 2) | query | "Identifies the user only by uuid" is true for the activity rows. |
| `raw_user_meta_data` keys: `email`, `email_verified`, `full_name`, `locale`, `phone_verified`, `privacy_accepted_at`, `sub`, `terms_accepted_at`; `auth.identities.identity_data` carries the same keys | query | The consent timestamps live **only** in user metadata and identity data, and both are wiped by Supabase soft delete. See R1. |
| `auth.audit_log_entries`: 0 rows | query | Nothing extra to clean there today. |
| `pg_cron` available (1.6.4), **not installed** | `pg_available_extensions` | The purge migration must `create extension pg_cron`. |
| `private.contract_creations` window is a rolling `now() - interval '24 hours'` | `20260926110000_daily_contract_limit.sql` | 2 days is enough (cat. 6). |
| Lemon Squeezy checkout `expires_at` = 24 h | `src/lib/payments/lemonsqueezy/api.ts` (`CHECKOUT_TTL_MS`) | An unconsumed consent cannot be consumed by a new order after a day (cat. 1, sub-rule). |
| `/admin` reads `llm_usage` for 2 × 30 days | `getAdminFinancials(windowDays = 30)` | A 60-day operational need (cat. 4). |
| Platform admins can SELECT `contracts` (title, status), `profiles`, `workspaces`, `workspace_members`, `contract_payments`, `pdf_payment_consents`, `llm_usage`, `contract_operation_runs`, `admin_audit_log`; **not** `contract_versions`/`messages`/`findings`/`documents`/`interviews` | `pg_policies` | Badge 5 must speak of the contract **text** and not of "the contract". `security.i1` is overstated (O-1). |
| Only personal workspaces exist (5, one member each); `createWorkspaceAction` creates team workspaces, but no invite path exists in `src/` | query + grep | Every workspace a user can reach is theirs alone, so "delete the user's contracts" has no third-party victim today. If invites ever ship, the closure text and the runbook change. |
| Template path (`createFromTemplateAction`, `src/components/templates/*`) imports no AI module and makes no `fetch` | grep | Badge 6 is true as scoped. |
| AI call sites: `/turn`, `/interview`, `/guided`, `/draft`, `/review`, `/suggest`, and `createContractAction` (first turn) — all triggered by a user action | grep | Badge 4 is true. `aiProviders.p2` omits suggestions and drafting (O-2). |
| No analytics/tracking package or script | `package.json`, `src/` grep | Badge 3 is true for the app. The Lemon Squeezy checkout is LS's own page. |
| OpenAI keys exist in `aiProviders.i2` / `processors.r3`, but `documents.ts` does **not** render them | `documents.ts` | No visible inaccuracy. Dead keys only. |

---

## (a) Closure runbook → `retention.p3` Option A and `r1Value`

### Answer to the owner's question

**Yes. With the script and a written runbook in place, the hedge "değerlendirilir … mevzuatta öngörülen süre
içinde sonuçlandırılır" can go.** The text can say what happens, and say "en geç otuz gün içinde" (KVKK 13/2,
verified; also within GDPR 12(3)'s one month). **But do not write "anonim hâle getirilir"** about anything the
script touches. Under the Yönetmelik art. 4 definition (verified), anonymous data cannot be linked to a person
"başka verilerle eşleştirilse dahi". The retained rows keep the user's uuid, and payment rows keep `ls:<order id>`,
which Lemon Squeezy can map back to an e-mail address. Those rows are **pseudonymised**, not anonymised. For the
profile and the auth row, the identifying *values* are replaced, which is deletion of those values. The accurate
verb is therefore "silinir" for the listed data, and "silinmez … süre dolunca silinir" for the retained rows.

### Runbook gaps found (fix before Option A ships)

- **R1 — BLOCKING for the owner's plan: soft delete destroys the consent timestamps.** `SoftDeleteUser` sets
  *every* `raw_user_meta_data` key to null, and `SoftDeleteUserIdentities` does the same to `identity_data`. The
  plan to "keep the Terms and Privacy timestamps in user_metadata" therefore cannot work. Before the soft delete, copy
  `terms_accepted_at` and `privacy_accepted_at` into the closure record (see R2). This also means the script does
  not need to delete name/locale from metadata by hand, because soft delete does it.
- **R2 — Yönetmelik 7/3 (verified): every deletion operation must be recorded and the record kept at least three
  years.** Today nothing records a closure, and nothing records the planned monthly purge. Proposal: the script writes
  one `admin_audit_log` row per closure. Fields: actor = operator, `resource_type = 'account_closure'`,
  `resource_id` = user uuid, `detail` = request date, completion date, counts deleted per table, Storage objects
  deleted, `terms_accepted_at`, `privacy_accepted_at`. No name, no e-mail. The monthly purge writes one row per run
  with counts per table. This is why `admin_audit_log` gets a three-year period in (b) cat. 5.
- **R3 — Order of operations for Storage.** `contract_documents` holds the object paths and cascades with the
  contract. The script must (1) list the paths, (2) delete the Storage objects, (3) delete the contracts. Otherwise
  the PDFs are orphaned with no index.
- **R4 — The auth e-mail stays as `sha256(user id + e-mail)`.** Anyone who has the uuid (it is in every retained
  row) can test a candidate address against it, so it is a pseudonym and not a deletion. Two acceptable paths:
  - (i) after the soft delete, overwrite `auth.users.email` with a value not derived from the address (for example
    `<uuid>@deleted.invalid`), so that "e-posta adresi … silinir" is literally true; **recommended**;
  - (ii) keep the hash and use the alternative clause given under p3 below.
- **R5 — Scope = every workspace whose `owner_id` is the user** (personal and team). Anonymise each workspace
  `name`; the `slug` is `ws-<uuid>` and needs nothing. Reset `profiles.locale` to the default. If an invite flow ever
  ships, a shared workspace's contracts are not the closing user's alone, and this text must change.
- **R6 — Identity and deadline.** Act only on a request from the registered address (Tebliğ 5/1, verified). Run the
  30-day clock from receipt (KVKK 13/2). The reply states what was deleted and what is kept, and why. It also states
  that Lemon Squeezy, as a separate controller, answers for its own copy. If a paid contract is still inside the
  refund window, say so before executing, because deleting the contract ends the PDF right.
- **R7 — Third parties.** Yönetmelik 12/1-(b) (verified) requires notifying third parties to whom the data was
  transferred. For processors with fixed provider-side retention (Anthropic, Resend), whether a notice is needed
  per closure is a lawyer question. No text depends on it. Avukat teyidi gerekir.

### Check against `scripts/close-account.mjs` (uncommitted, appeared during this run; not written by this agent)

- **R1 is live in the script.**
  - Step 6 clears every metadata key except `terms_accepted_at` / `privacy_accepted_at`. Its comment says
    "Soft-delete metadata'ya dokunmadığı için önce".
  - Step 7 then calls `DELETE /auth/v1/admin/users/{id}` with `should_soft_delete: true`.
  - The `SoftDeleteUser` source, re-read verbatim this run, contains `// set raw_user_meta_data to {}` and nulls
    every key, including the two the script means to keep.
  - The verification `Object.keys(after.user_metadata ?? {}).every((key) => KEPT_METADATA.has(key))` is vacuously
    true on `{}`, so the loss is reported as OK.
  - Fix: write the two timestamps into the closure record **before** step 7, and change the check to assert the
    closure record holds them.
- **R2 is open.** The script writes no `admin_audit_log` (or other) record of the operation.
- **R3 holds.** The script reads `contract_documents.storage_path` and lists Storage by workspace prefix before deleting.
- **R4:** the profile e-mail becomes `closed-<uuid>@deleted.invalid` (good). The **auth** e-mail is left as the
  soft-delete hash, so path (ii) wording applies unless the script also overwrites `auth.users.email`.

### Proposed `legal.privacy.articles.retention.p3` — Option A, final (ship only once R1–R4 hold)

> Hesabınızın kapatılmasını ve verilerinizin silinmesini, hesabınıza kayıtlı e-posta adresinden “İletişim ve başvuru” bölümündeki adrese yazarak talep edebilirsiniz. Talep en geç otuz gün içinde sonuçlandırılır. Bu kapsamda hesabınız kapatılır ve tüm oturumlarınız sonlandırılır; sözleşmeleriniz, sürümleri, sohbet geçmişi, tutarlılık kontrolü bulguları, PDF dosyaları ve paylaşım bağlantıları silinir; hesap kaydınızdaki ad, e-posta adresi, parola özeti ve dil tercihi ile çalışma alanlarınızın adı silinir. Ödeme ve cayma hakkı onayı kayıtları, işlem ve kullanım kayıtları ile Kullanım Koşulları'nı kabul ettiğiniz ve Gizlilik Politikası'nı okuyup anladığınızı beyan ettiğiniz zamana ilişkin kayıt bu talep üzerine silinmez. Bu kayıtlarda adınız ve e-posta adresiniz yer almaz; kayıtlar bir kullanıcı numarası ve varsa ödeme işlem numarasıyla tutulur ve yukarıdaki tabloda her biri için gösterilen süre dolunca silinir. Lemon Squeezy'nin ayrı bir veri sorumlusu olarak kendi adına tuttuğu ödeme bilgileri bu talebin kapsamı dışındadır; bu bilgiler için Lemon Squeezy'ye başvurabilirsiniz.

**If R4 path (ii) is chosen** (hash kept), replace "hesap kaydınızdaki ad, e-posta adresi, parola özeti ve dil
tercihi ile çalışma alanlarınızın adı silinir." with:

> hesap kaydınızdaki ad, parola özeti ve dil tercihi ile çalışma alanlarınızın adı silinir; e-posta adresiniz hesap kaydında yalnızca kullanıcı numaranızla birlikte özetlenmiş biçimde kalır.

**Rationale.** KVKK 7/1, 11/1-(e), 13/2–3 and Yönetmelik 12/1-(a) (all verified) make deletion a duty once the
reason ends, within 30 days of the request. Account closure ends the contract-performance basis for account data
and contract content. The retained rows are listed by name with the reason they are kept (Yönetmelik 12/1-(c): a
reasoned partial refusal). The reader is told how they are still linked to the person (uuid + order number), which
is the honest description of pseudonymisation. The sentence "süre dolunca silinir" holds only once (b) ships. Until
the cron job runs, keep the current r4/r5 wording ("saklama sebebi devam ettiği sürece") and end this sentence at
"bu talep üzerine silinmez; yukarıda belirtilen amaçlarla, saklama sebebi devam ettiği sürece saklanır."

The consent-timestamp record replaces the old "Kullanım Koşulları ile Gizlilik Politikası'nı kabul ettiğiniz" phrase
and already uses the (d) wording.

### Proposed `legal.privacy.articles.retention.r1Value` (closure sentence settled; includes (d) wording)

> Ad, e-posta adresi, parolanın özeti ve arayüz dili tercihi hesabınız açık olduğu sürece saklanır ve hesabın kapatılmasıyla silinir. Kullanım Koşulları'nı kabul ettiğiniz ve Gizlilik Politikası'nı okuyup anladığınızı beyan ettiğiniz zamana ilişkin kayıt, bu beyanların ispatı için hesabın kapatılmasından sonra {üç yıl} saklanır. Hizmet içinde hesabı silme işlevi bulunmaz; hesabın kapatılması başvuru yoluyla talep edilir.

`{üç yıl}` = the closure record's period (cat. 5, Option B). The timestamps travel in that record (R1, R2).

---

## (b) Retention periods for the monthly purge

### Which Yönetmelik art. 11 branch applies, and does a monthly job satisfy it?

1. **Policy duty → registration duty.** Yönetmelik 5/1 (verified) ties the duty to keep a retention-and-destruction
   policy to the VERBİS registration duty. Art. 11/1–2 (periodic destruction, interval ≤ 6 months) applies to
   controllers with a policy. Art. 11/3 (verified) applies to controllers without that duty: delete **within three
   months** of the duty arising.
2. **VERBİS exemption (secondary-sourced).** Decision 2025/1572 exempts controllers with fewer than 50 employees and
   a balance sheet below 100 million TL whose main activity is not special-category data. Decision 2025/2393 applies
   only the employee criterion to controllers that keep no balance-sheet books. The operator is a natural person, a
   non-merchant, with no employees, whose main activity is not special-category processing. On those facts the
   operator is **exempt**, so **art. 11/3 (three months) is the applicable branch.** Re-check if the business is
   incorporated or hires staff. Whether the operator is in law a merchant (TTK 12, unverified) does not change this
   result, because the employee criterion is met either way. Avukat teyidi gerekir.
3. **Safe assumption.** Plan for the strictest branch: three months.
4. **Does a monthly job satisfy both branches? Yes.** A job on the 1st of every month deletes a row at most about
   31 days after its period ends. That is inside 11/3's three months, and the interval is far below 11/1–2's six
   months. If the operator ever adopts a policy voluntarily, it must state that interval (11/2). Two conditions:
   - the job must actually run, so watch `cron.job_run_details`;
   - each run must leave a record (Yönetmelik 7/3, see R2).
   - Closure-triggered deletion is **not** the job's work. The runbook does it within 30 days (12/1-(a)).

### Is the VUK/TTK book-keeping period the operator's duty for these rows?

**Not for these rows.** VUK 253 (five years) and TTK 82 (ten years, merchants) attach to the operator's own
**books and supporting documents** (secondary-sourced, substance). Lemon Squeezy is the Merchant of Record: it is the
seller of record and issues the invoice to the buyer. The operator's tax documents are what it receives from Lemon
Squeezy (payout statements, fee invoices), kept in its own accounting files outside the database. A
`contract_payments` row is a technical link (order reference ↔ contract ↔ PDF right). It is not an invoice or
ledger entry, and it carries no amount. **Do not cite a tax or commercial-law period as the basis for these rows.**
Doing so would also imply the operator invoices the buyer, which contradicts `processors.r5Value`. Mali müşavir /
avukat teyidi gerekir, especially on whether the operator itself is a taxpayer that must register; that question is
already open in `state.json`.

### Per-category options

"Contract gone" = `not exists (select 1 from contracts where id = row.contract_id)`. "Monthly run" = the first purge
after the condition is met.

#### 1. `contract_payments` + `pdf_payment_consents`

Hard constraint: while the contract row exists, the paid row carries the PDF right and the refund tombstone. No
option deletes it then. Anchor date per row: `greatest(paid_at, refunded_at, first_delivered_at, created_at)` for
payments, `consented_at` for consents.

| Option | Period | Starts | Basis (status) |
| --- | --- | --- | --- |
| **A — recommended** | while the contract exists; once gone, **3 years** from the last payment event | later of contract deletion/closure and anchor + 3 y | MSY art. 20/1 (**verified**): seller/provider keeps per-transaction records on withdrawal, information and delivery for three years. LS is the seller of record, so art. 20 may bind LS and not the operator, but the operator's own screen collects the withdrawal-waiver consent, and this is the record that proves it (KVKK 5/2-(e), verified). Three years also covers the two-year defective-service window (6502 art. 16, secondary). |
| B | contract exists; once gone, **2 years** | same, anchor + 2 y | 6502 art. 16 two-year defective-service limitation (secondary-sourced). Relies on LS, not the operator, being the MSY seller. Shorter, but loses the evidence if a lawyer reads art. 20 as binding the operator. |
| C | contract exists; once gone, **10 years** | same, anchor + 10 y | TBK 146 general limitation (**verified**). The most defensive period against any contract claim, but hard to call "necessary" (KVKK 4/2-(d)) for a fixed-price item that LS refunds and invoices. Not recommended. |

**Sub-rule for all options:** a consent that never became a payment (no order reference written) is deleted
**30 days** after `consented_at`, whether or not the contract exists. Code basis: checkout expires after 24 h, so no
new order can consume it. 30 days leaves a margin for webhook retries (LS retry schedule not verified). Deleting it
costs the user nothing: a new checkout records a new consent. Today 13 consents vs 5 payments, so most consent rows
are this kind.

#### 2. `workspace_activity` (dashboard feed, last 12 rows read)

| Option | Period | Starts | Basis |
| --- | --- | --- | --- |
| A | 6 months | `created_at` | Purpose only (KVKK 4/2-(d)): feed display. A quiet workspace's feed empties after six months. |
| **B — recommended** | **12 months** | `created_at` | Purpose only. A year of feed covers any realistic look-back. `pdf_paid` / `pdf_refunded` duplicate `contract_payments`, which keeps the evidence, so no legal-claim period is needed here. |
| C | 24 months | `created_at` | Purpose only. Longer than the display purpose needs. |

No statute sets this period. Owner's decision kept: closure does not delete these rows early. Note: after closure,
the display purpose is gone. If a lawyer prefers, "delete the closed account's workspace rows at the first monthly
run" is the stricter alternative.

#### 3. `contract_operation_runs` (per-contract AI limit counter; rows deleted only when the contract is gone)

| Option | Wait after the contract is gone | Basis |
| --- | --- | --- |
| **A — recommended** | **none**: first monthly run (effectively ≤ ~1 month) | The counter's only purpose is the limit for *that* contract, which ends with the contract. A recreated contract has a new id and starts at zero anyway. Abuse across contracts is covered by `private.contract_creations` (daily limit) and cost by `llm_usage`. |
| B | 90 days (implement as: contract gone **and** run `created_at` older than 90 days) | Keeps an abuse-investigation window. The table has no contract-deletion timestamp, so "N days after deletion" needs either this proxy or a deletion tombstone. |
| C | 12 months (same proxy) | Aligns with cat. 2. More than the purpose needs. |

#### 4. `llm_usage` (token telemetry: workspace, contract, model, token counts; no content)

| Option | Period | Starts | Basis |
| --- | --- | --- | --- |
| **A — recommended** | **90 days** | `created_at` | `/admin` reads 60 days (2 × 30-day window) and 90 days gives one month of margin. Cost history beyond that is in the Anthropic console, so the database copy is not needed. KVKK 5/2-(f) / GDPR 6(1)(f) (verified). |
| B | 6 months | `created_at` | Room for a half-year cost comparison inside `/admin`, if that is ever built. |
| C | 13 months | `created_at` | Year-on-year comparison. Weakest necessity argument. |

**Not recommended: "keep a monthly aggregate as anonymous data".** With five users, a month's per-model total can
equal one user's usage. While payment rows (cat. 1) exist, it could be re-linked, so it would not meet the art. 4
anonymity test.

#### 5. `admin_audit_log` (0 rows; nothing writes it yet)

| Option | Period | Starts | Basis |
| --- | --- | --- | --- |
| A | 1 year | `created_at` | Admin-action accountability only. **Valid only if** closure and purge records are kept elsewhere. |
| **B — recommended** | **3 years** | `created_at` | Yönetmelik 7/3 (**verified**): records of deletion/anonymisation operations kept "en az üç yıl". Making this table the home of the closure record and the purge record (R2) fixes the floor. Deleting at the first monthly run after three years is ≥ 3 years. |
| C | 5 years | `created_at` | Above the floor with no further purpose identified. |

#### 6. `private.contract_creations` (daily 5-contract limit; rolling 24 h)

| Option | Period | Mechanism | Basis |
| --- | --- | --- | --- |
| **A — recommended (owner's 2 days confirmed)** | **2 days** | delete `created_at < now() - interval '2 days'` **inside the insert function** (as `claim_email_send` does) + the monthly job as a backstop | The limit reads 24 h; the second day is clock and boundary margin. Without the inline delete, a monthly-only job keeps rows up to ~32 days and the published "iki gün" would be false. |
| B | 7 days | monthly backstop or inline | A week's abuse look-back. |
| C | ~1 month | monthly job only | Simplest, but the text would have to say "en geç bir ay". |

#### 7. Support mailbox (contact-form messages, closure and other KVKK requests) — manual

| Option | General support threads | KVKK applications (incl. closure) | Basis |
| --- | --- | --- | --- |
| **A — recommended** | delete **12 months** after the last message in the thread | keep the request and the reply **3 years** after the reply | General: purpose only (follow-up questions, refunds in progress). KVKK: proof that a request was received and answered within 30 days. It is the only record linking the e-mail address to the uuid-only closure record, and parallels Yönetmelik 7/3's three years. |
| B | 6 months | 1 year | Shorter; loses the request evidence while a closure record still exists. |
| C | 24 months | 5 years | Longer than any identified purpose. |

**Practice:** file KVKK requests in a separate mailbox folder ("KVKK başvuruları"). On the purge day each month,
delete threads past their period, from inbox **and** trash. Note the run in a one-line log so 7/3 is met for the
mailbox too.

### Engineering constraints for the purge migration (not legal text)

1. `create extension if not exists pg_cron;` then one job, e.g. `0 3 1 * *` (UTC).
2. `private.purge_expired_records()` is SECURITY DEFINER, with execute revoked from `public`, `anon`,
   `authenticated` and `service_role`. The append-only triggers on `workspace_activity`, `contract_operation_runs`
   and `admin_audit_log` currently block DELETE even for `service_role`. Give them **one** controlled exception, for
   example a transaction-local GUC that only this function sets. Do not disable the triggers. Update
   `supabase/checks/security_assertions.sql` so it proves the exception is unreachable from the API roles.
3. The function writes one `admin_audit_log` row per run with counts per table (Yönetmelik 7/3). Check that
   `actor_id` accepts a system actor.
4. After applying: run `security_assertions.sql`, then `select … from cron.job_run_details` after the first run.
5. Pick the periods, then fill the `{…}` placeholders in r1/r4/r5/r6/r8 **in the same change** (maintenance rule,
   `docs/privacy-retention-ux.md` §4).

---

## (c) `llm_usage` disclosure (O2 from the previous read)

### `legal.privacy.articles.dataCategories.i5` — CHANGE

> İşlem ve kullanım kayıtları: her sözleşme için yapay zekâ işlemlerinin çalıştırılma kayıtları; her yapay zekâ işleminde kullanılan model ile işlenen ve üretilen metin miktarını gösteren sayılar (token sayıları; içerik değil); günlük sözleşme oluşturma sınırı için sözleşme oluşturma zamanları; çalışma alanı etkinlik kayıtları ve yönetici işlemlerine ilişkin denetim kayıtları.

(This also discloses `private.contract_creations`, which no category named.)

### `legal.privacy.articles.purposes.i4` — CHANGE (recommended: extend; no `documents.ts` change)

> Hizmet'in güvenliğinin sağlanması, kötüye kullanımın önlenmesi, arızaların giderilmesi ve yapay zekâ işlemlerinin maliyetinin ölçülmesi — meşru menfaat (KVKK m. 5/2-f; GDPR m. 6/1-f).

Alternative: a separate `purposes.i7` ("Yapay zekâ işlemlerinin maliyetinin ölçülmesi — meşru menfaat (KVKK m.
5/2-f; GDPR m. 6/1-f).") needs a new list entry in `documents.ts`.

**Rationale.** The legal basis is legitimate interest (KVKK 5/2-(f), GDPR 6(1)(f), both verified). Performance of the
contract does not need per-call cost data, and no legal obligation requires it. The balance favours the operator:
- no content is stored;
- the rows are pseudonymous (uuid only);
- the period is short (90 days recommended);
- the only use is the operator's own cost view.

Notice: the processing already happens, so this text **closes a disclosure gap**. It is not a new purpose under
`changes.p2`. Publish it at once with the effective date set to the deploy day. Do not hold a gap open for a
notice period.

### New retention row — `legal.privacy.articles.retention.r8Label` / `r8Value` (needs a `dl` row in `documents.ts`)

**r8Label:**

> Yapay zekâ kullanım ölçümleri

**r8Value:**

> Her yapay zekâ işleminde kullanılan model ile işlenen ve üretilen metin miktarını gösteren sayılar (token sayıları), maliyetin ölçülmesi amacıyla çalışma alanı ve sözleşme numarasıyla birlikte kaydedilir; sohbet veya sözleşme içeriği bu kayıtlara yazılmaz. Kayıtlar oluşturulmalarından {doksan gün} sonra, aylık periyodik imhada silinir; hesabın kapatılması bu süreyi değiştirmez.

Row order: after r5, before r6. `llm_usage` is not append-only, so it gets its own row instead of joining r5's
"değiştirilemez" sentence.

---

## (d) Privacy checkbox (O3) — **LIVE DEFECT**

**Finding.** KVKK Board principle decision 2026/347 (RG 24.03.2026) names "okudum ve kabul ediyorum" in an aydınlatma
context as unlawful and names "**okudum ve anladım**" as the appropriate statement. The shipped
`auth.signup.privacyConsentLabel` is "<link>Gizlilik Politikası</link>'nı okudum, kabul ediyorum." That is the
formula the Board rejects, and it has been on the live signup screen since before the decision was published. A
second sentence conflicts with the same decision's "aydınlatma metinleri sözleşme niteliği taşımamaktadır":
`legal.privacy.articles.controller.p2` says the Policy "Kullanım Koşulları'nın ayrılmaz bir parçasıdır".

**Recommendation: keep the checkbox, change its statement to "okudum ve anladım".**
- It uses the Board's own wording.
- It keeps evidence that the notice was given, which the controller must be able to show.
- It needs no code change: `privacy_accepted_at` keeps its name and still records the moment.
- The Terms checkbox stays "kabul ediyorum", because the Terms are a contract.

A box-less notice line is also lawful (alternative below). It gives weaker evidence and needs a code change to
drop the validation.

GDPR: neither form is consent. "Read and understood" does not present the notice as something to agree to. The
processing rests on 6(1)(b)/(c)/(f) as `purposes` states. No consent text exists, so Tebliğ 5/1-(f)'s separation is
met trivially. (EDPB consent guidance not re-verified this run; supporting only.)

### Recommended texts

`auth.signup.privacyConsentLabel`:

> <link>Gizlilik Politikası</link>'nı okudum ve anladım.

`validation.privacyRequired`:

> Devam etmek için Gizlilik Politikası'nı okuyup anladığını belirtmelisin.

`legal.privacy.articles.dataCategories.i7`:

> Kabul ve beyan kayıtları: Kullanım Koşulları'nı kabul ettiğiniz ve Gizlilik Politikası'nı okuyup anladığınızı beyan ettiğiniz ana ilişkin zaman bilgisi.

`legal.privacy.articles.retention.r1Value`: the text given under (a) above.

`legal.privacy.articles.controller.p2` (same decision):

> Bu Politika, Hizmet'in web uygulaması üzerinden yürütülen tüm işleme faaliyetlerini kapsar. Bir bilgilendirme metnidir; sözleşme hükmü niteliği taşımaz ve kabulünüze bağlı değildir.

### Alternative (no checkbox) — only if the owner prefers

- `auth.signup.privacyConsentLabel` becomes a plain line under the Terms box: "Kişisel verilerinin nasıl işlendiği <link>Gizlilik Politikası</link>'nda açıklanır."
- `validation.privacyRequired` is removed.
- `dataCategories.i7`: "Kabul ve bilgilendirme kayıtları: Kullanım Koşulları'nı kabul ettiğiniz ve Gizlilik Politikası'nın size kayıt sırasında gösterildiği ana ilişkin zaman bilgisi."
- `r1Value`: replace "Gizlilik Politikası'nı okuyup anladığınızı beyan ettiğiniz" with "Gizlilik Politikası'nın size gösterildiği".

---

## (e) Trust badges

Proposed key paths; placement is a design decision: `trust.badges.<id>.title` / `.body` for in-app or landing use
(sen), and `legal.privacy.summary.*` for the Policy (siz). One badge per verifiable fact. None says "güvenli",
"tam", "hiç" or "garanti".

| # | Candidate | Verdict |
| --- | --- | --- |
| 1 | "Veritabanı ve dosyalar AB'de (İrlanda) barındırılır" | **Misleading as worded.** The storage part is true (Supabase, Ireland). Read alone, the badge implies the data stays in the EU, but the app server (Vercel; region not set in repo, default `iad1`), the AI provider (US), Resend and Lemon Squeezy all process it outside. Narrowed: name *storage*, and say processing also goes abroad, as `transfers.p2` does. |
| 2 | "PDF dış bir hizmete gönderilmeden üretilir" | True (headless Chromium in the app's own function; no remote renderer). "Kendi sunucusunda" would overstate, because the server is the hosting provider's; "uygulamanın çalıştığı sunucuda" is exact. |
| 3 | "Reklam, profilleme veya üçüncü taraf izleme çerezi yok" | True for the app (no analytics package; three first-party cookies). Scope it to the app, because the hosted checkout is LS's page. |
| 4 | "Yazdıkların … yalnızca sen bir işlem başlattığında iletilir" | True. Every AI call site is behind a user action, including the first turn on "Sıfırdan oluştur". Name the actions so "işlem" is not read as "clicking anything". |
| 5 | "Sözleşmen yalnızca çalışma alanının yetkili üyelerine görünür" | **Overstated.** Platform-admin accounts can read the `contracts` row (title, status) via RLS, and a share link opens it to anyone holding the link. True only of the contract *text*, versions and chat. |
| 6 | "Hazır şablon formundaki bilgiler yapay zekâya gönderilmez" | True as scoped. Keep the "unless you later use AI on it" half in the same badge. |

### Final badge texts (in-app / landing — "sen")

**`trust.badges.storage.title`:**

> Veritabanı AB'de (İrlanda)

**`trust.badges.storage.body`:**

> Hesabın, sözleşmelerin ve PDF'lerin Avrupa Birliği'nde (İrlanda) bulunan veritabanında ve dosya deposunda saklanır. Uygulama barındırma ve yapay zekâ hizmetleri nedeniyle verin AB ve Türkiye dışına da aktarılır.

**`trust.badges.pdf.title`:**

> PDF uygulama içinde üretilir

**`trust.badges.pdf.body`:**

> PDF'in, uygulamanın çalıştığı sunucuda oluşturulur; sözleşme metni bunun için ayrı bir PDF hizmetine gönderilmez.

**`trust.badges.cookies.title`:**

> İzleme çerezi yok

**`trust.badges.cookies.body`:**

> Uygulamada reklam, profilleme veya üçüncü taraf izleme çerezi ve analiz aracı kullanılmaz; yalnızca oturum, dil ve çalışma alanı çerezleri vardır. Ödeme, Lemon Squeezy'nin kendi sayfasında yapılır ve onun şartlarına tabidir.

**`trust.badges.ai.title`:**

> Yapay zekâya yalnızca senin işleminle

**`trust.badges.ai.body`:**

> Yazdıkların ve sözleşme metnin, yapay zekâ sağlayıcısına (Anthropic) yalnızca sen bir yapay zekâ işlemi başlattığında iletilir: “Sıfırdan oluştur” ile ilk mesajını gönderdiğinde, bir soruyu yanıtladığında, taslak oluşturduğunda ya da kontrol veya öneri istediğinde. Her seferinde yalnızca o sözleşmenin içeriği iletilir.

**`trust.badges.visibility.title`:**

> Sözleşmeni çalışma alanın görür

**`trust.badges.visibility.body`:**

> Sözleşmenin metni, sürümleri ve sohbet geçmişi uygulamada yalnızca çalışma alanının üyelerine görünür. Paylaşım bağlantısı oluşturursan bağlantıya sahip olan herkes, oturum açmadan sözleşmenin başlığını, son sürümünü ve PDF'ini görebilir; bağlantıyı istediğin zaman iptal edebilirsin.

**`trust.badges.templates.title`:**

> Hazır şablonda yapay zekâ yok

**`trust.badges.templates.body`:**

> Hazır şablon formuna girdiğin bilgiler, formu doldururken ve taslağı oluştururken yapay zekâya gönderilmez. Taslağı sonradan yapay zekâyla düzenletir, kontrol ettirir veya öneri istersen sözleşme metni o işlem için Anthropic'e iletilir.

### Privacy Policy "Kısaca" box — `legal.privacy.summary.*` ("siz"; needs a block in `documents.ts` above the first article)

**`legal.privacy.summary.title`:**

> Kısaca

**`legal.privacy.summary.i1`:**

> Hesap, sözleşme ve PDF verileriniz Avrupa Birliği'nde (İrlanda) bulunan bir veritabanında saklanır; uygulama barındırma, yapay zekâ, e-posta ve ödeme hizmetleri nedeniyle veriler Türkiye ve Avrupa Birliği dışına da aktarılır. Ayrıntı: “Verilerin saklandığı yer ve yurt dışına aktarım”.

**`legal.privacy.summary.i2`:**

> Sözleşme içeriğiniz yapay zekâ sağlayıcısına yalnızca bir yapay zekâ işlemi başlattığınızda ve o işlem için iletilir; hazır şablon formunun doldurulması yapay zekâ kullanmaz. Ayrıntı: “Yapay zekâ sağlayıcılarına aktarım”.

**`legal.privacy.summary.i3`:**

> Reklam, profilleme veya üçüncü taraf izleme çerezi kullanılmaz. Ayrıntı: “Çerezler”.

**`legal.privacy.summary.i4`:**

> Kişisel verileriniz yalnızca bu Politika'da belirtilen amaçlarla işlenir ve pazarlama amacıyla üçüncü kişilere satılmaz. Ayrıntı: “İşleme amaçları ve hukuki sebepler”.

**`legal.privacy.summary.i5`:**

> Her veri türünün ne kadar saklandığı ve hesabınız kapatıldığında neyin silinip neyin bir süre daha saklandığı tabloda gösterilir. Ayrıntı: “Saklama süreleri”.

**`legal.privacy.summary.i6`:**

> Haklarınıza ilişkin başvurularınızı hesabınıza kayıtlı e-posta adresinden iletebilirsiniz; başvurular en geç otuz gün içinde sonuçlandırılır. Ayrıntı: “İlgili kişi olarak haklarınız”.

i2's template half needs `aiProviders.p2` to say the same thing (O-2 below). Otherwise the summary states a fact its
own target section does not.

---

## Follow-on texts (same change as the purge; keep the table consistent)

**`retention.p2`:**

> Saklama süresi dolan veya saklama sebebi ortadan kalkan veriler, her ay yapılan periyodik imha işleminde silinir, yok edilir veya anonim hâle getirilir. Mevzuat uyarınca daha uzun süre saklanması zorunlu olan kayıtlar ilgili süre boyunca saklanır.

**`retention.r2Value`:**

> Hesabınız açık olduğu sürece, süre sınırı olmaksızın saklanır ve hesabın kapatılmasıyla silinir. Arayüzde sözleşme silme işlevi bulunmaz. Arşivleme, kaydı listelerden çıkarır; veriyi silmez ve sözleşmenin sürümlerini, sohbet geçmişini ve PDF dosyalarını etkilemez. PDF dosyalarına erişim için oluşturulan imzalı bağlantılar beş dakika geçerlidir.

**`retention.r4Value`:**

> Ödemenin sözleşmeyle eşleştirilmesi, ödenmiş sözleşmenin PDF hakkının sürdürülmesi, iade taleplerinin değerlendirilmesi ve cayma hakkına ilişkin onayın ispatı amacıyla saklanır. İlgili sözleşme durduğu sürece saklanır, çünkü PDF hakkı bu kayda bağlıdır. Sözleşme silinmişse kayıt, ödemeye ilişkin son işlemin (ödeme, PDF teslimi veya iade) tarihinden itibaren {üç yıl} dolduğunda aylık periyodik imhada silinir. Ödemeyle sonuçlanmayan cayma hakkı onayları otuz gün sonra silinir. Bu kayıtlar Hizmet üzerinden silinemez veya düzeltilemez.

**`retention.r5Value`:**

> Yapay zekâ işlemlerinin çalıştırılma kayıtları, sözleşme başına işlem sınırlarının uygulanması için ilgili sözleşme durduğu sürece saklanır ve sözleşme silindikten sonraki ilk aylık periyodik imhada silinir. Çalışma alanı etkinlik kayıtları oluşturulmalarından {on iki ay}, yönetici işlem kayıtları ile silme ve anonimleştirme işlemlerine ilişkin kayıtlar {üç yıl} sonra silinir. Bu kayıtlar değiştirilemez biçimde tutulur ve Hizmet üzerinden silinemez; süreleri hesabın kapatılmasından etkilenmez. Günlük sözleşme oluşturma sınırı için tutulan oluşturma zamanları iki gün sonra silinir.

**`retention.r6Label`:**

> İletişim formu ve destek e-postaları

**`retention.r6Value`:**

> Gönderdiğiniz ad, e-posta adresi ve mesaj veritabanına kaydedilmez; destek e-posta kutusuna iletilir. Mesajlar, talebiniz sonuçlandıktan {on iki ay} sonra silinir; kişisel verilere ilişkin başvurular ve hesap kapatma talepleri, verilen yanıtla birlikte {üç yıl} saklanır. Kötüye kullanımı önlemek için tutulan IP adresi özetleri, iki günü doldurduktan sonra Hizmet üzerinden yapılan ilk e-posta gönderimi denemesinde (iletişim formu veya paylaşım e-postası) silinir.

**`legal.terms.articles.termination.p3`:**

> Kullanıcı sözleşmelerini arşivleyebilir; arşivleme kaydın silinmesi anlamına gelmez. Ödeme kayıtları, cayma hakkına ilişkin onay kayıtları ile işlem ve kullanım kayıtları Hizmet üzerinden silinemez veya düzeltilemez; yapay zekâ işlem kayıtları ile etkinlik ve yönetici kayıtları ayrıca değiştirilemez biçimde tutulur. Bu kayıtlar, hesabın kapatılmasından sonra da Gizlilik Politikası'nın “Saklama süreleri” bölümünde gösterilen süreler boyunca saklanır. Hizmet içinde hesabı silme işlevi bulunmaz; hesabın kapatılması talebi başvuru yoluyla iletilir.

(Not adverse to the user: it replaces open-ended retention with a defined end. `changes.p2` prior notice is not
triggered.)

`auth.signup.retentionNote` and `dashboard.pages.settings.data.*`: **OK, no change.** "saklanmaya devam eder" stays
true for a defined period.

## Observations outside the asked scope

- **O-1 — `legal.privacy.articles.security.i1` — CHANGE (factually overstated).** "her kayıt yalnızca ilgili
  çalışma alanının yetkili üyelerine görünür" is false for `contracts`, `profiles`, `workspaces`, payment, consent and
  usage rows, which platform-admin accounts can read through RLS. Proposed:
  > Veritabanında satır düzeyinde erişim kuralları uygulanır; sözleşme metinleri, sürümleri ve sohbet geçmişi yalnızca ilgili çalışma alanının üyelerine görünür. Hizmet'in yönetimi için yetkilendirilmiş yönetici hesapları sözleşmelerin başlık ve durum bilgilerini, profil bilgilerini ve ödeme ile kullanım kayıtlarını görüntüleyebilir; bu hesaplara sözleşme metinlerine erişim yetkisi verilmez.
- **O-2 — `legal.privacy.articles.aiProviders.p2` — MINOR (incomplete).** It names chat and the consistency check
  only. Suggestions (`/suggest`, incl. "AI ile onar") and drafting also send content. Proposed:
  > Aktarım yalnızca başlattığınız yapay zekâ işleminin (sohbet veya görüşme yanıtı, taslak oluşturma, tutarlılık kontrolü, madde önerisi) yürütülmesi için ve ilgili sözleşmeyle sınırlı olarak gerçekleşir. Böyle bir işlem başlatmadığınız sürece sözleşme içeriğiniz model sağlayıcısına gönderilmez; hazır şablon formunun doldurulması ve şablondan taslak oluşturulması yapay zekâ kullanmaz.
- **O-3 — `legal.privacy.articles.processors.p2` — MINOR.** "İşletmeci'nin kendi sunucusunda" → "uygulamanın
  çalıştığı sunucuda" (the server is the hosting provider's). Proposed:
  > PDF çıktıları dış bir hizmete gönderilmeden uygulamanın çalıştığı sunucuda oluşturulur. Arayüz yazı tipleri uygulama ile birlikte sunulur; sayfa görüntülenirken üçüncü taraf sunuculara istek gönderilmez.
- **O-4 — dead keys** `aiProviders.i2`, `processors.r3*` (OpenAI) are not rendered. Delete them in a cleanup so
  they cannot be wired back by mistake. Removing a recipient that is not used is not a `changes.p2` event.
- **O-5 — `legal.effectiveDate`** must move to the day this change deploys (Privacy `changes.p1`).

## Language check

Every proposed Turkish sentence was checked for:
- no future tense (no -ecek/-acak);
- no "biz";
- no guarantee wording;
- no price;
- no Policy article number;
- no statute number except the two already printed in `purposes.i4` (both now verified);
- "sen" in-app, "siz" on the legal page.

"iletilebilir" / "edilebilir" are the abilitative present, not future.

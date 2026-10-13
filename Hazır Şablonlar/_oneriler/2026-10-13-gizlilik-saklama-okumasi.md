# 2026-10-13 — Retention and account-closure read (Txt.md Phase 1)

Hand-written INPUT to a copy edit in `messages/tr.json` (and, for one row, `src/components/legal/documents.ts`).
Not a template proposal: the file name matches no template id, so `npm run export:templates` ignores it.
Read-only review. No code, message, migration or template file was edited in this run.

Scope: the uncommitted diff (`legal.privacy.articles.retention.*`, `legal.privacy.articles.rights.p4`,
`legal.terms.articles.termination.p3`, `legal.effectiveDate`), the in-app strings already present in `tr.json`
(`auth.signup.retentionNote`, `dashboard.pages.settings.data.*`, `contact.channels.privacy.body`,
`dashboard.pages.archive.description`, `dashboard.empty.archive.body`), and the fact table in
`docs/privacy-retention-ux.md` §1.

Owner's constraints (2026-10-13), respected throughout: no invented day/year figures, only durations measured in
code; no account-deletion feature in this phase. The texts state today's reality.

Verdict key: **CHANGE** (contradicts a mandatory provision, or is factually wrong) / **MINOR** (imprecise, or
incomplete against the code) / **OK** (no change).

## Sources relied on

| Source | Status | Use here |
| --- | --- | --- |
| KVKK art. 4/2-(d): "İlgili mevzuatta öngörülen veya işlendikleri amaç için gerekli olan süre kadar muhafaza edilme." | **verified 2026-10-13**, verbatim. Consolidated 2022 copy of the mevzuat.gov.tr PDF (`1.5.6698.pdf`, acibadem.edu.tr mirror). Law 7499 (2024) amended arts. 6, 9 and the fine-appeal rule only. mevzuat.gov.tr itself did not resolve from this machine. | F1, F2 |
| KVKK art. 7/1: data processed lawfully are deleted, destroyed or anonymised by the controller "resen veya ilgili kişinin talebi üzerine" once "işlenmesini gerektiren sebeplerin ortadan kalkması". 7/2: other laws reserved. 7/3: procedure by regulation. | **verified 2026-10-13**, verbatim, same source | F1, F2, F3 |
| KVKK art. 11/1-(e): the right to ask for deletion or destruction "7 nci maddede öngörülen şartlar çerçevesinde" | **verified 2026-10-13**, verbatim | F3 |
| KVKK art. 13/1–3: written or Board-designated channel; the controller resolves the request "en kısa sürede ve en geç otuz gün içinde" free of charge (a tariff fee is possible where extra cost arises); it accepts the request or rejects it with reasons. | **verified 2026-10-13**, verbatim | F3, F4 |
| KVKK art. 10/1 (a)–(d) | already `verified 2026-09-30` (a–c); (ç), (d) read verbatim this run | general |
| Silme/Yok Etme/Anonim Hale Getirme Yönetmeliği art. 7/1: when **all** the processing conditions of KVKK arts. 5 and 6 have ceased, the data must be deleted, destroyed or anonymised, ex officio or on request | **verified 2026-10-13**, kvkk.gov.tr/Icerik/5441 (model-summarised fetch; quoted sentence returned verbatim) | F1 |
| Yönetmelik art. 11/1–3: deletion at the first periodic destruction after the duty arises (period ≤ 6 months); a controller with no duty to keep a retention-and-destruction policy deletes within three months of the duty arising | **verified 2026-10-13**, same source. **Which branch applies to this operator (VERBİS threshold) is not established.** | F1 (operational gap only, no text) |
| Yönetmelik art. 12/1 (a)–(c): (a) all conditions ceased → delete, destroy or anonymise, resolve within 30 days and inform; (b) notify third-party recipients; (c) conditions not all ceased → may be **rejected with reasons** under KVKK 13/3, with the answer within 30 days | **verified 2026-10-13**, same source | F1, F3 |
| Veri Sorumlusuna Başvuru Usul ve Esasları Hakkında Tebliğ art. 5/1: an application may be sent from "ilgili kişi tarafından veri sorumlusuna daha önce bildirilen ve veri sorumlusunun sisteminde kayıtlı bulunan elektronik posta adresi" (among written form, KEP, e-signature and mobile signature) | **verified 2026-10-13**, quoted verbatim in KVKK Board decision 2019/296 (kvkk.gov.tr/Icerik/6557) | F7, F8 |
| KVKK 5/2-c, 5/2-ç, 5/2-f | `repo-asserted`; no new text is built on them here | — |
| KVKK 5/2-e | `verified 2026-09-30` | F1 (consent record's purpose) |
| GDPR storage-limitation principle / information on the retention period | **not re-verified this run**; supporting argument only, nothing printed | F1 |

**No proposed sentence below prints an article number.** Every cross-reference to the Policy names a section
title, never an article number. Section titles checked against `tr.json`: “Saklama süreleri”, “İletişim ve
başvuru”, “Yapay zekâ sağlayıcılarına aktarım”, “Hizmet sağlayıcılar”.

## Fact check against code (all §1 rows)

Read this run: `supabase/migrations/*`, `src/actions/{contact,sharing,contracts}.ts`,
`src/app/api/contracts/[id]/pdf/route.ts`, `src/app/[locale]/s/[token]/page.tsx`. Confirmed with a read-only query
on the live project: `contracts_delete_admin` DELETE policy present; append-only UPDATE/DELETE triggers on
`workspace_activity`, `admin_audit_log` and `contract_operation_runs` only; `workspaces.owner_id` and
`workspace_activity.actor_id → profiles` are `restrict`; no storage DELETE policy.

| Claim in the text | Code | Result |
| --- | --- | --- |
| Signed PDF link "beş dakika" | `SIGNED_URL_TTL_SECONDS = 300` in both call sites | correct |
| "Arayüzde sözleşme silme işlevi bulunmaz" | no `.delete()` anywhere in `src/`; a workspace admin **can** still DELETE a contract directly through the API (`contracts_delete_admin`) | correct **because** it says "Arayüzde". Keep that word. |
| Share link "Süresizdir"; stops when revoked, archived, or "hazır durumdan çıkarıldığında" | `expires_at` never written; `get_shared_contract` requires `revoked_at is null`, `status in ('ready','shared')`, `archived_at is null` | **imprecise** (F5): the link also works in “Paylaşıldı”, and it opens again once the contract is unarchived |
| Revoked share row kept | `update … revoked_at`; DELETE revoked from `authenticated` | correct |
| Contact form message not written to DB | `contact.ts` sends through Resend only | correct |
| IP hashes deleted "iki günü doldurduktan sonra yapılan ilk gönderimde" | `claim_email_send` deletes **all** `private.email_sends` rows older than 2 days on **every** call, contact or share, including a call refused by quota | correct in substance; trigger and scope imprecise (F6). The table also holds the SHA-256 of every share-by-email **recipient address** and the sender's user id, which no retention row mentions. |
| Payment rows "düzeltilemez" through the Service | users can't write them; status changes only through webhook-driven RPCs (refund) | correct |
| Activity, admin and AI-run logs "değiştirilemez ve silinemez" | append-only triggers (statement level, also against `service_role`) | technically correct; the legal problem is F1 |
| Account deletion not possible in the Service | no UI path; schema blocks deleting `auth.users`/`profiles` (`restrict` FKs) | correct. See F3 for what a request can actually achieve today. |

---

## F1 — `legal.privacy.articles.retention.r4Value` and `r5Value` — **CHANGE**

**Problem.** Both rows say the records are not deleted, full stop: r4 "hesabın kapatılması talebiyle de
silinmez", r5 "değiştirilemez ve silinemez biçimde tutulur; hesabın kapatılması talebiyle de silinmez". Read
with `retention.p2` ("Saklama sebebi ortadan kalktığında veriler silinir…"), the article now contradicts itself.
On their own, the two rows announce indefinite retention, which KVKK forbids.

**Rationale.** KVKK 4/2-(d) (verified) caps retention at the period the law prescribes or the purpose requires.
KVKK 7/1 (verified) makes deletion, destruction or anonymisation **mandatory**, ex officio or on request, once
the reasons for processing cease. Yönetmelik 12/1-(c) (verified) is the lawful version of what these rows want
to say: while the processing conditions persist, a deletion request **may be rejected with reasons**. That
covers payment matching, refund handling and protection of a right (KVKK 5/2-e, verified, for the consent record).
"Never deleted" is a different statement. It describes no retention criterion, and it tells the data subject
that a statutory right does not exist. That is the "worse than silence" case: a sentence that looks
authoritative and misstates a mandatory rule. The fix ties retention to the reason. It still invents no
duration, because the owner has set none.

The technical fact stays visible. These rows cannot be deleted *through the Service*, and the three logs are
kept append-only.

**Proposed r4Value:**

> Ödemenin sözleşmeyle eşleştirilmesi, iade taleplerinin değerlendirilmesi, hesap verilebilirliğin sağlanması ve bu kayıtlara dayanan hakların korunması amacıyla saklanır. Hizmet üzerinden silinemez veya düzeltilemez. Hesabın kapatılması bu amaçları sona erdirmez; kayıtlar, saklama sebebi devam ettiği sürece saklanır.

**Proposed r5Value:**

> Yapay zekâ işlemlerinin çalıştırılma kayıtları, çalışma alanı etkinlik kayıtları ve yönetici işlem kayıtları; sözleşme başına işlem sınırlarının uygulanması, Hizmet'in güvenliği ve hesap verilebilirliğin sağlanması amacıyla değiştirilemez biçimde tutulur ve Hizmet üzerinden silinemez. Hesabın kapatılması bu amaçları sona erdirmez; kayıtlar, saklama sebebi devam ettiği sürece saklanır.

(Purposes taken from `purposes.i3` and `purposes.i4`; no new purpose is introduced.)

**Operational gap, not fixable in text (flagged in log and state).** `retention.p2` states the KVKK 7/1 rule
correctly, but the product has no mechanism to honour it for these rows. The append-only triggers block DELETE
and UPDATE, so neither deletion nor anonymisation is possible without disabling a trigger. No end-of-reason
date has been defined either. Yönetmelik art. 11 (verified) sets a deadline once the duty arises: the first
periodic destruction, at most six months, or three months for a controller with no policy obligation. Which
branch applies here is not established. The owner, with a lawyer, has to define the retention end for
payment/consent records and the logs, and an anonymisation path has to exist for append-only rows. This is
already partly tracked as "No user-deletion (GDPR) path" in `docs/open-items.md`. Avukat teyidi gerekir.

## F2 — `legal.terms.articles.termination.p3` — **CHANGE**

**Problem.** The 2026-09-30 conflict ("değiştirilemez" applied to payment records) is fixed. The sentence still
gives "hesap verilebilirlik" as the **only** purpose for payment and consent records, while Privacy r4 lists
four. It also carries the same "kept, full stop" reading as F1, with no link to a retention reason.

**Rationale.** Same as F1 (KVKK 4/2-(d), 7/1, verified). Terms should not restate purposes the Policy defines
differently. The fix moves the purpose to the Privacy link and adds the retention criterion. This is not a
change against the user under Terms `changes.p2`: it describes existing behaviour more accurately, so no prior
notice is triggered.

**Proposed p3:**

> Kullanıcı sözleşmelerini arşivleyebilir; arşivleme kaydın silinmesi anlamına gelmez. Ödeme kayıtları, cayma hakkına ilişkin onay kayıtları ile işlem ve kullanım kayıtları Hizmet üzerinden silinemez veya düzeltilemez; işlem ve kullanım kayıtları ayrıca değiştirilemez biçimde tutulur. Bu kayıtlar, hesabın kapatılmasından sonra da saklama sebebi devam ettiği sürece saklanır. Hizmet içinde hesabı silme işlevi bulunmaz; hesabın kapatılması talebi başvuru yoluyla iletilir. Verilerin saklanmasına ve silinmesine ilişkin ayrıntılar Gizlilik Politikası'nın “Saklama süreleri” bölümünde açıklanmıştır.

## F3 — `legal.privacy.articles.retention.p3` — **CHANGE**

**Problem.** There are three:
1. "ödeme … kayıtları ile işlem ve kullanım kayıtları **bu talepten etkilenmez**" is the absolute of F1 again.
2. "Talep üzerine **silinebilecek** veriler" uses the `-ebilecek` (future) participle, which the project's
   no-future-tense rule for legal pages excludes. It also frames the outcome as a possibility, while KVKK 7/1
   and Yönetmelik 12/1-(a) make it a **duty** once the reasons cease. Account closure ends the
   contract-performance basis for account data and contract content.
3. PDFs and share rows are not named. They sit in Storage and `contract_shares`, and a manual closure would
   miss them unless told: Storage has no cascade.

**Rationale.** KVKK 7/1, 11/1-(e), 13/2–3; Yönetmelik 12/1 (all verified). Option A states what the law
requires. Option B keeps the owner's "değerlendirilir" and adds the statutory frame.

**Precondition for Option A, not a wording issue.** The schema blocks deleting `auth.users`/`profiles`
(`workspaces.owner_id` and `workspace_activity.actor_id` are `restrict`). Today a closure can only be done by
hand: anonymise `profiles` and the auth e-mail, delete the contracts (versions, messages, findings and shares
cascade), and delete the Storage objects with service-role access. If that manual runbook does not exist yet,
ship Option B until it does. "Silinir veya anonim hâle getirilir" is a promise only a runbook makes true.

**Proposed p3 — Option A (recommended once the manual runbook exists):**

> Hesabınızın kapatılmasını ve verilerinizin silinmesini “İletişim ve başvuru” bölümündeki adresten talep edebilirsiniz. Talep üzerine hesap ve profil bilgileriniz ile sözleşmeleriniz, sürümleri, sohbet geçmişi, PDF dosyaları ve paylaşım bağlantıları silinir veya anonim hâle getirilir. Ödeme ve cayma hakkı onayı kayıtları ile işlem ve kullanım kayıtları bu talep üzerine silinmez; yukarıda belirtilen amaçlarla, saklama sebebi devam ettiği sürece saklanır.

**Proposed p3 — Option B (until then):**

> Hesabınızın kapatılmasını ve verilerinizin silinmesini “İletişim ve başvuru” bölümündeki adresten talep edebilirsiniz. Talep; hesap ve profil bilgileriniz ile sözleşmeleriniz, sürümleri, sohbet geçmişi, PDF dosyaları ve paylaşım bağlantıları bakımından değerlendirilir ve mevzuatta öngörülen süre içinde sonuçlandırılır. Ödeme ve cayma hakkı onayı kayıtları ile işlem ve kullanım kayıtları bu talep üzerine silinmez; yukarıda belirtilen amaçlarla, saklama sebebi devam ettiği sürece saklanır.

## F4 — `legal.privacy.articles.rights.p4` — **CHANGE (small)**

**Problem.** "Hangi kayıtların bu talepten **etkilenmediği**" carries the same absolute as F1 into the rights
article. "Değerlendirilir" also reads as a discretionary courtesy, while the request is an ordinary KVKK 11
application with a statutory deadline (KVKK 13/2–3, verified).

**Proposed p4:**

> Hesabın tümüyle silinmesi Hizmet içinden yürütülebilen bir işlem değildir; bu yöndeki talepler de diğer başvurular gibi bu bölümdeki usulle sonuçlandırılır. Hangi kayıtların bu talepten sonra da saklandığı ve hangi sebeple saklandığı “Saklama süreleri” bölümünde gösterilmiştir.

**Optional, same article — `rights.p3`** (not in the diff, but it is the sentence p4 now leans on; every element
is in verified KVKK 13/2–3, no number printed):

> Başvurularınızı bu Politika'nın sonunda yer alan iletişim kanalları üzerinden iletebilirsiniz. Talepler, niteliğine göre en kısa sürede ve en geç otuz gün içinde sonuçlandırılır; kabul edilmeyen talepler gerekçesiyle yanıtlanır.

## F5 — `legal.privacy.articles.retention.r3Value` — **MINOR**

**Problem.** "hazır durumdan çıkarıldığında çalışmaz" is false for the “Paylaşıldı” status, where the link works.
"Arşivlendiğinde çalışmaz" omits that unarchiving revives a link that was never revoked. Share-by-email
recipient hashes are not covered by any row (see F6).

**Proposed r3Value:**

> Süresizdir. Bağlantı iptal edildiğinde çalışmaz; sözleşme arşivde olduğu ya da “Hazır” veya “Paylaşıldı” durumunda bulunmadığı sürece de açılmaz. İptal edilen bağlantının kaydı saklanır. Bağlantıyı e-postayla gönderdiğinizde alıcının adresi veritabanına kaydedilmez; gönderim sınırlarının uygulanması için tutulan adres özeti, iki günü doldurduktan sonra Hizmet üzerinden yapılan ilk e-posta gönderimi denemesinde silinir.

## F6 — `legal.privacy.articles.retention.r6Value` — **MINOR**

**Problem.** The cleanup runs on any `claim_email_send` call, not only on contact-form submissions, and it also
runs on a refused attempt. "Yapılan ilk gönderimde" is true but under-specified. A reader assumes "the next
contact-form message", which can be much later than the next share e-mail.

**Proposed r6Value:**

> Gönderdiğiniz ad, e-posta adresi ve mesaj veritabanına kaydedilmez; destek e-posta kutusuna iletilir ve orada saklanır. Kötüye kullanımı önlemek için tutulan IP adresi özetleri, iki günü doldurduktan sonra Hizmet üzerinden yapılan ilk e-posta gönderimi denemesinde (iletişim formu veya paylaşım e-postası) silinir.

**NOTE, no text change (owner's no-invented-duration decision):** "destek e-posta kutusuna iletilir ve orada
saklanır" has no end. That is true today, but under KVKK 4/2-(d) the mailbox also needs a purpose-bound end. When
the owner sets a mailbox practice, add a criterion ("talebin sonuçlandırılması için gerekli olduğu sürece") only
if it is actually followed.

## F7 — `auth.signup.retentionNote` and `dashboard.pages.settings.data.*` — **CHANGE (layer consistency)**

**Problem.** The in-app layers repeat F1's absolute: "ödeme ve işlem kayıtları **silinmez**", and in Settings
(b) "kayıtları … **silinmez**". The Policy, once fixed, says "kept while the reason continues". The layers would
then contradict the document they link to. In Settings, "neyin silinemediği" in the description has the same
problem.

**Rationale.** F1. The short layer cannot carry the whole criterion. It can stay true by stating what the user
experiences: the records outlive account closure, and they cannot be removed from inside the app.

**Proposed `auth.signup.retentionNote`:**

> Hesap bilgilerin ve sözleşmelerin, hesabın açık olduğu sürece saklanır; ödeme ve işlem kayıtları, hesabını kapatsan da saklanmaya devam eder. <link>Saklama süreleri</link>

**Proposed `dashboard.pages.settings.data.description`:**

> Verilerinin ne kadar saklandığı ve hesabını kapatma talebi.

**Proposed `dashboard.pages.settings.data.records`** (item b):

> Ödeme ve cayma hakkı onayı kayıtları ile işlem kayıtları uygulama içinden silinemez; hesabın kapatılsa da saklanmaya devam eder.

**Proposed `dashboard.pages.settings.data.account`** (item c). Tebliğ 5/1 (verified) recognises the address
already registered with the controller as a valid channel. Saying so makes the `mailto:` request an
identity-checked application, not an anonymous e-mail:

> Hesabını uygulama içinden silemezsin. Hesabının kapatılmasını ve verilerinin silinmesini, hesabına kayıtlı e-posta adresinden yazarak talep edebilirsin.

## F8 — `contact.channels.privacy.body` — **MINOR**

**Problem.** "Kimliğini doğrulayan bilgilerle göndermen" is vague. The cheapest identity proof under Tebliğ 5/1
(verified) is sending from the address registered with the account.

**Proposed body:**

> Hesabının kapatılması dâhil, KVKK kapsamındaki taleplerini de aynı adrese iletebilirsin. Talebini hesabına kayıtlı e-posta adresinden göndermen, kimliğinin doğrulanmasını kolaylaştırır ve talebin daha hızlı sonuçlandırılmasını sağlar.

## F9 — `legal.privacy.articles.retention.r1Value` and `r7Value` — **MINOR (coverage)**

**Problem.** Some `dataCategories` have no retention row. i3's server access logs, generated at Vercel and
Supabase, are not mentioned. i6's interface-language preference (`profiles.locale`) has no row. In r1, "onay
kayıtları" can be confused with r4's withdrawal-consent record.

**Proposed r1Value:**

> Ad, e-posta adresi, parolanın özeti, arayüz dili tercihi ve Kullanım Koşulları ile Gizlilik Politikası'nı kabul ettiğiniz zamana ilişkin kayıtlar hesabınız açık olduğu sürece saklanır. Hizmet içinde hesabı silme işlevi bulunmaz; hesabın kapatılması ve verilerin silinmesi talebi başvuru yoluyla iletilir.

**Proposed r7Value:**

> Sunucu erişim kayıtlarının ve yapay zekâ sağlayıcıları ile diğer hizmet sağlayıcılara iletilen verilerin bu sağlayıcıların sistemlerinde ne kadar süre tutulduğu, ilgili sağlayıcının şartlarına tabidir; ayrıntı “Yapay zekâ sağlayıcılarına aktarım” ve “Hizmet sağlayıcılar” bölümlerindedir.

## Observations outside the diff (separate change, not blocking this one)

- **O1 — `legal.privacy.articles.dataCategories.i8`, "IP adresinizin geri döndürülemez özeti": factually
  overstated.** `contact.ts` hashes `sozlesmeai-contact:<ip>` with unsalted SHA-256. The prefix is fixed and
  the IPv4 space can be enumerated, so the hash can be reversed. It is a pseudonymised value and still personal
  data. Proposed: "…kötüye kullanımı önlemek için IP adresiniz ham hâliyle değil, özetlenmiş biçimde kısa süreyle
  tutulur." (A keyed HMAC with a server secret would make "geri döndürülemez" defensible; that is an engineering
  choice.)
- **O2 — `llm_usage` (token counts per workspace and contract) is not disclosed.** It is linked to a workspace
  and therefore to a user. It appears in no `dataCategories` item, no `purposes` item (cost measurement) and no
  retention row, and it is not append-only. It needs a `/lawyer` copy edit that covers all three keys together.
- **O3 — `auth.signup.privacyConsentLabel` ("Gizlilik Politikası'nı okudum, kabul ediyorum").** The UX doc's own
  reasoning (§3.3: an information notice must not look like consent) applies to this existing checkbox. A privacy
  notice is information, not something to "accept". No source verified this run; flagged for a lawyer, no
  wording proposed.
- **O4 — `legal.effectiveDate` "13 Ekim 2026".** It must equal the day the new text actually goes live (Privacy
  `changes.p1` promises that). If the deploy slips, move the date with it. The Privacy change touches neither
  purposes nor recipients, so `changes.p2`'s prior notice is not triggered. The Terms change is not adverse to the
  user (F2).

## No change needed

- `legal.effectiveDate`: OK, subject to O4.
- `legal.privacy.articles.retention.p1`: OK.
- `legal.privacy.articles.retention.p2`: OK as text. It states the KVKK 7/1 rule correctly. The product does not
  yet honour it for append-only rows (F1 operational gap).
- `legal.privacy.articles.retention.r1Label` … `r7Label`: OK.
- `legal.privacy.articles.retention.r2Value`: OK. "Arayüzde" is load-bearing, because the API still allows an
  admin DELETE; 300 s matches the code.
- `dashboard.pages.settings.data.title`, `.contracts` (item a), `.requestLink`, `.requestSubject`, `.policyLink`:
  OK.
- `dashboard.pages.archive.description`: OK.
- `dashboard.empty.archive.body`: OK (`restoreContractAction` exists; "silinmez" here means archiving does not
  delete, which is true).

Language rules checked on every proposed sentence: no future tense (the `-ebilecek` in the current p3 is
removed), no "biz", no guarantee wording, no price, no article number of the Policy, no statute number printed.

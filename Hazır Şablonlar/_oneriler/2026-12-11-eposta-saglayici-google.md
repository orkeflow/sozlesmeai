# E-mail provider Resend → Google (Gmail API + Gmail SMTP): Privacy copy proposal (2026-12-11)

**Status 2026-12-30:** applied to `messages/tr.json` with Option B, owner's periods: three years for payment and subscription notices, twelve months for the other copies. Not applied: the optional `processors.p3` sentence (the exact cutover day is not recorded).

Mode: `/lawyer`, narrow question from the main session on `feat/email-google`. This is a proposal, not an edit.
Nothing outside `docs/legal/*` and this file was edited: no `messages/tr.json`, template, prompt, migration or doc.

**Facts relied on (owner's decision 2026-12-11, as given; checked against the code where possible):**
- App mail (`pdf-ready`, share-by-email, contact form, `subscription-started` / `-cancelled` / `-ended-now`) goes out through the Gmail API. A service account impersonates `destek@sozlesmeai.com` with scope `gmail.send` only (`src/lib/email/gmail.ts`).
- Account mail (signup confirmation, password reset, e-mail change) goes out through Supabase Auth → `smtp.gmail.com` as `destek@`.
- **Every sent message is also kept in `destek@`'s Sent folder.** That is new; Resend's copies followed Resend's terms. Contact-form messages and support threads were already in this Google mailbox, but Google was never listed as a processor.
- What the Sent copies contain:
  - every recipient address;
  - in share e-mails, the sender's name and address, the contract title, the note and a **working share link**;
  - in account e-mails, the confirmation/reset links (they expire).
- Resend receives nothing after the cutover.
- New DB record: `private.email_deliveries` (`20261211120000`, not applied). It keeps idempotency keys that carry the Lemon Squeezy order/subscription ref (`pdf-ready:ls:<order>`, `subscription-started:ls:sub:<id>`, …). Rows are deleted after 30 days, but only when `claim_email_delivery` is called again.

**Statutes.** `npm run check:statutes -- --only kvkk --skip-gazette` today: arts. 4, 5, 7, 10, 11, 13 are unchanged against their snapshots, so the `verified` rows for KVKK 4/2-(d), 5/2-(e), 5/2-(f), 7/1, 10/1 hold. Nothing new is cited in the proposed text.
- The only number printed in a proposed text is the existing "KVKK m. 5/2-e" in `purposes.i3`.
- **KVKK 9 (the cross-border transfer rule) has no row in `statutes.md`.** It is not cited here and not assessed (see §3).

## 1. Proposed changes

Priorities: `canlı kusur` = live defect once the code ships. `yüksek` / `orta` / `düşük` as in the rest of the notebook.

| Key | Current | Proposed | Reason / priority |
| --- | --- | --- | --- |
| `legal.privacy.articles.processors.r6Label` | Resend | Google (Google Workspace) | After cutover, "Resend" names a processor that gets nothing and omits the one that gets everything. KVKK 10/1-(c) requires the recipients the data may be transferred to. **canlı kusur from the cutover deploy.** No legal entity name is given: which Google entity contracts for this tenant was not established. |
| `legal.privacy.articles.processors.r6Value` | İşlem e-postalarının gönderimi: hesap doğrulama ve parola sıfırlama e-postaları, … iletişim formu mesajları. Bu kapsamda alıcının e-posta adresi ve e-postanın içeriği işlenir. | **Block A** below | The scope changes from send-only to send **and** mailbox hosting. Three additions: e-mail change mail, which was missing; what "içerik" covers in a share e-mail; and the stored copies. **canlı kusur** (together with r6Label). |
| `legal.privacy.articles.retention.r6Label` | İletişim formu ve destek e-postaları | İletişim formu, destek e-postaları ve gönderilen e-postaların kopyaları | The row must now also cover the Sent copies (Block B). **yüksek** |
| `legal.privacy.articles.retention.r6Value` | Gönderdiğiniz ad, … üç yıl saklanır. Kötüye kullanımı önlemek için … silinir. | **Block B** below. **Needs the owner to choose periods first.** | The Sent copies are under the operator's control, so `r7Value` ("sağlayıcının şartlarına tabidir") is the **wrong** home for them. Without a period the table understates retention (KVKK 4/2-(d), 7/1). The periods cannot be invented here (CLAUDE.md "Public pages"). **yüksek** |
| `legal.privacy.articles.retention.r3Value` | … Bağlantıyı e-postayla gönderdiğinizde alıcının adresi veritabanına kaydedilmez; gönderim sınırlarının … silinir. | … Bağlantıyı e-postayla gönderdiğinizde alıcının adresi veritabanına kaydedilmez; **gönderilen e-postanın bir kopyası destek e-posta kutusunda saklanır.** Gönderim sınırlarının uygulanması için tutulan adres özeti, iki günü doldurduktan sonra Hizmet üzerinden yapılan ilk e-posta gönderimi denemesinde silinir. | The current sentence is literally true but now misleads: the recipient address is no longer stored "nowhere". **yüksek** |
| `legal.privacy.articles.sharing.p4` | … ve eklediğiniz not, e-postanın iletilmesi amacıyla işlenir. Alıcının adresini … | … ve eklediğiniz not, e-postanın iletilmesi amacıyla işlenir; **gönderilen e-postanın bir kopyası destek e-posta kutusunda saklanır.** Alıcının adresini yalnızca iletişime geçme hakkınız olan kişiler için kullanmalısınız. | Processing is no longer limited to transmission. **orta** |
| `legal.privacy.articles.retention.p3` | … çalışma alanlarınızın adı silinir. Ödeme, … bu talep üzerine silinmez. Bu kayıtlarda adınız ve e-posta adresiniz yer almaz; … | **Block C** below (two insertions; the rest verbatim) | p3 lists what closure deletes and what it keeps. Sent copies are in neither list. A reader takes silence to mean "deleted". With Option B the payment and subscription notice copies are kept **and do contain the e-mail address**, so "Bu kayıtlarda adınız ve e-posta adresiniz yer almaz" must not be read to cover them. Needs a runbook step (§2). **yüksek** |
| `legal.privacy.articles.purposes.i3` (2nd sentence) | Satın alma öncesi bilgilendirmeye, cayma hakkına ve aboneliğin hemen başlamasına ilişkin onay kayıtlarının saklanması — bir hakkın tesisi, … (KVKK m. 5/2-e; GDPR m. 6/1-f). | Satın alma öncesi bilgilendirmeye, cayma hakkına ve aboneliğin hemen başlamasına ilişkin onay kayıtlarının **ve gönderilen ödeme ve abonelik bildirimlerinin kopyalarının** saklanması — bir hakkın tesisi, kullanılması veya korunması (KVKK m. 5/2-e; GDPR m. 6/1-f). | Only if Option B is chosen. Keeping `subscription-started` (the durable-medium copy) and the termination notices is proof that they were sent. That fits 5/2-(e), verified. The other copies (account and share mail) are covered by `purposes.i4` (arızaların giderilmesi, kötüye kullanımın önlenmesi; 5/2-(f)), so i4 needs no edit. **orta** |
| `legal.privacy.articles.retention.r4Value` (append) | … Bu kayıtlar Hizmet üzerinden silinemez veya düzeltilemez. | … Bu kayıtlar Hizmet üzerinden silinemez veya düzeltilemez. **Ödeme ve abonelik bildirimlerinin iki kez gönderilmemesi için ilgili ödeme veya abonelik numarasını içeren bir gönderim kaydı tutulur; bu kayıt otuz günü doldurduktan sonra Hizmet üzerinden yapılan ilk ödeme veya abonelik bildirimi gönderimi denemesinde silinir.** | Discloses `private.email_deliveries`, a new store of order-linked refs. It follows the precedent of the IP and address hashes in r3/r6. The 30 days comes from the migration header, so text and migration move together. Ships only when the migration is applied. **düşük** |
| `legal.privacy.articles.transfers.p2` | Yapay zekâ model sağlayıcılarına, e-posta gönderim sağlayıcısına ve … | Yapay zekâ model sağlayıcılarına, **e-posta gönderimi ve destek e-posta kutusu için kullanılan e-posta hizmeti sağlayıcısına** ve satın alımlarda Merchant of Record ve ödeme işleyen taraf olan Lemon Squeezy'ye yapılan aktarımlar ile uygulama barındırma hizmetleri, verilerin Türkiye dışına aktarılması sonucunu doğurur. | Still correct as written, but "gönderim" understates the mailbox hosting. Optional tightening. **düşük** |
| `legal.privacy.summary.i1` | … uygulama barındırma, yapay zekâ, e-posta ve ödeme hizmetleri nedeniyle veriler Türkiye ve Avrupa Birliği dışına da aktarılır. … | **No change** | Generic ("e-posta … hizmetleri") and still true. The DB location claim is unaffected. |
| `legal.privacy.articles.processors.p1` | Lemon Squeezy dışındaki sağlayıcılar verileri yalnızca İşletmeci'nin talimatları doğrultusunda … işler. | **No change**, on a condition | Correct for Google **only if** the Workspace data processing terms (Cloud Data Processing Addendum) are in force for this tenant. The owner confirms that in Admin console → Account → Legal and compliance. I did not verify it. |
| `legal.privacy.articles.retention.r7Value` | … diğer hizmet sağlayıcılara iletilen verilerin … ilgili sağlayıcının şartlarına tabidir … | **No change** | Still true as the residual rule: once the operator deletes a message, Google's own deletion and backup timing follows Google's terms. It must not be used for the Sent copies themselves; that is Block B. |
| `legal.privacy.articles.processors.p3` (optional sentence) | Sağlayıcı listesi değiştiğinde bu bölüm güncellenir. | Sağlayıcı listesi değiştiğinde bu bölüm güncellenir. **[Geçiş tarihi]'ne kadar e-postalar Resend üzerinden gönderilmiştir; bu tarihe kadar Resend'e iletilen verilerin ne kadar süre tutulduğu Resend'in şartlarına tabidir.** | Optional. Once Resend leaves r6, nothing tells a reader that their earlier data went there (KVKK 11/1 right to know recipients; a request would be answered anyway). `[Geçiş tarihi]` = the real cutover deploy day, never a guessed date. **düşük** |

### Block A — `processors.r6Value`

```
İşletmeci'nin destek e-posta kutusunun barındırılması ve Hizmet'in e-postalarının bu kutunun adresinden gönderilmesi: hesap doğrulama, parola sıfırlama ve e-posta adresi değişikliği e-postaları, satın alma sonrasında gönderilen PDF bildirimi, aboneliğin başladığına ve sona erdirildiğine ilişkin bildirimler, e-postayla gönderilen paylaşım bağlantıları ve iletişim formu mesajları. Bu kapsamda alıcının e-posta adresi ve e-postanın içeriği işlenir; paylaşım e-postasında bu içerik, gönderenin adını ve e-posta adresini, sözleşmenin başlığını, paylaşım bağlantısını ve eklenen notu da kapsar. Gönderilen e-postaların kopyaları, iletişim formu mesajları ve destek yazışmaları bu kutuda saklanır; saklama süreleri “Saklama süreleri” bölümünde gösterilir.
```

### Block B — `retention.r6Value` (bracketed periods = owner decision, not drafted law)

Two options. **Recommended: Option B.**

**Option A — one period for all copies.** Simple, but it keeps the durable-medium proof only [12] months. Settings `data.records` would then need an edit, because share and account copies would outlive a closure.

**Option B — split.** Payment and subscription notices are kept for proof, aligned with the three-year windows of r4/r9/r10. Everything else is kept for a short period and deleted at closure (Block C). With B, the other three retention surfaces need **no** edit: `auth.signup.retentionNote`, Settings `data.records` and Terms `termination.p3` already say that payment and subscription records outlive a closure.

```
Gönderdiğiniz ad, e-posta adresi ve mesaj veritabanına kaydedilmez; destek e-posta kutusuna iletilir. Mesajlar, talebiniz sonuçlandıktan on iki ay sonra silinir; kişisel verilere ilişkin başvurular ve hesap kapatma talepleri, verilen yanıtla birlikte üç yıl saklanır. Hizmet'in gönderdiği e-postaların kopyaları da destek e-posta kutusunda saklanır: ödeme ve abonelik bildirimlerinin kopyaları gönderimlerinden itibaren [üç yıl], diğer e-postaların (hesap doğrulama, parola sıfırlama, e-posta adresi değişikliği ve paylaşım e-postaları) kopyaları gönderimlerinden itibaren [on iki ay] dolduğunda silinir. Kötüye kullanımı önlemek için tutulan IP adresi özetleri, iki günü doldurduktan sonra Hizmet üzerinden yapılan ilk e-posta gönderimi denemesinde (iletişim formu veya paylaşım e-postası) silinir.
```

Owner decision needed before shipping:
- **[üç yıl]**: ties to the r4/r10 proof windows;
- **[on iki ay]**: ties to the existing 12-month support-mail rule. A shorter period suits account mail, which carries links.

Whatever is chosen also goes into:
- `docs/privacy-retention-ux.md` §1 (new row "Gönderilen e-postaların kopyaları | destek@ Gönderilmiş klasörü");
- `docs/account-closure.md` "Support mailbox (manual, same day each month)" row.

Fix both docs as well: they list Google under "Sağlayıcılardaki kopyalar … sağlayıcının şartlarına tabi". That is wrong for the mailbox, which the operator controls.

### Block C — `retention.p3` (Option B; only the two bold insertions are new, everything else is verbatim)

```
Hesabınızın kapatılmasını ve verilerinizin silinmesini, hesabınıza kayıtlı e-posta adresinden “İletişim ve başvuru” bölümündeki adrese yazarak talep edebilirsiniz. Talep en geç otuz gün içinde sonuçlandırılır. Bu kapsamda hesabınız kapatılır ve tüm oturumlarınız sonlandırılır; sözleşmeleriniz, sürümleri, sohbet geçmişi, tutarlılık kontrolü bulguları, PDF dosyaları ve paylaşım bağlantıları silinir; hesap kaydınızdaki ad, e-posta adresi, parola özeti ve dil tercihi ile çalışma alanlarınızın adı silinir; **size gönderilen hesap doğrulama, parola sıfırlama ve e-posta adresi değişikliği e-postalarının ve sizin gönderdiğiniz paylaşım e-postalarının destek e-posta kutusundaki kopyaları da silinir.** Ödeme, sözleşme hakkı, abonelik ve cayma hakkı onayı kayıtları, işlem ve kullanım kayıtları ile Kullanım Koşulları'nı kabul ettiğiniz ve Gizlilik Politikası'nı okuyup anladığınızı beyan ettiğiniz zamana ilişkin kayıt bu talep üzerine silinmez. Bu kayıtlarda adınız ve e-posta adresiniz yer almaz; kayıtlar bir kullanıcı numarası ve varsa ödeme işlem numarasıyla tutulur ve yukarıdaki tabloda her biri için gösterilen süre dolunca silinir. **Size gönderilen ödeme ve abonelik bildirimlerinin destek e-posta kutusundaki kopyaları e-posta adresinizi içerir; bu kopyalar da bu talep üzerine silinmez ve tabloda gösterilen süre dolunca silinir.** Lemon Squeezy'nin ayrı bir veri sorumlusu olarak kendi adına tuttuğu ödeme bilgileri bu talebin kapsamı dışındadır; bu bilgiler için Lemon Squeezy'ye başvurabilirsiniz. Hesabınızın kapatılmasından önce kalan sözleşme hakkı sayınız size bildirilir; hesabın kapatılmasıyla kullanılmamış sözleşme hakları sona erer. Etkin bir aboneliğiniz varsa hesap kapatılmadan önce sona erdirilir; bu konudaki hüküm Kullanım Koşulları'nın “Ücretler” ve “Askıya alma ve fesih” bölümlerindedir.
```

(Remove the `**` markers when applying.)

## 2. Operational prerequisites (the text is only true if these exist)

1. **Monthly mailbox deletion** of Sent copies at the chosen periods, run the same day as the existing support-mail deletion. Alternatively, a Workspace retention rule; whether Workspace can target Sent mail by age for this edition was **not verified**.
2. **Closure runbook step** (`docs/account-closure.md`): search `destek@` for the user's address and delete the account-mail and share-mail copies. A share e-mail is matched by its body line "Bu e-postayı {sender} ({email}) …" or by `Reply-To`. Keep the `pdf-ready` and `subscription-*` copies.
3. **Contact-form messages** now sit in both Inbox and Sent (sent from `destek@` to `destek@`). The existing 12-month deletion must cover both copies.
4. **Workspace data processing terms** accepted (the condition on `processors.p1`).

## 3. Not proposed: notes for the owner

- **`security.i1` (factual claim, product decision, not edited).** "yönetici hesaplarına sözleşme metinlerine erişim yetkisi verilmez" is about app accounts and stays literally true. But the `destek@` mailbox now holds a **working share link** for every share e-mailed through the Service, and that link opens the latest text and PDF. Whoever can read the mailbox can read every contract shared by e-mail. Account-mail copies carry confirmation/reset links until they expire. Not a Privacy-text defect, but it narrows what the claim means in practice. If the claim should keep its full meaning, the operational answer is a short Sent-copy period for share and account mail. **orta**
- **KVKK 9 transfer mechanism.** `transfers.p3` already prints "6698 sayılı Kanun'un 9. maddesi" with no `statutes.md` row. Art. 9 was amended in 2024; that is my knowledge, not verified in this run. Which mechanism covers Google (and covered Resend before) is not established. This is pre-existing and not caused by this change, but the swap is a good moment to close it. **Avukat teyidi gerekir.**
- **Engineering, optional:** `private.email_deliveries` is not in `private.purge_expired_records`. If webhooks stop, rows outlive 30 days. The proposed r4 sentence is worded like the r3/r6 precedent ("ilk … denemesinde"), so it stays true either way.

## 4. Recommendation: effective date, notice, consent versions

- **`legal.effectiveDate`: move it** to the deploy day of the new Privacy text. `privacy.changes.p1` promises it. The key is shared with Terms, which is harmless and has precedent (2026-10-17).
- **Ship the text in the same deploy as the cutover, never later.** From the first Gmail-sent message, a page that says "Resend" is a live defect (KVKK 10/1-(c)).
- **Advance notice under `privacy.changes.p2`: not required.** That sentence covers an "esaslı" change in purposes or in the parties data is transferred to.
  - The purposes do not change.
  - The recipient group does not change: an e-mail service provider acting as processor, replaced by another one in the same role. `processors.p3` ("Sağlayıcı listesi değiştiğinde bu bölüm güncellenir") is the mechanism the document gives for exactly this.
  - Google already hosted the support mailbox before the change, so naming it cures an omission rather than adding a recipient.
  - The one genuinely new fact is a longer retention of sent copies. That is a duration, disclosed in the retention table; it is not a new purpose or a new recipient.
  - Caveat: if the owner reads "esaslı" more broadly (a new provider name equals a new party), the safe course is a short notice before deploy. It is not legally required by anything verified here.
- **`PDF_CONSENT_POLICY_VERSION`: unchanged.** It versions `legal.refunds` and the five consent labels (`src/lib/payments/consent.ts`), and none of them names or depends on the e-mail provider. `legal.refunds.lastUpdated` is unchanged too.
- **No re-acknowledgement of the Privacy text.** It is an information notice, not consent (`controller.p2`). The signup record stores only a time.
- **Other surfaces:** `r6Label` is the only visible "Resend" in `messages/tr.json`. No Terms, `/refunds`, `/llms.txt`, `dataTrust.*` or consent text names the e-mail provider. The two "Resend" mentions in `contact-view.tsx` / `share-panel.tsx` are code comments.

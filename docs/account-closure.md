# Account closure — runbook

2026-10-13. Fulfils a user's request to close their account and delete their data (KVKK art. 11/1-e, art. 13). The Service has no in-app deletion and the schema cannot delete a user (see `docs/open-items.md` "No user-deletion path"), so closure is an operator action: one script, `scripts/close-account.mjs`, plus one RPC, `public.record_account_closure` (migration `20261013120000_retention_purge.sql`). Legal basis and the gaps this closes (R1–R7): `Hazır Şablonlar/_oneriler/2026-10-13-saklama-sureleri-ve-guven.md` (a).

## When a request arrives

1. **Check the channel.** The request must come from the e-mail address registered on the account. Tebliğ art. 5/1 recognises that address as a valid application channel, and it doubles as the identity check. A request from any other address gets a reply asking the user to write from the registered one.
2. **File it** in the support mailbox folder "KVKK başvuruları". Keep the request and your reply for **three years** after the reply. That correspondence is the only thing that links the e-mail address to the uuid-only closure record (Privacy `retention.r6Value`).
3. **Mind the deadline.** KVKK art. 13/2: resolve "en kısa sürede ve en geç otuz gün içinde", free of charge, counted from receipt. A refusal must give reasons.
4. **Dry run.**
   ```bash
   npm run close:account -- --email <registered address> --dry-run
   ```
   This prints what will be deleted and what is kept, plus the user's Terms and Privacy timestamps. Nothing changes. **If a paid contract may still be inside its refund window, tell the user before you continue**: deleting the contract ends its PDF right.

   **Rights and subscription (2026-10-15, `20261015120000`; Terms `termination.p3`, `/lawyer` hak-ve-abonelik R8 and decision 9).** Before you continue:
   - **Unused rights.** The dry run prints `kullanılmamış hak: N`. Tell the user that number **before** closing. Closure ends unused rights. If a purchase is still inside its 14-day window, they may ask for the proportional refund first (`/refunds`, "Sözleşme hakları").
   - **Active subscription.** The script refuses while a subscription is `active`, `on_trial`, `past_due`, `paused` or `unpaid`, because a closed account would keep being charged. Ask the user which end they want:
     - **"Dönem sonunda"**: cancel it in Lemon Squeezy;
     - **"Hemen"**: cancel it and refund the remaining days pro rata within 15 days of the end date (`/refunds`, "Aylık abonelik").
     
     Wait for the webhook to set `cancelled` or `expired`, then rerun. A cancelled subscription whose period is still running does not block closure.
   - **Open checkout.** An unpaid rights or subscription intent from the last 24 h blocks closure, for the same reason as an unmatched payment consent (step 0).
5. **Close.**
   ```bash
   npm run close:account -- --email <registered address> --requested-at <YYYY-MM-DD> --out <outside-the-repo>/closure-<date>.txt
   ```
   `--requested-at` is the day the request arrived, and it is required. The script asks you to type the address. `--confirm <address>` gives the same answer non-interactively. `--out` writes a summary (uuid, dates, counts; no e-mail) for your KVKK file. Keep it outside the repository.
6. **Delete the mailbox copies.** In `destek@`, search Sent for the registered address. Delete the account mail (confirmation, password reset, e-mail change) sent to it and the share mail the user sent (`Reply-To` or the "Bu e-postayı … gönderdi" line names them), then empty the Trash. **Keep** the payment and subscription notices: they stay 3 years from sending (Privacy `retention.r6Value`, `p3`).
7. **Reply** to the registered address. Say the account is closed and list what was deleted. Say which records are kept, why, and for how long (Privacy Policy "Saklama süreleri"). Say that Lemon Squeezy, as a separate controller, answers for its own copy of the payment data.

## What the script does

It talks to the database only over HTTP with the service-role key, in the `create-admin.mjs` pattern. It deletes from no append-only table and disables no trigger.

| # | Step | Why this way |
| --- | --- | --- |
| 0 | Inventory and preconditions | The script refuses in four cases: the user is a platform admin; the user is a member of someone else's workspace; the user's workspace has other members; a contract was created by someone else. It also refuses when a payment consent from the last 24 h is still unmatched, because an order could land after the contract is gone and `record_contract_payment` would raise `not_found`, so money would be taken and no right opened. It reads `terms_accepted_at` / `privacy_accepted_at` **now**, because step 6 destroys them (R1). |
| 1 | Ban (`ban_duration: 876000h`) | Stops new logins and token refresh immediately. |
| 2 | Delete `workspace_members` rows | An access token already issued stays valid for up to 1 h. Without membership, RLS gives it nothing. |
| 3 | Delete PDFs through the Storage API | SQL cannot delete storage objects (`storage.protect_delete`). The paths come from `contract_documents` plus a listing of the workspace prefix, read **before** step 4, because `contract_documents` cascades away with the contract (R3). |
| 4 | Delete contracts | Versions, messages, findings, documents, shares and interviews cascade. |
| 5 | Rename the workspace to "Kapatılmış hesap" | A personal workspace is named after its owner. The workspace itself cannot be deleted (RESTRICT from payments, consents, activity, `llm_usage`, operation runs). Its slug is `ws-<uuid>` and needs nothing. |
| 6 | Soft-delete the auth user | GoTrue clears the password, ends all sessions, sets **every** `user_metadata` and `identity_data` key to null, and replaces the e-mail with `sha256(uuid + e-mail)`. A hard delete would fail on `workspaces.owner_id` RESTRICT. |
| 7 | `rpc/record_account_closure` | The hash from step 6 is a pseudonym: anyone holding the uuid can test a candidate address against it (R4). The RPC overwrites the auth and profile e-mail with `closed-<uuid>@deleted.invalid`, sets the profile name to "Kapatılmış hesap", and writes **one** `admin_audit_log` row (`action = 'account_closure'`). The row holds the request date, the completion time, the counts, and the two consent timestamps. It holds no name and no e-mail (R1, R2; Silme Yönetmeliği art. 7/3 — kept three years). The RPC refuses a user who is not soft-deleted. A second call writes no second row. |
| 8 | Verify | Re-reads everything above and prints OK or HATA per check. |

`profiles.locale` keeps `tr`, which is the default and the only locale, so it says nothing about the person.

**If it fails halfway**, every step is idempotent. Rerun with `--user-id <uuid> --requested-at <same date>`, because after step 6 the e-mail no longer matches. The uuid and the consent timestamps are printed at the top of every run. If the run died between steps 6 and 7, the metadata is already gone: pass the timestamps from the first run's output as `--terms-at` / `--privacy-at`. The script refuses to write the closure record without them, because that record is append-only.

**Tested 2026-10-13** on a throwaway live account (`closure-test-20261013-…@sozlesmeai.com`, one contract, one PDF): all ten checks OK, a rerun by `--user-id` wrote no second record. Its pseudonymous rows stay, as for any closed account.

## What stays, and until when

Rows that name the user only by uuid (and an order number on payment rows) stay until their period ends. After that, `private.purge_expired_records()` deletes them on its monthly run (pg_cron `retention-purge`, 1st of the month, 03:00 UTC). The periods were decided by the owner on 2026-10-13:

| Table | Period |
| --- | --- |
| `contract_payments` | while the contract exists; once it is gone, 3 years from the last payment event |
| `pdf_payment_consents` | never became a payment: 30 days; otherwise goes with its payment row |
| `contract_right_purchases` | unpaid intent: 30 days. Paid: once no payment row spent from it remains and it has no unused right (or was refunded, or the account is closed), 3 years from its last event. `20261015120000` (applied 2026-10-16) |
| `workspace_subscriptions` | unpaid intent: 30 days. Ended: once no payment row it unlocked remains, 3 years from its last event. `20261015120000` (applied 2026-10-16) |
| `contract_operation_runs` | first monthly run after the contract is gone |
| `workspace_activity` | 12 months |
| `llm_usage` | 90 days |
| `admin_audit_log` (incl. this closure record and each purge record) | 3 years |
| `private.contract_creations` | 2 days (also deleted inline on every new contract) |
| Support mailbox (manual, same day each month) | general threads 12 months after the last message; KVKK requests 3 years after the reply. Contact-form messages sit in both Inbox and Sent: delete both copies |
| Sent copies in `destek@` (manual, same day each month; owner's decision 2026-12-30) | payment and subscription notices (`pdf-ready`, `subscription-*`) 3 years after sending; account mail and share mail 12 months after sending. Empty the Trash afterwards |

The Privacy Policy `retention` table states the same periods, and `docs/privacy-retention-ux.md` §1 records them.

Also outside the script:
- Supabase's own auth logs and `auth.flow_state`.
- Copies held by providers (Anthropic, Lemon Squeezy, Vercel; Resend for mail sent before the move to Google), which follow each provider's terms. The `destek@` mailbox at Google is **not** one of these: the operator controls it (step 6 and the table above). Whether Yönetmelik 12/1-(b) requires a notice to them per closure is an open lawyer question (R7).

## Never

- Never hard-delete the auth user, the profile or the workspace. RESTRICT FKs block it, and forcing it means disabling append-only triggers.
- Never close an account on a request from an unregistered address.
- Never run against `yfqhtoyhfwxxyaihlnnu`. `.env` must point at the live project `oiwhiabqcfjelawnuivc`.

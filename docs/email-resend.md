# Resend — DNS, Supabase SMTP and the auth templates

The rules live in `CLAUDE.md` → "Email — Resend". This file holds the setup that lives
**outside the repo** — DNS at the domain registrar, Resend's dashboard and Supabase's
dashboard — because there is no `supabase/config.toml` and no infrastructure-as-code here.
When one of these is changed, change this file with it.

## 1. Domain in Resend

Resend → **Domains → Add domain** → `sozlesmeai.com`. Resend then lists the exact records
to create at the registrar; they are account-specific, so copy them from that screen:

| Type | Name (host) | What it is |
| --- | --- | --- |
| `TXT` | `resend._domainkey` | DKIM public key |
| `CNAME` | `send` | return path → `send.forge.rmta.net` (Resend's own MTA, "Forge") |
| `CNAME` | `rsend` | second return path → `rsend.forge.rmta.net`; with only one of the two the domain stays *partially verified* |
| `TXT` | `_dmarc` | **exactly one** record: `v=DMARC1;p=none;rua=mailto:admin@sozlesmeai.com;` |

Resend moved off Amazon SES in 2026: older guides (and this file, before 2026-09-29) list an
`MX send` + `TXT send` SPF pair pointing at `amazonses.com` — that is the retired setup; the
two CNAMEs replace it. **GoDaddy adds its own `_dmarc` record** (`p=quarantine`,
`rua=…@onsecureserver.net`); two DMARC records make receivers ignore DMARC, so delete
GoDaddy's. State read back 2026-09-29: all four records correct, domain **Verified**.

**Two addresses, two jobs:**

| Address | Used for | In the app? |
| --- | --- | --- |
| `destek@sozlesmeai.com` | sender (`EMAIL_FROM`, Supabase SMTP) **and** the public contact address (`legal.entity.email`, contact form recipient). A reply to any email we send without a `reply_to` (payment received, auth mails) lands here. | yes |
| `admin@sozlesmeai.com` | internal only: owner of the Resend / Supabase / Vercel accounts, DMARC aggregate reports | **no** — never in code, copy or env |

The domain's **root MX** (where both are received) is not touched: Resend sends, it does not
host the mailbox. Both must be real mailboxes or forwards at the registrar — `destek@` in
particular, since it is both the sender and the contact form's recipient.

When Resend shows **Verified**, create an **API key** (Sending access is enough for the app;
Full access lets `npm run check:email` read the domain status) and put it in `.env` and Vercel:

```
RESEND_API_KEY=re_...
EMAIL_FROM="SözleşmeAI <destek@sozlesmeai.com>"
```

`npm run check:email` → `TAMAM — sozlesmeai.com doğrulanmış`.

## 2. Supabase Auth → SMTP (account emails)

Project `oiwhiabqcfjelawnuivc` → **Authentication → Emails → SMTP Settings** → enable custom SMTP:

| Field | Value |
| --- | --- |
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | the Resend API key |
| Sender email | `destek@sozlesmeai.com` |
| Sender name | `SözleşmeAI` |

Then **Authentication → Rate Limits → "Rate limit for sending emails"**: the default applies
only to Supabase's own sender; with custom SMTP raise it (e.g. 30/hour) so a signup burst is
not throttled.

## 3. Auth templates

**Authentication → Emails → Templates**, one tab per type. Paste the file's whole content
into the body and set the subject:

| Tab | File | Subject |
| --- | --- | --- |
| Confirm signup | `supabase/templates/confirm-signup.html` | `E-posta adresini doğrula / Confirm your email — SözleşmeAI` |
| Reset password | `supabase/templates/reset-password.html` | `Parolanı sıfırla / Reset your password — SözleşmeAI` |
| Change email address | `supabase/templates/change-email.html` | `Yeni e-posta adresini doğrula / Confirm your new email — SözleşmeAI` |

The header logo is loaded from `{{ .SiteURL }}/brand/email-logo.png`, so the image must be
**deployed before** a template carrying it is pasted, or the mail shows a broken image (the
`alt` still reads "SözleşmeAI").

Why the links look the way they do: they are built from `{{ .SiteURL }}` and
`{{ .TokenHash }}`, verified by `src/app/auth/confirm/route.ts`'s `token_hash` branch. That
removes the PKCE requirement that the link be opened in the browser which started signup.
`{{ .RedirectTo }}` is deliberately not used (an email triggered from the dashboard carries
no query string, so `&token_hash=` would break the URL). **Site URL must be exactly
`https://sozlesmeai.com`** — the templates depend on it.

The language comes from `{{ .Data.locale }}`, which `signupAction` writes into user metadata.
A user created some other way (dashboard invite) has no `locale` and gets Turkish.

## 4. Resend Templates (application emails)

Since 2026-09-29 the three application emails (payment received, share, contact) are
**Resend Templates**, edited in Resend → Templates. The code sends only the alias, the
variables and the subject (`src/lib/email/templates.ts`); the design and body copy live in
the dashboard, which is the only live copy.

| Alias | Sent by | Variables |
| --- | --- | --- |
| `pdf-ready-tr`, `pdf-ready-en` | Lemon Squeezy webhook, on a newly written contract payment (since 2026-10-09) | `CONTRACT_TITLE`, `CTA_URL` |
| `share-tr`, `share-en` | share without a note | `SENDER`, `SENDER_EMAIL`, `CONTRACT_TITLE`, `CTA_URL` |
| `share-note-tr`, `share-note-en` | share with a note | the above + `NOTE` |
| `contact-tr` | contact form → `destek@` | `NAME`, `VISITOR_EMAIL`, `VISITOR_LOCALE`, `MESSAGE` |
| `subscription-started-tr` | Lemon Squeezy webhook, when a subscription first turns `active` (2026-10-14) | `SELLER`, `SELLER_ADDRESS`, `SELLER_PHONE`, `SELLER_EMAIL`, `START_DATE`, `PRICE_LINE`, `RENEWS_AT`, `CTA_URL`, `TERMS_URL`, `REFUNDS_URL` |
| `subscription-cancelled-tr` | Lemon Squeezy webhook, when a subscription turns `cancelled` (ends at period end) | `END_DATE`, `CTA_URL` |
| `subscription-ended-now-tr` | `/api/billing/subscription/cancel` with "hemen", Bcc `destek@` | `END_DATE`, `CTA_URL` |

The list is `src/lib/email/resend-templates.ts`; the app and the seed script both read it.

**Rules that come from Resend, not from us:**
- Variables are written `{{{NAME}}}` and print **raw**, so `templates.ts` escapes every
  user-supplied value (`escapeHtml`; notes and messages through `escapeMultiline`, which
  also turns newlines into `<br>`). Do not add escaping in the dashboard.
- **No conditionals, no locales.** Hence one template per language, and the note variant is
  its own template so a share without a note shows no empty quote box.
- Every variable a template uses **must** be sent, or Resend refuses the email (422). A
  variable added in the dashboard is therefore a code change too.
- Only **published** templates send; a draft edit is invisible until published.
- The **subject cannot carry variables**, so subjects stay in `messages/*.json` →
  `email.*.subject` and override the template's default subject on every send.
- `template` cannot be combined with `html`/`text`; Resend derives the plain-text part
  from the HTML.

**Failure behaviour is unchanged:** a missing or unpublished alias is a Resend 4xx, so share
and contact answer "generic", and the payment email is logged and skipped without touching
the webhook status.

**Seeding.** `npm run seed:email-templates` builds each template from `layout.ts`'s
`renderEmail()` and the frozen seed copy `scripts/resend-template-seed.json` (the body copy
was taken out of `messages/*.json` the same day), then creates and publishes **only the
aliases the dashboard does not have**. It never overwrites. To rebuild one from code, delete
it in the dashboard first. `-- --dry-run` writes the HTML to `scratch/resend-templates/`
instead. It needs `RESEND_ADMIN_API_KEY`, a **Full access** key kept in `.env` only: the
app's `RESEND_API_KEY` is sending-only and cannot create templates. **Order matters on a
fresh setup: seed first, then deploy**, or the live app sends to aliases that do not exist.

## 5. Verifying the whole chain

1. Sign up with a fresh address (a Gmail `+tag` works) → the confirmation arrives from
   `destek@sozlesmeai.com`, in the signup locale, and the link works when opened **on a
   phone**.
2. Forgot password → reset link → `/<locale>/reset-password`.
3. Contract screen → Share → "Send by email" to yourself.
4. `/contact` form → arrives at `destek@`, Reply goes to the visitor.
5. A real PDF purchase → one "Payment received" email (webhook redeliveries do not duplicate it). _Not testable since 2026-09-30: no payment provider is connected._
6. Resend → Emails: each shows **Delivered**; in Gmail "Show original": SPF and DKIM **PASS**.


---

_The sections below were moved verbatim from `CLAUDE.md` on 2026-09-29._

## Email — Resend (added 2026-09-26)

**Two senders, one provider.** Account email (signup confirmation, password reset, email change) is sent by **Supabase Auth through Resend's SMTP** — a dashboard setting, no code. Application email (payment received, share-by-email, contact form) is sent by **`src/lib/email/`** through Resend's REST API. Both use the same API key and the sender `EMAIL_FROM` (`SözleşmeAI <destek@sozlesmeai.com>` — the same address as `legal.entity.email`, so a reply to any mail we send lands in the support inbox; `admin@sozlesmeai.com` is internal only, account ownership and DMARC reports, and appears nowhere in code or copy); the domain must be verified in Resend (`npm run check:email`, GET only). **DNS records, SMTP settings and how the templates are pasted into the dashboard are in `docs/email-resend.md`** — the dashboard is the only live copy of the auth side.

- **`src/lib/email/` follows the lazy-client discipline:** no SDK (one `POST /emails`), env read on first call, `EmailConfigError` when unset. Unset means share and contact answer "unavailable" and the payment email is skipped — the app still boots, the same property the lazy LLM client has.
- _Superseded 2026-09-29 by §4 "Resend Templates": `layout.ts` now only seeds new templates; the dashboard is the live design._ **`layout.ts` is the one visual shell** (pure, no React): table layout with inline styles because email clients ignore `<style>`/flex/grid, `ink-950` brand strip carrying the **logo image** `public/brand/email-logo.png` (440×90, shown at 220×45; replaced the text wordmark on 2026-09-29 at the owner's request). Most clients block remote images by default, so the `<img>`'s `alt` is styled white/bold on the dark strip and reads as the old text wordmark when blocked; it is the only image in any email. **At most one red button per email** with the same URL repeated as text, no gradients/shadows/icons, a plain-text part always. Every dynamic value goes through `escapeHtml` — titles, share notes and contact messages are user text. **`supabase/templates/*.html` copy that shell by hand** (Go templates cannot be generated from TS; `scripts` has no generator), so a visual change is made in both.
- _Since 2026-09-29 only `email.*.subject` remains in the namespace; body copy is in the Resend templates (§4)._ **Copy lives in the root `email` namespace**, resolved with `getTranslations({ locale, namespace })` — the PDF's pattern — because the webhook has no request locale and a share email's language is the sender's. Links use `siteOrigin()`, never `getBaseUrl()`: in a payment webhook the `Host` header is the provider's.
- **Auth templates build the link from `{{ .SiteURL }}` + `{{ .TokenHash }}`** (`/auth/confirm?token_hash=…&type=email|recovery|email_change&next=/<locale>/…`), with the locale from `{{ .Data.locale }}` (written by `signupAction`). This removes the PKCE "open it in the same browser" limitation, and does **not** rely on `{{ .RedirectTo }}`, which carries no query string when an email is triggered from the dashboard. Subjects cannot branch, so they are bilingual.
- **Payment received:** _sent again since 2026-10-09 by the Lemon Squeezy webhook (there was no sender from 2026-09-30, when Paddle went). It fires for an old single-contract order, and since 2026-10-14 for a rights purchase started from a contract screen, where `record_rights_purchase` spends one right on that contract and returns `spent_contract_id`. A rights purchase made on `/billing` opens no contract, so it sends no mail. Check that the dashboard template no longer carries a receipt sentence naming the old provider (the seed never overwrites)._ The rules: send it *after* the payment row is written (originally `grant_purchased_credits`), to the profile email of the user the server recorded at checkout (not the address typed into the provider's form), in the locale recorded at checkout (`hasLocale`-validated). **It never throws and never changes the status code** — the email is a notice, not part of the payment. `Idempotency-Key: pdf-ready:ls:<order_id>` makes redeliveries one email. It says "paid, press Download PDF", not "your PDF is ready": the webhook can land before the render.
- **Subscription e-mails** (2026-10-14, `/lawyer` memo `2026-10-14-hak-ve-abonelik.md` R3, §4.8). The law requires them, so they are not optional notices: `subscription-started` is the durable-medium copy of the subscription contract (6502 m.52/2; Abonelik Yön. 5/1, 6), and the two end mails are the termination notice (Yön. 25/1). A link alone does not count, so the essential terms must stay **in the body** of the dashboard template.
  - **Started.** Sent once the state is written, on `pending` → `active`/`on_trial`. Key `subscription-started:<ref>`.
  - **Cancelled.** Sent on the change to `cancelled` with an `ends_at`, unless the subscriber chose "hemen". Key `subscription-cancelled:<ref>:<ends_at>`.
  - **Ended now.** Sent by the cancel route, Bcc'd to `destek@`. That copy is the operator's work item: the remaining days are refunded by hand in Lemon Squeezy within 15 days. Key `subscription-ended-now:<ref>`.
  - Like `pdf-ready`, none of them throws or changes a status code.
  - The seller's address and phone come from `legal.entity.*`. **Both are still empty**, so until the owner fills them the started mail goes out with an incomplete seller block (launch blocker, `docs/open-items.md`).
  - The three aliases were created and published in the dashboard on 2026-10-15 (`npm run seed:email-templates`). The dashboard is now their source of truth.
  - `subscription-cancelled-tr` gained a third paragraph the same day (`/lawyer` R13-b). It offers "hemen sona ersin + kalan günlerin iadesi", because a cancellation made in Lemon Squeezy's portal ends at the period end. The update was made once by API after checking that the dashboard copy still matched the seed output. The seed itself still never overwrites.
- **Share by email** (`sendShareEmailAction`): the same gates as `createShareAction`, plus the share row must be active *and belong to this contract* (the client's token is not trusted). `reply_to` is the sender. **Contact form** (`sendContactAction`): to `legal.entity.email`, `reply_to` the visitor, honeypot `website` → silent success, **no auto-reply** (it would turn the form into a tool for mailing arbitrary addresses from our domain).
- **Abuse quota in the database** (`20260926120000_email_send_quota.sql`, `public.claim_email_send`): `share` 10 per user per 24h with the key forced to `auth.uid()`; `contact` 3 per IP-hash per hour, key `sha256` of the IP computed server-side (no raw IP stored). Counter in `private.email_sends`, pruned after 2 days. Same shape as the daily contract limit.
- **Legal moved with it:** Resend is sub-processor `r6` in the Privacy document, Supabase `r1` no longer claims email delivery, the sharing article gained `p4` (recipient address processing), data categories `i8` (contact form data, hashed IP), transfers `p2` names the email provider. A `/lawyer` read of those paragraphs is recommended.
- **Previews:** Resend → Templates (since 2026-09-29). `/style-guide` lists only the aliases the app expects.

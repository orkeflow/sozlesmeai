# Email: Google Workspace (Gmail API + SMTP), DNS and the auth templates

The rules live in `CLAUDE.md` → "Email — Google". This file holds the setup that lives
**outside the repo**: Google Cloud, the Workspace admin console, Supabase's dashboard and
DNS at the registrar. There is no `supabase/config.toml` and no infrastructure-as-code
here, so when one of these changes, change this file with it.

**History.** Resend carried all mail from 2026-09-26 to 2026-12-11 (owner's decision on
2026-12-11: Resend is no longer used). The application templates used to live in the
Resend dashboard. On 2026-12-11 they were read back and compared with the repo render:
six were byte-identical, and `pdf-ready-tr` still carried a receipt sentence naming the
retired provider Creem, which the repo copy no longer has. The repo is now the only copy.

## 0. The domain is already on Google Workspace

`sozlesmeai.com` is a Google Workspace domain (checked 2026-12-11):

| Record | Value |
| --- | --- |
| `MX @` | `smtp.google.com` |
| `TXT @` (SPF) | `v=spf1 include:dc-…._spfm.sozlesmeai.com ~all` → `include:_spf.google.com` (GoDaddy SPF macro) |
| `TXT google._domainkey` | Google DKIM key (Workspace admin → Gmail → Authenticate email) |
| `TXT _dmarc` | **exactly one** record: `v=DMARC1;p=none;rua=mailto:destek@sozlesmeai.com;` |

`destek@sozlesmeai.com` is the only address. It is the sender (`EMAIL_FROM`, Supabase
SMTP), the public contact address (`legal.entity.email`, contact form recipient) and the
DMARC report address. `admin@sozlesmeai.com` was deleted on 2026-12-11.

**Left over from Resend:** the `send` and `rsend` CNAMEs (→ `*.forge.rmta.net`) can be
deleted at GoDaddy. The `resend._domainkey` DKIM record was already gone on 2026-12-11.

`npm run check:email` checks MX, SPF, Google DKIM and the single DMARC record against
public resolvers (8.8.8.8 / 1.1.1.1).

## 1. Application email: Gmail API with an OAuth refresh token

The app sends with the **Gmail API** (`src/lib/email/gmail.ts`, no SDK) using an
**OAuth client** and a **refresh token that `destek@sozlesmeai.com` granted once**, with
the **`gmail.send` scope only**: it can send as that mailbox and cannot read it. Sent
messages land in `destek@`'s *Sent* folder. (Owner's choice on 2026-12-11, instead of a
service account with domain-wide delegation.)

1. **Google Cloud console:** a project with the *Gmail API* enabled
   (**APIs & Services → Library**).
2. **APIs & Services → OAuth consent screen:** User type **Internal**. ⚠️ An *External* app
   in *Testing* has its refresh tokens revoked after 7 days, and mail then stops silently
   (`invalid_grant`).
3. **APIs & Services → Credentials → Create credentials → OAuth client ID.** *Desktop app*
   needs nothing else. A *Web application* client needs `http://127.0.0.1:53682` under
   *Authorized redirect URIs*.
4. Put `GOOGLE_OAUTH_CLIENT_ID` and `GOOGLE_OAUTH_CLIENT_SECRET` into `.env`.
5. Run `node scripts/google-oauth-token.mjs`. It opens Google's consent page. Sign in as
   **`destek@sozlesmeai.com`** and allow. The script:
   - checks that the account which agreed is the `EMAIL_FROM` address, and writes nothing
     otherwise;
   - writes `GOOGLE_OAUTH_REFRESH_TOKEN` into `.env` without printing it.
6. `npm run check:email` → token ✓ and DNS ✓. To send one real message, add
   `-- --send-test destek@sozlesmeai.com`. In Gmail, **Show original** must show SPF, DKIM
   and DMARC **PASS**.
7. **Vercel** (Production + Preview, `sensitive`): the same three `GOOGLE_OAUTH_*` values.
   `EMAIL_FROM` is unchanged.
8. **Railway** (project `sozlesmeai-mevzuat`, service `mevzuat-izleme`): the same three
   values plus `EMAIL_FROM` and `STATUTE_WATCH_TO`. The weekly legislation mail uses them
   (`docs/legal/README.md`, "Legislation watch"). Same scope, `gmail.send` only.

**When it stops** (`invalid_grant` in `check:email` or in `hata.md`): the grant was
revoked, `destek@`'s password changed, or the consent screen is not Internal. Run step 5
again and update Vercel and Railway.

**Rotating the client secret** (Credentials → client → *Reset secret*) does not invalidate
the refresh token. Update `GOOGLE_OAUTH_CLIENT_SECRET` in `.env`, Vercel and Railway.

Done locally on 2026-12-11: the refresh token was granted by `destek@`, `check:email` was
green, and one contact-form email went through the app's own path
(`templates.ts` → `gmail.ts`) to `destek@`.

**Limits:** a Workspace mailbox sends about 2,000 messages a day. The app's own quotas
(`claim_email_send`: share 10 per user per day and 300 platform-wide, contact 3 per IP-hash
per hour) stay far below that.

## 2. Supabase Auth → SMTP (account emails)

Supabase Auth cannot call the Gmail API, so account mail goes through **Gmail SMTP** as
`destek@`.

1. On `destek@sozlesmeai.com`, turn on **2-Step Verification**, then create an **App
   password** (myaccount.google.com → Security → App passwords). If the option is missing,
   the Workspace admin must allow it (Security → Authentication → 2-Step Verification, and
   the "less secure apps / app passwords" policy for the user's OU).
2. Project `oiwhiabqcfjelawnuivc` → **Authentication → Emails → SMTP Settings**:

| Field | Value |
| --- | --- |
| Host | `smtp.gmail.com` |
| Port | `465` |
| Username | `destek@sozlesmeai.com` |
| Password | the App password (16 characters, no spaces) |
| Sender email | `destek@sozlesmeai.com` |
| Sender name | `SözleşmeAI` |

Then **Authentication → Rate Limits → "Rate limit for sending emails"**: with custom SMTP,
raise it (e.g. 30/hour) so a signup burst is not throttled.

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
`https://sozlesmeai.com`**, because the templates depend on it.

The language comes from `{{ .Data.locale }}`, which `signupAction` writes into user metadata.
A user created some other way (dashboard invite) has no `locale` and gets Turkish.

## 4. Application emails: built in the repo

Every application email is built at send time:

- the design comes from `src/lib/email/layout.ts` → `renderEmail()`;
- the copy comes from `messages/tr.json` → `email.*`;
- `src/lib/email/templates.ts` combines the two.

There is no dashboard copy. Previewing an email means rendering it.

| Builder | Sent by | Notes |
| --- | --- | --- |
| `buildPdfReadyEmail` | Lemon Squeezy webhook, on a newly written contract payment | key `pdf-ready:ls:<order>` |
| `buildShareEmail` | share by email (note → quote box) | `Reply-To` = sender |
| `buildContactEmail` | contact form → `destek@` | `Reply-To` = visitor, always Turkish |
| `buildSubscriptionStartedEmail` | webhook, `pending` → `active`/`on_trial` | key `subscription-started:<ref>` |
| `buildSubscriptionEndEmail` (`period_end`) | webhook, change to `cancelled` with `ends_at` | key `subscription-cancelled:<ref>:<ends_at>` |
| `buildSubscriptionEndEmail` (`now`) | `/api/billing/subscription/cancel` with "hemen", Bcc `destek@` | no key: `request_subscription_end_now` succeeds once |

**Escaping:** values are passed **raw** to `renderEmail()`, which escapes every text,
label, value and URL itself, and turns newlines into `<br>` in quotes. Do not escape in
`templates.ts`, or the result is escaped twice.

**Header safety:** `gmail.ts` validates every address with zod and refuses any header value
containing CR/LF. Subjects and display names are RFC 2047-encoded (`=?UTF-8?B?…?=`).

**Send-once:** Gmail has no idempotency header. The webhook calls `sendOnce()`, which first
takes the key with `public.claim_email_delivery` (`20261211120000`, **service_role only**,
Assertion 19). If the send fails, it releases the key with `release_email_delivery`, so the
next redelivery retries. Rows are pruned after 30 days. Granting these functions to
`authenticated` would let a user pre-claim someone else's legal notice.

## 5. Verifying the whole chain

1. Sign up with a fresh address (a Gmail `+tag` works). The confirmation arrives from
   `destek@sozlesmeai.com`, in the signup locale, and the link works when opened **on a
   phone**.
2. Forgot password → reset link → `/<locale>/reset-password`.
3. Contract screen → Share → "Send by email" to yourself.
4. `/contact` form → arrives at `destek@`; replying goes to the visitor.
5. A test-mode rights purchase from a contract screen → exactly one "Ödemen alındı" email.
6. In Gmail, **Show original**: SPF, DKIM and DMARC **PASS**. The message is also in
   `destek@`'s *Sent* folder (Gmail API sends through the mailbox).

---

## Rules carried over from the Resend period

- **Two senders, one mailbox.** Account email (signup confirmation, password reset, email
  change) is sent by **Supabase Auth through Gmail SMTP**, a dashboard setting with no code.
  Application email (payment received, share by email, contact form, subscription notices)
  is sent by **`src/lib/email/`** through the Gmail API. Both send as `EMAIL_FROM`, so a
  reply to any mail we send lands in the support inbox.
- **The lazy-client discipline:**
  - No SDK.
  - Env is read on the first call, and `EmailConfigError` is thrown when it is unset.
  - Unset means share and contact answer "unavailable" and the payment and subscription
    emails are skipped. The app still boots.
- **`layout.ts` is the one visual shell** (pure, no React):
  - Table layout with inline styles, because email clients ignore `<style>`, flex and grid.
  - An `ink-950` brand strip carrying the logo image `public/brand/email-logo.png` (440×90,
    shown at 220×45). Its `alt` is styled to read as the wordmark when images are blocked.
  - **At most one red button per email**, with the same URL repeated as text.
  - No gradients, shadows or icons.
  - A plain-text part, always.
  - **`supabase/templates/*.html` copy that shell by hand**, so a visual change is made in both.
- **Copy lives in the root `email` namespace**, resolved with
  `getTranslations({ locale, namespace })`. The webhook has no request locale, and a share
  email's language is the sender's. Links use `siteOrigin()`, never `getBaseUrl()`: in a
  payment webhook the `Host` header is the provider's.
- **Payment received:**
  - Sent by the Lemon Squeezy webhook for an old single-contract order, and for a rights
    purchase started from a contract screen (where `record_rights_purchase` spends one right
    on that contract and returns `spent_contract_id`).
  - A rights purchase made on `/billing` opens no contract, so it sends no mail.
  - It goes to the profile email of the user the server recorded, in the recorded locale.
  - **It never throws and never changes the status code.**
  - The wording is "paid, press Download PDF", because the webhook can land before the render.
- **Subscription emails are required by law, not optional notices:**
  - `subscription-started` is the durable-medium copy of the subscription contract
    (6502 m.52/2; Abonelik Yön. 5/1, 6).
  - The two end mails are the termination notice (Yön. 25/1).
  - A link alone does not count, so the essential terms stay **in the body**
    (`email.subscriptionStarted.p1…p7`).
  - "Ended now" is Bcc'd to `destek@`, and that copy is the operator's refund work item.
  - **A failed webhook send answers 500** (owner's decision 2026-12-31), so Lemon Squeezy
    redelivers the event and the mail is tried again; `sendOnce()` keeps it to one copy.
    Redelivery is limited to a few attempts, so a long Gmail outage still needs the operator
    (error log). Unconfigured e-mail is not retried.
  - "Ended now" is sent by the cancel route, not the webhook: a failure there is only logged.
- **Share by email** (`sendShareEmailAction`): the share row must be active and belong to
  this contract, and `Reply-To` is the sender.
- **Contact form** (`sendContactAction`): mail goes to `legal.entity.email` with `Reply-To`
  set to the visitor; the honeypot `website` field returns a silent success. There is
  **no auto-reply**, which would turn the form into a tool for mailing arbitrary addresses
  from our domain.
- **Abuse quota in the database** (`20260926120000`, hardened in `20261010120000`,
  `public.claim_email_send`). It runs before any send and is provider-independent.
- **Legal:** the email provider is sub-processor `r6` in the Privacy document. Changing the
  provider is a `/lawyer` edit to `processors.r6*` (and possibly `transfers.p2`).

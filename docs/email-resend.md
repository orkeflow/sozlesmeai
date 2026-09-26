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
| `MX` | `send` | bounce handling for the sending subdomain |
| `TXT` | `send` | SPF (`v=spf1 include:amazonses.com ~all`) |
| `TXT` | `_dmarc` | recommended: start with `v=DMARC1; p=none;` |

The domain's **root MX** (where `destek@sozlesmeai.com` is received) is not touched: Resend
sends, it does not host the mailbox. `destek@` must be a real mailbox or a forward at the
registrar — the contact form and every `reply_to` depend on it.

When Resend shows **Verified**, create an **API key** (Sending access is enough for the app;
Full access lets `npm run check:email` read the domain status) and put it in `.env` and Vercel:

```
RESEND_API_KEY=re_...
EMAIL_FROM="SözleşmeAI <bildirim@sozlesmeai.com>"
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
| Sender email | `bildirim@sozlesmeai.com` |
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

Why the links look the way they do: they are built from `{{ .SiteURL }}` and
`{{ .TokenHash }}`, verified by `src/app/auth/confirm/route.ts`'s `token_hash` branch. That
removes the PKCE requirement that the link be opened in the browser which started signup.
`{{ .RedirectTo }}` is deliberately not used (an email triggered from the dashboard carries
no query string, so `&token_hash=` would break the URL). **Site URL must be exactly
`https://sozlesmeai.com`** — the templates depend on it.

The language comes from `{{ .Data.locale }}`, which `signupAction` writes into user metadata.
A user created some other way (dashboard invite) has no `locale` and gets Turkish.

## 4. Verifying the whole chain

1. Sign up with a fresh address (a Gmail `+tag` works) → the confirmation arrives from
   `bildirim@sozlesmeai.com`, in the signup locale, and the link works when opened **on a
   phone**.
2. Forgot password → reset link → `/<locale>/reset-password`.
3. Contract screen → Share → "Send by email" to yourself.
4. `/contact` form → arrives at `destek@`, Reply goes to the visitor.
5. A real PDF purchase → one "Payment received" email (Creem's redeliveries do not duplicate it).
6. Resend → Emails: each shows **Delivered**; in Gmail "Show original": SPF and DKIM **PASS**.

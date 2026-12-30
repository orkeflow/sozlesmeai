# Deploying to Vercel from this machine

The rules live in `CLAUDE.md` → "Deployment — Vercel". This file holds the local traps:
most of them are Windows-specific, and none is discoverable from the error message alone.

## Hostname shim: still needed whenever the CLI renews its session

The computer is named `SeccatBuğra`. The CLI puts the hostname in the `user-agent` header of
its **OAuth requests**, and undici cannot encode `ğ` as latin-1, so the command dies with
`Cannot convert argument to a ByteString … index 8 … value of 287`.

**The error comes and goes, which is why this file once called it fixed.** In CLI 56.5.0 only
the OAuth requests carry the hostname (`src/util/oauth.ts` in the bundle): login, logout and
the token refresh that runs when the stored access token has expired. Ordinary API calls use
a plain user agent.

- Token still valid → every command works without the shim (measured 2026-12-11 and again
  2026-12-30).
- Token expired → the first command, whatever it is, tries to refresh and fails
  (`ls` and `inspect`, 2026-12-30, same 56.5.0). It keeps failing until one command runs with
  the shim; that one renews the token, and plain commands work again until the next expiry.

The refresh path was read from the code and matches both measurements; an expiry was not
forced to test it. **A plain `whoami` that succeeds proves nothing about the next day**, so
do not remove this section on that evidence. It can go when the OAuth `user-agent` no longer
contains `hostname()`.

**Use the shim by default.** It is a one-line CJS preload:

```bash
echo 'require("os").hostname = () => "sozlesmeai-dev"' > scratch/patch-hostname.cjs
NODE_OPTIONS="--require C:/Users/secca/Desktop/d/sozlesmeai/scratch/patch-hostname.cjs" vercel <cmd>
```

It has to arrive **through `NODE_OPTIONS`, not through an importing wrapper**: when this was
first diagnosed (2026-09), a wrapper that patched `os` and imported `dist/vc.js` did not work,
because the CLI re-execs into a child process that reads the real hostname again.
`NODE_OPTIONS` is inherited by the child. The installed package is never modified.

## Git Bash mangles API paths

`vercel api /v9/projects/…` fails with "Use an API path starting with /" because MSYS
rewrites the leading `/` into a Windows path. Prefix the command with `MSYS_NO_PATHCONV=1`.

## `vercel project add` creates the project with Framework Preset "Other"

Which would build the app as a static site and serve `public/`. It must be set explicitly:

```bash
vercel api /v9/projects/<id> -X PATCH -f framework=nextjs
```

Framework auto-detection only happens on dashboard imports, not on CLI-created projects.

## `vercel link` breaks this repo's `.gitignore`

It appends `.vercel` and `.env*` even when both rules are already there. Here that is
actively harmful: the repo's `.env*` is followed by `!.env.example`, and the appended
`.env*` lands *after* that exception and cancels it. **Revert the file after linking.**

## A sensitive env value can never be read back

All six production env vars are `type: sensitive`, and that means there is no read path:
not `vercel env pull` (it writes the literal string `[SENSITIVE]` in place of the value),
not `/v9/projects/:id/env?decrypt=true`, not the `/v1/projects/:id/env/:envId` endpoint that
the deprecation notice points you to (both return an empty `value`), and not the dashboard.
It appears to be enforced at the team level: a `POST` with `type: "encrypted"` is rejected
without creating the row.

**So "is the production canonical host right?" has no read answer.** Only two moves settle
it:

1. overwrite the value (`env rm` + `env add`), which is safe precisely because it is
   idempotent when the value was already right; or
2. deploy and measure the rendered HTML with `npm run check:seo`.

Both were done on 2026-09-24 and the live audit is green, so the value is confirmed *as
observed through the canonical*, not as read.

## Chromium is not downloaded at install time

Vercel skips `puppeteer`'s postinstall under its allow-scripts policy, so the 1.6 GB Chrome
download never happens. That is luck aligning with intent, not a guarantee; `puppeteer` is
a devDependency precisely so it does not matter. What the function actually ships is
`@sparticuz/chromium` — see `docs/pdf-render.md`.


---

_The sections below were moved verbatim from `CLAUDE.md` on 2026-09-29._

## Deployment — Vercel (live since 2026-09-19)

Vercel project **`sozlesmeai`** (`prj_TFzY1hFkkvsfVU5HAO8jnvnVVrWD`) on team **OrkeFlow** (`orke-flow`), account `aygunai`. **Production URL: `https://sozlesmeai.com`** — public, no Deployment Protection. `https://sozlesmeai.vercel.app` still resolves and is deliberately kept (`testsprite-api/test_*.py` hits production through it); the duplicate-content problem that creates is solved by **canonical**, not by a redirect, so every page emits an absolute canonical built from `NEXT_PUBLIC_SITE_URL` and the vercel.app copy points at the `.com`.

⚠️ **`NEXT_PUBLIC_SITE_URL` must read `https://sozlesmeai.com` on production** — a `NEXT_PUBLIC_*` value inlined at build time, so changing it needs a redeploy, and it must be written **before** the build. `getBaseUrl()` otherwise falls back to the `Host` header, every deployment reports its own host, and GoTrue **silently discards** an `emailRedirectTo` outside its allow-list. `npm run check:seo` fails loudly if a canonical names the wrong host.

**Treat a Vercel alias 404 as a question about whether the *project* still exists**, not just the deployment. `404 DEPLOYMENT_NOT_FOUND` on every candidate alias reads like a dropped deployment and once was not one: the whole team had been deleted underneath it.

- **Git integration is on: a merge or push to `main` deploys to production.** `orkeflow/sozlesmeai` is connected; pushing any other branch builds a Preview, and the PR shows a `Vercel` check. Measured 2026-12-30: merging PR #3 started Production deployment `dpl_3rWfTkaHFLZc3RhAU2jq9rzxisCa` within seconds. GitHub lists Preview deployments from this project since at least 2026-10-17, so the connection is older than this note; until 2026-12-30 this file said the opposite. **Treat merging as deploying:** env, migrations and legal text must be ready first. `vercel deploy --prod` still ships the local folder by hand, whatever branch it is on, and the next merge to `main` replaces it. Env vars are Production-only, so a Preview build has no Supabase, payment or mail settings.
- The non-ASCII hostname still breaks the `vercel` CLI whenever it renews an expired session (56.5.0, seen 2026-12-30); run it with the `NODE_OPTIONS` shim above. The Git Bash API-path trap, the "Other" framework preset, and `vercel link`'s `.gitignore` damage, are in **`docs/deploy-vercel.md`**. Read it before running any `vercel` command here.
- **Six env vars are needed on `production`**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, `PDF_PROVIDER=serverless`, `NEXT_PUBLIC_SITE_URL`. ⚠️ **All six are `type: sensitive` and a sensitive value can never be read back** — not by `vercel env pull`, not by the API, not in the dashboard — so a wrong value is settled by overwriting it (`env rm` + `env add`, idempotent when it was already right) or by measuring the deployed HTML with `check:seo`, never by reading. Both were done on 2026-09-24 and the audit is green.
- **Obsolete since 2026-10-02 — nothing reads `PADDLE_*` any more, and the ten values (5 × Production/Preview) were deleted with `vercel env rm` on 2026-10-02, after the deploy that removed `assertPaddleEnv()`. Production now holds exactly eight vars: `ANTHROPIC_API_KEY`, `RESEND_API_KEY` (replaced on 2026-12-11 by `GOOGLE_OAUTH_CLIENT_ID` + `GOOGLE_OAUTH_CLIENT_SECRET` + `GOOGLE_OAUTH_REFRESH_TOKEN`, see `docs/email-google.md`), `EMAIL_FROM`, `NEXT_PUBLIC_SITE_URL`, `PDF_PROVIDER` and the three Supabase ones.** **Five `PADDLE_*` vars turn payment on (2026-09-30)**: `PADDLE_ENV` (exactly `sandbox` or `production`), `PADDLE_API_KEY`, `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN`, `PADDLE_PRICE_ID_PDF`, `PADDLE_WEBHOOK_SECRET` (renamed 2026-10-01 from `PADDLE_CLIENT_TOKEN` / `PADDLE_PRICE_ID`, which were never set). Only the client token is `NEXT_PUBLIC_*`: it is inlined into the client bundle **at build time**, so it must be set before the build; the environment reaches the client in the checkout route's response. `PADDLE_API_KEY` and `PADDLE_WEBHOOK_SECRET` must never get a `NEXT_PUBLIC_` name. Vercel applies env changes only to new deployments, so set them and then redeploy. **Since 2026-10-01 they are checked when the app starts** (`src/lib/payments/paddle/env-check.ts`, called from `next.config.ts`): a missing var, or a prefix that doesn't match `PADDLE_ENV` (sandbox: `PADDLE_API_KEY` `pdl_sdbx_`, client token `test_`; production: `pdl_live_`, `live_`), fails the build and names the variable, never the value — the bad deployment never goes live. **Preview = sandbox values, Production = live values**, each with its own price id and its own webhook destination/secret; local dev reads sandbox values from `.env.local`. `.vercelignore` keeps every `.env*` file (except `.env.example`) out of the upload — the CLI ignores `.gitignore` and its own default list sends `.env`, which would let a Preview build fall back to whatever keys sit there. The checkout 503 / webhook 503 remain as a second guard. The webhook destination in Paddle is `https://sozlesmeai.com/api/paddle/webhook` with `transaction.completed`, `transaction.payment_failed`, `adjustment.created`, `adjustment.updated`.
- **The four previous-provider vars are dead since 2026-09-30** (`CREEM_MODE`, `CREEM_API_KEY`, `CREEM_WEBHOOK_SECRET`, `CREEM_PRODUCT_ID_CREDITS_5`): the payment provider was removed and no code reads them. They were set on `production` on 2026-09-26; remove them with `vercel env rm` — until that is done they are inert, not harmful.
- (Obsolete 2026-10-02: no env is checked at build any more.) **No env is read at build time** (verified) **except the Paddle check above**: every other read sits inside a function body, so a build with Paddle set succeeds with nothing else configured. Don't read a green build as a working app.
- **The public surface is verified against production by a suite, not by hand:** `E2E_BASE_URL=https://sozlesmeai.com npm run test:e2e` was 30/30 on 2026-09-24. **Still unverified on Vercel:** the PDF on serverless Chromium, and any auth flow that sends mail.

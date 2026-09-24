# Deploying to Vercel from this machine

The rules live in `CLAUDE.md` → "Deployment — Vercel". This file holds the local traps:
four of them are Windows-specific, and none is discoverable from the error message alone.

## `vercel` CLI cannot run here without a hostname shim

The computer is named `SeccatBuğra`. The CLI puts the hostname in an HTTP header and
undici cannot encode `ğ` as latin-1, so every invocation dies with
`Cannot convert argument to a ByteString … index 8 … value of 287` before any network call
that matters.

The fix is a shim that patches `os.hostname()` to an ASCII string — but **it has to arrive
through `NODE_OPTIONS`, not through an importing wrapper.** A wrapper that patches `os` and
then imports the CLI's entry point (`dist/vc.js`) does **not** work: the CLI re-execs into a
child process, and the child reads the real hostname again. What works is a one-line CJS
preload:

```bash
NODE_OPTIONS="--require /path/patch-hostname.cjs" npx vercel <cmd>
```

where the file is `require("os").hostname = () => "sozlesmeai-dev"`. `NODE_OPTIONS` is
inherited by the child, so the patch lands where the header is actually built. The
installed package is never modified.

**Needed for every invocation, not just login** — `whoami`, `env ls`, `deploy` all fail the
same way without it. The session itself persists (there is no `auth.json` in
`%APPDATA%/com.vercel.cli/Data`; the token lives elsewhere, and `whoami` answers
`orkeflow`).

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

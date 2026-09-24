# PDF render provider — runtime detail

The rules live in `CLAUDE.md` → "PDF render provider". This file holds the mechanism
behind them: what the two providers actually do at runtime, and which of it is
load-bearing. Read it before editing anything under `src/lib/pdf/provider/`,
`next.config.ts`'s tracing config, or the Chromium launch flags.

## `local` — one long-lived process

- **The warm browser and its semaphore live on `globalThis`.** `next dev` refreshes the
  module on every recompile, so a module-level browser handle would leak a Chromium tree
  per HMR round. The semaphore counter is stored alongside it for the same reason —
  moving only the browser would reset the limit after an HMR while old renders still held
  pages.
- **A rejected launch promise is never left in the cache.** If it were, one failed launch
  would fail *every* request for the life of the process. A `disconnected` listener clears
  the cache the same way, so a Chromium crash costs one request rather than becoming
  permanent.
- **No `SIGTERM`/`SIGINT` handler, deliberately.** Adding a listener for those signals in
  Node suppresses the default termination, which would break killing `next dev` with
  Ctrl+C. Puppeteer already registers its own `exit` cleanup, and `PDF_BROWSER_IDLE_MS`
  collects an idle browser.
- **Launch args:** `--disable-dev-shm-usage` always (a 64 MB `/dev/shm` is the classic
  small-server crash); `--no-sandbox` only when `PDF_CHROMIUM_NO_SANDBOX` is set, an
  escape hatch for running as root whose real fix is a non-root user. `executablePath` is
  **not** set — puppeteer's own `PUPPETEER_EXECUTABLE_PATH` / `PUPPETEER_CACHE_DIR`
  already do that, and a second name for one thing is a divergence waiting to happen.

## `serverless` — launch per request

- **It deliberately carries none of the warm-browser machinery.** Those pieces assume one
  long-lived process: on Vercel every invocation is its own sandbox, `PDF_MAX_CONCURRENCY`
  counts only within a process (10 scaled requests = 10 Chromiums that cannot see each
  other), and an `unref`'d timer in a frozen instance is not trustworthy.
- So the model is plainly **launch per request, close in `finally`** — ~3–5 s cold start,
  acceptable because a PDF is produced once per contract and the credit is consumed
  *after* the render, so a failure costs the user nothing.
- Of the `PDF_*` env vars only `PDF_RENDER_TIMEOUT_MS` is read there;
  `PDF_CHROMIUM_NO_SANDBOX` is meaningless because `chromium.args` already carries
  `--no-sandbox` permanently.
- **The footer font problem is solved by the package, not by the network.**
  `@sparticuz/chromium` ships Open Sans in `bin/fonts.tar.br`, covering Latin Extended-A
  (`ş ğ ı İ ö ü ç`), so the footer wordmark renders even though it is drawn outside the
  page and inherits none of the embedded faces. A runtime font download was rejected: a
  third-party CDN in the request path would fail a paid PDF on a network blip. The
  `chromium.font(url)` API **does not exist in 152**; extra faces would go in
  `/var/task/fonts` or `/tmp/fonts`. `setGraphicsMode = false` because nothing here uses
  canvas or WebGL.

## Bundling

- **`serverExternalPackages` lists `@sparticuz/chromium` and nothing else.**
  `puppeteer`/`puppeteer-core` are already in Next's auto-externalized list and restating
  them would only be a second source to drift — but `@sparticuz/chromium` is **not** in
  that list, and bundling it breaks its `__dirname`-relative `bin/` lookup.
- **Two runtime reads are invisible to the tracer**, which is why `next.config.ts` carries
  `outputFileTracingIncludes` for both: `fonts.ts` reads `.woff` files from
  `process.cwd()/node_modules` (the read throws a message naming that fix rather than a
  bare `ENOENT`), and Chromium's binaries live in `node_modules/@sparticuz/chromium/bin/*.br`
  as *data*, which the tracer does not follow because it follows `require`s. Without those
  entries the function ships without Chromium and every PDF is a 503.
- **There is no `vercel.json`, and don't add one for memory** — under Fluid Compute the
  platform sizes memory itself and a `memory` key is inert. Duration *does* need code, and
  that rule stays in `CLAUDE.md`: all six API routes export `maxDuration = 60`.

## Hosting a non-serverless target

A Linux host needs Chromium's shared libraries (`npx puppeteer browsers install chrome
--install-deps`, or libnss3/libgbm1/libatk-bridge2.0-0/libasound2) **and a Turkish-capable
default sans font**, because `buildContractFooterTemplate()` is rendered outside the page
and inherits none of the embedded faces. `PUPPETEER_CACHE_DIR` must be the same for the
user that installs and the user that runs the app.

## `npm run check:pdf`

The environment probe (`scripts/check-pdf.mjs`): plain Node, no app, no DB, no session, no
credit. Same launch flags, same font files, same interception rule, and it writes a PDF.
Run it first on a new server and first when a PDF 500s — it answers "does Chromium work
here at all" without the app. If it passes, read the route's log prefix instead, which
names the failing step (`render:` / `upload:` / `signed url:` / `document row:`).

It cannot import `local.ts` (TypeScript, the `@/` alias and `server-only` do not resolve in
plain Node), so **its launch flags are hand-kept in sync with the provider** — change one,
change the other.

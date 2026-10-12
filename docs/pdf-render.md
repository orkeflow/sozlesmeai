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
  (`ş ğ ı İ ö ü ç`), so the footer text (today only the page number) renders even though it is drawn outside the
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


---

_The sections below were moved verbatim from `CLAUDE.md` on 2026-09-29._

## PDF render provider

The render engine sits behind `src/lib/pdf/provider/`, mirroring `src/lib/ai/provider/` one-for-one (`PdfProvider` interface, `PDF_PROVIDER` env, unknown value throws rather than falling back). **Runtime mechanism — the warm browser, launch flags, the serverless model, the footer font, host dependencies — is in `docs/pdf-render.md`; read it before editing `provider/*` or the Chromium flags.**

- **The seam is `HTML → PDF`, not `sections → PDF`.** `buildContractHtml()` depends on next-intl's `getTranslations` and has to stay inside the app; a separate render service would also be handed HTML. So `render.ts` owns the document *and the page policy* (A4, the `PDF_MARGIN` constant — margins come from `page.pdf`, not body padding) and passes both to the provider.
- **Two providers, `local` and `serverless`** — one product in two runtimes. `remote` (a render service over HTTP) is unwritten and not announced in `.env`; it remains the stub this repo deletes rather than ships. There is **no fallback between them**: which renderer suits a host is a *configuration* question, not a runtime failure.
- **The registry loads lazily (`await import()`), and that is load-bearing for Vercel.** A static `import` of `local` pulls the whole `puppeteer` tree into the production bundle — code that never runs when `PDF_PROVIDER=serverless`, pushing against the 250 MB function limit. `getPdfProvider()` is therefore `async`; its only caller already was. `puppeteer` is a **devDependency**, `puppeteer-core` + `@sparticuz/chromium` the shipped ones.
- **The render page cannot make outbound requests.** `setRequestInterception` aborts everything that is not `data:`/`about:`/`blob:`. The document is self-contained (fonts base64) and interpolated text goes through `escapeHtml()`, so nothing should be requested anyway — this turns "should not" into "cannot", which matters because the body text is user- and AI-authored. `npm run check:pdf` verifies it by blocking a deliberate `<img src="http://…">` while the embedded fonts still land.
- **`busy`/`launch` answer 503 `unavailable`, everything else 500 `generic`** — a capacity or setup gap is not a code bug, and the credit has not been consumed yet, so the retry is free. The client keeps the distinction (`PdfErrorKind` in `draft-panel.tsx`), which also fixed the 402 case: "please try again" is never true at zero balance.
- **`next.config.ts` must keep `outputFileTracingIncludes` for the fonts *and* for `@sparticuz/chromium/bin`** — both are runtime reads the tracer cannot see, and without those entries the function ships without Chromium and every PDF is a 503. `serverExternalPackages` must keep `@sparticuz/chromium` (and only it).
- **Duration needs code:** all six API routes export `maxDuration = 60`; at the default limit `/draft` and the PDF render are both cut off mid-flight. Memory does not — don't add a `vercel.json` for it.
- **The version pin is not cosmetic.** `puppeteer-core@25.10` pins Chrome `152.0.7977.75`, so `@sparticuz/chromium` is held at `152.x`. Bumping one without the other is the first thing to check if `launch` starts failing.
- **`npm run check:pdf` is the environment probe and the first move when a PDF 500s** — plain Node, no app, no DB, no credit; it answers "does Chromium work here at all" without the app. If it passes, the route's log prefix names the failing step (`render:` / `upload:` / `signed url:` / `document row:`). Its launch flags are **hand-kept in sync** with the provider.
- **Downloading is one click, and `createSignedUrl(…, { download })` is what makes it work.** `handleDownloadPdf` (`contract-workspace.tsx`) clicks a hidden `<a href={url}>` as soon as the response lands; there is no "PDF oluştur" → "İndir" pair and `draft-panel.tsx` has no `pdfUrl` prop. The `download` option adds `Content-Disposition: attachment` and names the file after the contract, folded to ASCII by `pdfFileName()` because plain `filename=` cannot carry non-latin-1 ("Kira Sözleşmesi" → `kira-sozlesmesi-v3.pdf`). **It is load-bearing twice over**: without the `attachment` header the same-tab anchor navigates into Chromium's embedded viewer, so dropping it silently turns the download button back into a preview button. `window.open` is not used (called after an `await`, it meets the pop-up blocker) and no `download` attribute is set (the URL is cross-origin to Supabase, so the browser ignores it). **The URL is deliberately not cached in state:** a second click re-renders, free in credits under the `pdf:<contract_id>` key, whereas a kept URL dies after 300s and then downloads Supabase's error body instead of a PDF. The chain is render → Storage upload at a trigger-normalised `storage_path` → signed URL → `consume_credits`.

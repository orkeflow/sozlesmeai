# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Basic Working Rule
- **Follow the rules:** ALWAYS read the existing files before performing any operation.
- **Ask if you are unsure:** Never guess, stop the operation, or ask a question directly in the face of unclear or incomplete information. - **Do not make assumptions:** Do not guess code, file paths, or variables.

**This file holds the rules only.** The reasoning, history, measurements and incidents behind them were moved verbatim to `docs/` on 2026-09-29, under their original headings. Code comments cite `CLAUDE.md "<section>"`; if that section is not here, it is the same heading in:

| Section | Detail |
| --- | --- |
| End-to-end tests | `docs/testing-e2e.md` |
| i18n, Contract document model, Ready templates, Landing demo, Public pages, Server errors, Product principles | `docs/architecture.md` |
| AI interview engine, AI clause suggestions, LLM provider, Phase Plan | `docs/ai.md` |
| Billing model (incl. "Why $6.49"), Payments | `docs/billing.md` (+ `docs/open-items.md` for what the next provider must rebuild) |
| Email — Resend · Deployment — Vercel · PDF render provider · Brand | `docs/email-resend.md` · `docs/deploy-vercel.md` · `docs/pdf-render.md` · `docs/brand-assets.md` |
| Database security (incl. "Append-only audit tables") | `docs/supabase-ops.md` |
| SEO / GEO / AEO · Form requirements, Legal maintenance | `docs/seo/README.md` · `docs/legal/README.md` |
| Open items | `docs/open-items.md` |

**When you change a rule here, update its detail doc too, and vice versa.**

## Project

AI-powered **contract SaaS**: the user describes their needs in natural language, the system asks for missing information, generates an editable contract draft, converts it to PDF, and archives it.

- **`design.md`** — design system, binding. Section numbers (§1…§13) are cited everywhere; keep them.
- **`prd.md`** — **cut off in FR-08 (PDF)**. No written requirements for archiving, sharing, payment accounting, admin panel: **ask the user before assuming** in these areas.
- **`ai-contract-interview-engine.md`** (Turkish) — interview engine spec, cited as `spec §N` from code. **Never renumber or translate it.** Jurisdiction-agnostic; the Turkish-law procedure is `docs/legal/drafting-flow.md`.

## Commands

```bash
npm run dev # development server (Turbopack)
npm run build # production build + TypeScript check
npm run lint # ESLint (entire project)
npm run start # run compiled application

npm run check:i18n # tr/en message parity + ICU token parity
npm run check:templates # şablon maddelerinin yapısı: ilk madde parties, son madde final_provisions, tr/en paralel, {{token}} → tanımlı alan, yasak ifade yok
npm run check:pdf # Chromium bu makinede/sunucuda PDF basabiliyor mu (uygulamaya dokunmaz)
npm run check:seo # canlı sitede robots/sitemap/canonical/hreflang/noindex/JSON-LD (yalnızca GET)
npm run check:email # Resend anahtarı + alan adı doğrulaması (yalnızca GET, e-posta göndermez)

npm run test:e2e # Playwright: 38 uçtan uca test (kendi dev sunucusunu 3100'de kaldırır)
npm run test:e2e:ui # aynı paket, Playwright UI modunda
npm run test:e2e:report # son koşunun HTML raporu
E2E_BASE_URL=https://sozlesmeai.com npm run test:e2e # aynı paketi canlı siteye karşı koş

npm run export:icons # ikon üçlüsünü logo-mark.tsx'ten yeniden basar
npm run export:templates # şablonları + _oneriler'deki revizyon önerilerini okunur markdown'a basar

npx eslint src/components/landing/hero.tsx # single file
npx tsc --noEmit # type check only
```

Gates: `build` (types) + `check:i18n` + `check:templates` + `check:pdf` + `check:seo` + `test:e2e` (behaviour). ⚠️ **No gate reads an AI tool schema** — a new or edited tool schema is unproven until one real call has gone out with it (`/turn`, `/review`, `/suggest` are still unproven).

**E2E:** anonymous surface only — no logged-in test in `tests/e2e/` (signup leaves rows in append-only tables on the live DB). Selectors come from `messages/tr.json` visible text, not CSS classes (exception: `.contract-desk`, asserted via `innerText()`). Dev server on **3100**, not 3000. `global-setup.ts` warming is load-bearing — don't replace it with `retries`. Provider-spending live specs live in gitignored `scratch/`.

## Architecture

**Next.js 16.3.4 + React 19 + TypeScript + Tailwind v4 + shadcn/ui (Radix) + next-intl.** Next 16 differs from training data — read `node_modules/next/dist/docs/` before writing code.

- `middleware.ts` is now **`src/proxy.ts`** (export `proxy` or default).
- **`params` is a Promise** — `const { locale } = await params`.
- `PageProps<'/[locale]'>` / `LayoutProps<...>` are global helpers; don't write your own props interface. `next/root-params` reads locale in Server Components (not in Route Handlers).

```
src/app/[locale]/                    # root layout (html/body), all routes under
src/app/[locale]/style-guide/        # internal design reference, non-i18n
src/components/landing/              # landing sections, one component each
src/components/ui/                   # primitives per design.md §10
src/i18n/                            # routing, navigation, request config
src/proxy.ts                         # locale detection
src/lib/contracts/templates/         # template registry (data, not components)
src/components/templates/            # gallery, fill-in form, live preview
src/lib/contracts/document-model.ts  # one document model for preview AND PDF
src/lib/contracts/form-requirement.ts# form-requirement kinds (mirror of a CHECK)
src/lib/contracts/interview/         # interview engine core — pure
src/lib/ai/                          # interview-tool/-turn/-prompts, draft-tool, suggest-tool, provider/
src/lib/payments/                    # Paddle config/webhook/API, consent policy version
src/lib/email/                       # Resend
supabase/templates/                  # auth email templates (pasted into dashboard by hand)
messages/{tr,en}.json                # ALL visible text
```

### i18n
- `tr` (default) and `en`, configured only in `src/i18n/routing.ts`.
- **No visible string in a component** — all in `messages/*.json` (exception: `/style-guide`). Adding text means **both files**.
- In-app links: `Link`/`redirect`/`useRouter` from `@/i18n/navigation`, never `next/link`.
- `tr.json` is the type schema (`global.d.ts`); `check:i18n` covers cross-locale key and `{arg}`/`<tag>` parity. Key-carrying values are typed in `src/lib/i18n-keys.ts`.
- Store **full key paths** in arrays (`"plans.starter.features.f1"`), not leaves.
- Type stored keys against a **namespace** (`useTranslations<"dashboard.templates">`), never the root union (TS2590).
- The hand-written `Translate` type (`templates/labels.ts`) disables per-key argument checks: only call no-argument keys through it; use `t.raw()` for a pattern.
- `tsc` says a key is missing but it exists → `rm tsconfig.tsbuildinfo` and re-run. `MISSING_MESSAGE` / `ReferenceError` right after an edit under `next dev` → restart before believing it.
- `[locale]` is a single segment; unmatched deep paths go to `src/app/global-not-found.tsx`.

### Contract document model
- Preview (`contract-document.tsx`) and PDF (`src/lib/pdf/contract-html.ts`) share `document-model.ts` — pure, no React, no `server-only`. Never change one consumer's structure alone.
- `isPreamble()` matches index 0 only. `partyLabels()` returns empty below two roles (caller falls back to i18n).
- A4 geometry lives only here; zoom is screen-only. PDF margins come from `page.pdf({ margin })`, not body padding.
- Don't read `pages` directly — use `visiblePages` (stale-index crash).
- PDF is locale-aware: locale travels in the POST body (`hasLocale`-validated), not `getLocale()` or `profiles.locale`. Dates via `formatDocumentDate()`. `buildContractFooterTemplate()` takes no locale.

### Ready templates
- `/contracts/new` is the entry point; `/templates` redirects there. Four templates (`nda`, `rental`, `employment`, `service`) as **data** with `{{field}}` placeholders; content is per-locale in TS, not in `messages/`.
- **First article `parties`** (`Role: {{...}}` lines), **last `final_provisions`**. **Never** a venue (yetkili mahkeme) clause or an "authorised to represent" declaration.
- Adding an article = appending its key to `contract_types.section_keys` in a migration.
- `renderTemplateSections()` stays pure; labels are passed in. Required-but-empty → `[<label> girilmedi]`, never invented.
- `createFromTemplateAction` has no `can_afford` gate; a failed version write leaves the contract row.
- Landing reads templates from the registry (`getActiveTemplates()`) — never hand-write the list; cards are not links. Retiring/adding a template is also a copy edit (`hero.description`, `faq.items.types.answer`, both locales).
- Adding a landing section shifts design.md §6 numbering — move every `design.md §6.x` comment (and `globals.css`) with it.

### Landing demo (`demo-section.tsx`, design.md §6.5)
- The AI path is **scripted** (cost); question order/readiness/lock come from the real engine. Nothing persisted, nothing fetched.
- Scenarios must seed every `recommended` field so the engine completes at 100%; adding a registry field means revisiting the seeds.
- `watermark` is preview-only — never in `src/lib/pdf/*`, never on the live interview screen.
- Both panels are `next/dynamic` with `ssr: false`. One red: "Taslağı oluştur".

### SEO / GEO / AEO
- `robots.ts` / `sitemap.ts` sit at `src/app/`, never under `[locale]`; sitemap URLs absolute.
- `alternates` per page via `localeAlternates()`, **never in the root layout**. New public route = one edit to `INDEXABLE_ROUTES` (`src/lib/seo/alternates.ts`).
- `/s/[token]` and the `(app)`/`(auth)`/`(admin)` groups need both `noindex` and `Disallow`.
- Canonical uses `siteOrigin()`, never `getBaseUrl()`.
- Structured data writes no new sentences — only message-file text; price parsed from the on-screen label.
- `meta.*` is metadata-only; separate `metaTitle` where `title` is an `<h1>`.
- **No guides, blog or any page giving legal information** — removed 2026-10-01 (owner), not to be reintroduced. Product copy says "template-based, AI-assisted document editor"; on the landing "hukuk" appears only in the footer line `footer.disclaimer`. The daily SEO routine may only open `seo/daily-*` PRs.
- Banned: legal-guarantee wording, targeting **dilekçe** or **e-imza**, price figures, edits to `/terms`, `/privacy`, `/about` facts.

### Public pages — `(site)` group
- `/about`, `/terms`, `/privacy`, `/refunds`, `/acceptable-use`, `/contact` and `/llms.txt` make factual claims: changing what the product does is a copy edit there too (esp. the `/llms.txt` "Ne YAPMAZ" list).
- The refund policy is its own page (`/refunds`, `legal.refunds`); the Terms `refunds` article only points to it and keeps the `#refunds` anchor.
- `legal.entity.*` is the single fill-in point for seller identity; `legalName` stays empty until a company exists — until then the individual seller is `ownerName`. Prose that names the seller uses `{ownerName}` / `{tradeName}` (supplied by `LegalDocument`), never a typed-in name.
- No prices, team/"we", lawyer-review mention or future tense on these pages. No page speaks of credits or a balance: a payment is "one contract's first PDF" (owner's decision 2026-09-30). No response-time claim on `/contact`.
- `/refunds` is the owner's 2026-09-30 text, read by `/lawyer`: its own "last updated" line (`legal.refunds.lastUpdated`) replaces the shared effective-date line and article 3 cites articles 4 and 7 **by number** — reordering `REFUNDS_ARTICLES` means rewriting that sentence. `/about` ends with a "who operates" section naming `{ownerName}`.
- About/Contact are footer-only (navbar is four landing sections). A link with no page behind it is not added.
- `TS2307 … .next/types` after moving a route is stale generated types, not a broken import.

### AI interview engine
- "Start from scratch" opens a structured interview; the **engine picks the field, the LLM only extracts facts and phrases the question**. Target validated after merge (`resolveAskedTarget()`); invalid → engine's fallback sentence.
- First turn runs in `createContractAction` before redirect (`maxDuration = 60` on the page). Don't seed-and-autofire from the client.
- Readiness/missing fields are **derived, never persisted**. Draft gate is server-side: `requiredComplete` or `capped` or quota exhausted — never the model's `readiness.ready`.
- Contradictions: `clarify` kind, asked once (`clarified`), doesn't spend a question.
- Concurrency: optimistic `revision` → 409 `stale_state`. No row lock.
- Screen mode derives from whether a `contract_versions` row exists.
- `generateDraft` must **not** call `router.refresh()`. No "Kaydet" button. `lg:flex-none` on the left column is load-bearing.
- An optional sub-feature must never take down its screen (`getContractInterview` returns `null` on error). Apply to anything added to that `Promise.all`.
- Adding a contract type code = adding an `InterviewField` set (`REGISTRY`, tsc-enforced).

### Form requirements & legal layer
- `contract_types.form_requirement` is policy stored as **data** (migration, not deploy); TS mirrors the value set only.
- Four form-bound codes have **no template**, ever. Warnings are factual, never guarantees; `written_mandatory` copy stays conditional.
- Three surfaces only: workbench alert, one sentence on the disclaimer line (preview + PDF), `ConfirmDialog` via `requiresExternalForm()` (a type predicate — keep it).
- Legal edits go through `/lawyer` (`.claude/agents/contract-lawyer.md`, notebook `docs/legal/`). **A correct clause > no clause > a clause contradicting a mandatory provision.** Nothing is cited in shipped text unless `statutes.md` marks it `verified`. Audit output is a proposal file in `Hazır Şablonlar/_oneriler/`. The agent never applies migrations or deploys.

### AI clause suggestions
- Not persisted; accepting writes a version via `applySuggestionAction`, which re-reads sections server-side. `status` always `draft`, `lastEditedBy` always `ai`; `rationale` not accepted.
- Every suggestion carries `missing` (FR-04). No new primary button. `.contract-suggestions` is in the print-hide list. System prompt takes the contract's locale.

### LLM provider
- **Anthropic only**, via `getLlmProvider(task)`; routes never import `@anthropic-ai/sdk`. `task` union == `llm_usage.operation` — widen both or neither.
- Models: sonnet for `turn`/`interview`/`suggest`, opus for `review`/`draft`. Env override `ANTHROPIC_MODEL_<TASK>` → `ANTHROPIC_MODEL`; unknown model throws. `effort` is not env-overridable. Client is lazy.
- `createMessage` sends `disable_parallel_tool_use: true`; `streamTurn` sends no `tool_choice`.
- **Strict tool schemas:** every property required, `additionalProperties: false`, no `minItems`/`maxItems`/numeric bounds, nullable enum = `enum` with `null` inside and **no** `type`, optional = `["string","null"]`, no free-form objects (`{ field, valueJson }` arrays). **Max four `cache_control` blocks.** The prompt must carry the field-id vocabulary.
- Caching: static blocks first, volatile block **last** (`interview-prompts.ts`). `draft-tool.ts` sends no `cacheable`.
- `recordLlmUsage()` writes one row per call, never throws, writes nothing without usage. Don't edit applied migration comments.

### PDF
- Headless **Chromium**, never a JS PDF library (dotless-ı bug). Read `docs/pdf-render.md` before editing `provider/*` or Chromium flags.
- Seam is HTML → PDF. Providers `local`/`serverless`, no fallback, registry loaded lazily (`await import()`). `puppeteer` is a devDependency.
- Render page blocks all non-`data:/about:/blob:` requests; interpolate through `escapeHtml()`.
- Keep `outputFileTracingIncludes` (fonts + `@sparticuz/chromium/bin`) and `serverExternalPackages`. All API routes export `maxDuration = 60`. `puppeteer-core` and `@sparticuz/chromium` versions move together.
- `busy`/`launch` → 503, else 500. Download relies on `createSignedUrl(…, { download })` (`attachment`); don't cache the URL, don't use `window.open`.

### Server errors — `hata.md`
- No monitoring. Dev-only `hata.md` via `onRequestError` + `logAppError` (use it instead of `console.error` in swallowed catches). Error pages must not claim "our team has been notified".

## Deployment — Vercel
- Production `https://sozlesmeai.com`, project `sozlesmeai` on team `orke-flow`. **No Git integration** — `vercel deploy --prod` is manual.
- ⚠️ Read `docs/deploy-vercel.md` before any `vercel` command (the CLI needs a `NODE_OPTIONS` shim here).
- ⚠️ `NEXT_PUBLIC_SITE_URL=https://sozlesmeai.com` is build-time; set before build. Env values are `sensitive` and unreadable — overwrite, then measure with `check:seo`.
- A green build is not a working app (only the Paddle env is checked at build). An alias 404 → check the project/team still exists.

## Design guidelines (non-negotiable)

- **Red is an indicator of action and importance, not decoration.** 60% light neutral / 25% dark / 10% gray / **5% red**. Never multiple red CTAs at once.
- **One primary action per screen.**
- **Forbidden:** purple-blue neon "AI" palette, gradients, neon glow, glass, toy-rounded cards, robot/brain/magic-wand imagery, decorative 3D.
- Border over shadow; single `shadow-card`; radius 8–12 px (`--radius: 10px`), 16–20 px only in large marketing areas. `lucide-react` line icons, same stroke.
- No legal-guarantee or "error-free contract" wording.
- Finish a screen → walk **design.md §12** QA list.
- **Dark surfaces are NOT dark mode:** `ink-950`/`ink-900` brand surfaces use plain utilities, never `dark:`. **Don't delete** `@custom-variant dark (&:is(.dark *))` in `globals.css`. `stone` palette is cleared on purpose.
- **Brand:** `SözleşmeAI` in both locales via `nav.brand`. Hardcoded copies: `src/lib/ai/prompts.ts`, `buildContractFooterTemplate()`, `src/lib/email/layout.ts`, `supabase/templates/*.html` — a rename touches all plus `legal.entity.tradeName` and the artwork. Browser icons are generated (`export:icons`), never hand-edited; no `icons` metadata field. Read `docs/brand-assets.md` first.

## Billing model
- No subscription, no credits, no balance (removed 2026-09-30, `20260930120000_remove_credits_paddle_payments.sql`). Drafting, editing, previewing and every AI operation are free; **a contract's first PDF is paid** through Paddle ($6.49); later PDFs of the same contract are free.
- "Paid" = a `contract_payments` row with `status = 'paid'` for the contract. The PDF route answers **402 `payment_required`** without one; nothing is charged inside the PDF route. A refund/chargeback turns the row `refunded` and the free-PDF right closes.
- **The five AI routes have no payment gate.** Per-contract limits are data (`operation_limits.per_contract_limit`), gated by `contract_operation_quota` before provider calls; counted from `contract_operation_runs` (append-only, written only by `record_contract_operation`, and inside `create_contract_version`), not `llm_usage`. An unknown operation is refused.
- Price lives in one place: `pricing.tier.price` (both locales). The TRY line derives from the label. The Paddle price (`PADDLE_PRICE_ID_PDF`) is the only other copy allowed; it has no sync probe yet. Token prices only in `src/lib/billing/rates.ts`.
- `billing-exempt.ts` ≠ `isPlatformAdmin()`. Exemption covers **only the PDF** (no 402, no payment row); never exempt the quota counter rows.
- `/admin` shows API cost only; revenue is never derived from our tables (`contract_payments` carries no amount). Nothing there throws (`—` on failure).

## Payments — Paddle (wired 2026-09-30, keys pending)
- Paddle is merchant of record. Code: `src/lib/payments/paddle/*` (no SDK; Paddle.js from Paddle's CDN), `POST /api/contracts/[id]/checkout`, `POST /api/paddle/webhook`. Env: `PADDLE_ENV` (exactly `sandbox` or `production`), `PADDLE_API_KEY`, `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` (the only public one — inlined at build, set before building), `PADDLE_PRICE_ID_PDF`, `PADDLE_WEBHOOK_SECRET`. The API key and webhook secret never get a `NEXT_PUBLIC_` name. **Fail fast (2026-10-01):** `next.config.ts` calls `assertPaddleEnv()` (`env-check.ts`) — a missing var, or a key whose prefix doesn't match `PADDLE_ENV` (sandbox: `pdl_sdbx_` / `test_`; production: `pdl_live_` / `live_`), stops dev/build/start and names the variable, never the value. Local `.env.local` and Vercel Preview = sandbox, Production = live. Checkout 503 → `pdf.errorPaymentUnavailable` stays as a second guard.
- Flow: PDF 402 → `PaymentConsent` (mandatory checkbox **directly above** the pay button, unticked each time, button disabled until ticked, "preview free" note beside it) → `handleProceedToPayment` (the one place a checkout opens) → checkout route **records the consent** (`record_pdf_consent`: user, contract, time, `PDF_CONSENT_POLICY_VERSION`) and **creates the transaction server-side** with `custom_data` (contract, consent, user, locale) → Paddle.js opens that transaction id (+ `customer.email`, `settings.locale`) → webhook writes the payment and binds the transaction id to the consent → client retries the PDF.
- The checkout route refuses without `consent: true` + the current policy version (400) and when the contract is already paid (409). Changing the consent text or refund policy in substance = bump `PDF_CONSENT_POLICY_VERSION` (`src/lib/payments/consent.ts`).
- Webhook rules: requests from outside Paddle's IP list are 403 before the body is read — the list is fetched from `<api base>/ips` (`ip-allowlist.ts`, 1 h cache, never hard-coded; unreachable with no cached list → 503); **only a signature-verified webhook writes or revokes a payment** (raw body, `Paddle-Signature` `ts:body` HMAC, `timingSafeEqual`, 5-min window; bad/missing signature → 401); the payment is tied to the contract only if the transaction contains `PADDLE_PRICE_ID_PDF`; idempotency = `event_id` (`paddle_webhook_events`, written only after successful handling) in front of Paddle's transaction id (unique); money taken but not written → 5xx so Paddle retries; approved full refunds and chargebacks revoke, partial refunds only log; `transaction.payment_failed` only logs; unknown events 200.
- `service_role` call sites: `s/[token]` and the webhook (four `SECURITY DEFINER` RPCs granted to `service_role` only — two payment, two webhook-event — Assertion 9). Card details are never stored (`plans.p6`, `processors.r5`).
- Legal copy names Paddle as merchant of record (Terms `plans.p6`, `/refunds`, Privacy `processors.r5`); the provider's name in visible text lives only in `messages/*.json`. A change of provider, or of who takes the withdrawal consent, is a `/lawyer` edit to those places together.

## Email — Resend
- Auth mail: Supabase SMTP via Resend, templates `supabase/templates/*.html` pasted into the Supabase dashboard. App mail: `src/lib/email/` REST, no SDK, `EmailConfigError` when unset. Sender `EMAIL_FROM` = `destek@sozlesmeai.com`.
- **App mail bodies live in Resend Templates (dashboard = source of truth, since 2026-09-29).** Code sends only alias + variables + subject; aliases/variables are the one list in `resend-templates.ts`. No conditionals or locales in Resend → one template per locale, `share-note-*` separate. Variables print raw: escape user text in `templates.ts`. Subjects stay in `messages/*.json` `email.*.subject`. `seed:email-templates` only creates missing aliases (never overwrites the dashboard). `layout.ts` is seed-only now. Max one red button, one image (header logo). Links via `siteOrigin()`.
- Payment email (sent by the Paddle webhook after the payment row is written, Resend idempotency `pdf-ready:<transaction id>`) never throws or changes the webhook status. Contact form: no auto-reply. Send quotas in DB (`claim_email_send`). Setup: `docs/email-resend.md`.

## Product principles
- AI output is never shown as final; draft/review/approved are visually distinct; everything is editable.
- Unknown information is never fabricated (FR-04). The consistency check is not legal advice (FR-07).
- **Cancelled, not deferred** (never "coming soon"): e-signature/signing flows, petitions (dilekçe). The wet-ink signature block in the document stays.
- Deferred: advanced client portal (not in primary nav).
- A nav item with nothing behind it is deleted, not stubbed.

## Database security
- Supabase via `supabase-js` only. **Writing a migration ≠ applying it**: apply, then re-run `supabase/checks/security_assertions.sql`.
- Live project **`oiwhiabqcfjelawnuivc`**. ⚠️ Read `docs/supabase-ops.md` before applying anything: never push to `yfqhtoyhfwxxyaihlnnu`; via MCP use `execute_sql` + a hand-written `schema_migrations` row, **never bare `apply_migration`**.
- RLS on every `public` table; never inline a policy that queries its own table — add a `private.*` SECURITY DEFINER helper.
- `src/lib/supabase/types.ts` is hand-annotated: regenerate, **diff, apply only real differences**.
- `service_role` only in `src/lib/supabase/admin.ts`, two justified call sites (`s/[token]`, `api/paddle/webhook`); ESLint enforces it.
- `contract_operation_runs`, `workspace_activity`, `admin_audit_log` are append-only; if triggers are ever disabled, re-enable in the same transaction and prove with `delete … where false`.
- `contract_versions` only via `create_contract_version`. Don't name a column after a function's OUT parameter (42702).
- Postgres errors reach clients only through `src/lib/db/errors.ts` / `safe.ts`; extend `MESSAGE_ALLOWLIST` for new labels. Validate at the boundary with `src/lib/db/schemas.ts`.

## Open items

Full list: **`docs/open-items.md`**. Launch blockers: the `rental` template's `deposit` (TBK 342) and `term` (TBK 347/1) clauses are wrong; `legal.entity.address` is empty (KVKK art. 10) — hidden on the owner's decision 2026-09-29; Paddle is wired but its keys and webhook are not set, so PDF purchase stays closed until they are (2026-09-30).

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Basic Working Rule
- **Follow the rules:** ALWAYS read the existing files before performing any operation.
- **Ask if you are unsure:** Never guess, stop the operation, or ask a question directly in the face of unclear or incomplete information. - **Do not make assumptions:** Do not guess code, file paths, or variables.

**This file holds the rules only.** The reasoning, history, measurements and incidents behind them live in `docs/`, under the same headings. Code comments cite `CLAUDE.md "<section>"`; if that section is not here, it is the same heading in:

| Section | Detail |
| --- | --- |
| End-to-end tests | `docs/testing-e2e.md` |
| i18n, Contract document model, Ready templates, Landing demo, Public pages, Server errors, Product principles | `docs/architecture.md` |
| AI interview engine, AI clause suggestions, LLM provider, Phase Plan | `docs/ai.md` |
| Billing model, Payments | `docs/billing.md` (+ `docs/open-items.md` for what the next provider must rebuild) |
| Email — Google · Deployment — Vercel · PDF render provider · Brand | `docs/email-google.md` · `docs/deploy-vercel.md` · `docs/pdf-render.md` · `docs/brand-assets.md` |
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

npm run check:i18n # tr message keys + ICU token consistency (single locale)
npm run check:templates # şablon maddelerinin yapısı: ilk madde parties, son madde final_provisions, {{token}} → tanımlı alan, yasak ifade yok
npm run check:pdf # Chromium bu makinede/sunucuda PDF basabiliyor mu (uygulamaya dokunmaz)
npm run check:seo # canlı sitede robots/sitemap/canonical/hreflang/noindex/JSON-LD (yalnızca GET)
npm run check:email # Gmail API yenileme token'ı + MX/SPF/DKIM/DMARC (e-posta göndermez; --send-test <adres> yalnızca istenirse)
node scripts/google-oauth-token.mjs # destek@ ile bir kez Google izni → GOOGLE_OAUTH_REFRESH_TOKEN .env'ye (token basılmaz)
npm run check:payments # Lemon Squeezy: mağaza TRY mi, hak varyantı = PRICE_PDF_TRY mi, (varsa) abonelik varyantı/indirim kodu, webhook olayları (yalnızca GET)
npm run check:statutes # mevzuat izleme: izlenen maddeler mevzuat.gov.tr'de değişti mi + son 8 günün Resmî Gazete'si (yalnızca GET; çıkış 1 = kapsam eksik, 2 = okunacak bulgu)
npm run mail:statutes -- --dry-run # aynı kontrolün haftalık e-posta özeti (Railway, pazartesi 07:30); --dry-run olmadan destek@'e GERÇEK posta atar

npm run test:e2e # Playwright: 59 uçtan uca test, 13 dosya (kendi dev sunucusunu 3100'de kaldırır)
npm run test:e2e:ui # aynı paket, Playwright UI modunda
npm run test:e2e:report # son koşunun HTML raporu
E2E_BASE_URL=https://sozlesmeai.com npm run test:e2e # aynı paketi canlı siteye karşı koş

npm run export:icons # ikon üçlüsünü logo-mark.tsx'ten yeniden basar
npm run export:brand # logo dosyaları (SVG/şeffaf PNG, açık/koyu, sloganlı/slogansız) + e-posta logosu + filigran + Instagram görseli
npm run export:templates # şablonları + _oneriler'deki revizyon önerilerini okunur markdown'a basar
npm run create:admin -- --email <e-posta> # platform admin hesabı (service-role, GoTrue Admin API)
npm run close:account -- --email <e-posta> --dry-run # hesap kapatma talebi (KVKK m. 13); runbook docs/account-closure.md

npx eslint src/components/landing/hero.tsx # single file
npx tsc --noEmit # type check only
```

Gates: `build` (types) + `check:i18n` + `check:templates` + `check:pdf` + `check:seo` + `test:e2e` (behaviour). ⚠️ **No gate reads an AI tool schema** — a new or edited tool schema is unproven until one real call has gone out with it (`/turn` is still unproven).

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
src/lib/billing/price.ts             # customer prices (right unit price, subscription) — the only copy
src/lib/payments/                    # Lemon Squeezy (lemonsqueezy/) + consent policy version
src/lib/email/                       # Gmail API (OAuth refresh token), layout + templates
supabase/templates/                  # auth email templates (pasted into dashboard by hand)
messages/tr.json                     # ALL visible text
```

### i18n
- **Turkish only (`tr`), configured only in `src/i18n/routing.ts`.** `src/proxy.ts` 308-redirects `/en/*` and unprefixed public paths (`/about`) to `/tr/*`. Adding a language back = routing + a messages file + every `Record<AppLocale, …>` (tsc lists them) + templates + `email.*` copy in the new messages file.
- **No visible string in a component** — all in `messages/*.json` (exception: `/style-guide`). Adding text means `messages/tr.json`.
- In-app links: `Link`/`redirect`/`useRouter` from `@/i18n/navigation`, never `next/link`.
- `tr.json` is the type schema (`global.d.ts`); `check:i18n` covers cross-locale key and `{arg}`/`<tag>` parity. Key-carrying values are typed in `src/lib/i18n-keys.ts`.
- Store **full key paths** in arrays (`"legal.privacy.summary.i1"`), not leaves.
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
- In `createFromTemplateAction`, a failed version write leaves the contract row.
- Landing reads templates from the registry (`getActiveTemplates()`) — never hand-write the list; cards are not links. Retiring/adding a template is also a copy edit (`hero.description`, `faq.items.types.answer`).
- Adding a landing section shifts design.md §6 numbering — move every `design.md §6.x` comment (and `globals.css`) with it.

### Landing demo (`demo-section.tsx`, design.md §6.5)
- A **sample contract showcase**: pick a type, see the filled-in A4 document. No questions, no form, no AI call; nothing persisted, nothing fetched.
- Documents come from the template registry; sample values live in `src/lib/demo/template-samples.ts`. A new template or a new required field needs sample values there, otherwise the sample prints `[… girilmedi]`.
- `watermark` is preview-only — never in `src/lib/pdf/*`, never on the live interview screen.
- The panel is `next/dynamic` with `ssr: false`. No red in the section. Guides link to `/?demo=<template>#demo`; keep both the param and the anchor.

### SEO / GEO / AEO
- `robots.ts` / `sitemap.ts` sit at `src/app/`, never under `[locale]`; sitemap URLs absolute.
- `alternates` per page via `localeAlternates()`, **never in the root layout**. New public route = one edit to `INDEXABLE_ROUTES` (`src/lib/seo/alternates.ts`).
- `/s/[token]` and the `(app)`/`(auth)`/`(admin)` groups need both `noindex` and `Disallow`.
- Canonical uses `siteOrigin()`, never `getBaseUrl()`.
- Structured data writes no new sentences — only message-file text; price parsed from the on-screen label.
- `meta.*` is metadata-only; separate `metaTitle` where `title` is an `<h1>`.
- **No blog and no page giving legal information.** `/guides` are product preparation guides only (`src/lib/seo/product-guides.ts`, `productGuides.*`, authorized 2026-10-09): template fields, examples, workflow. Product copy says "template-based, AI-assisted document editor"; on the landing "hukuk" appears only in the footer line `footer.disclaimer`. The daily SEO routine may only open `seo/daily-*` PRs.
- Banned: legal-guarantee wording, targeting **dilekçe** or **e-imza**, price figures, edits to `/terms`, `/privacy`, `/about` facts.

### Public pages — `(site)` group
- `/about`, `/terms`, `/privacy`, `/refunds`, `/acceptable-use`, `/contact` and `/llms.txt` make factual claims: changing what the product does is a copy edit there too (esp. the `/llms.txt` "Ne YAPMAZ" list).
- The refund policy is its own page (`/refunds`, `legal.refunds`); the Terms `refunds` article only points to it and keeps the `#refunds` anchor.
- `legal.entity.*` is the single fill-in point for seller identity; `legalName` stays empty until a company exists — until then the individual seller is `ownerName`. Prose that names the seller uses `{ownerName}` / `{tradeName}` (supplied by `LegalDocument`), never a typed-in name.
- No prices, team/"we", lawyer-review mention or future tense on these pages. No page speaks of credits or "kontör": the unit is "sözleşme hakkı" (one right = one contract's first PDF) or the Aylık Sınırsız subscription (owner's decision 2026-10-14, replacing 2026-09-30). No response-time claim on `/contact`.
- Retention/deletion is stated in four places that move together: Privacy `retention` (a `dl` table), the Settings card (`dashboard.pages.settings.data.*`), `auth.signup.retentionNote`, Terms `termination.p3`. Today's truth only (no in-app account/contract deletion; closure by request, run by the operator with `npm run close:account`, `docs/account-closure.md`). The periods are the owner's 2026-10-13 decision, enforced monthly by `private.purge_expired_records` (`20261013120000`). A period in the text and in the migration header move together, never one without the other. No other invented period, and never an absolute "silinmez" (KVKK 4/2-d, 7/1). A change goes through `/lawyer` and `docs/privacy-retention-ux.md`. The Privacy signup checkbox says "okudum ve anladım", never "kabul ediyorum" (KVKK Board decision 2026/347). In-app trust badges (`dataTrust.*`, `DataTrustNote`, Privacy "Kısaca" box) make only the claims listed in `docs/trust-claims.md`, each with its check. No "zero log" claim.
- `/refunds` is the owner's 2026-09-30 text, rewritten for rights and the subscription on 2026-10-14 and read by `/lawyer`. Its own "last updated" line (`legal.refunds.lastUpdated`) replaces the shared effective-date line. Articles cite each other by title, **never by number**, so `REFUNDS_ARTICLES` can be reordered. `/about` ends with a "who operates" section naming `{ownerName}`.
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
- **Legislation watch** (`npm run check:statutes`, `docs/legal/watchlist.json`, weekly Railway job mailing the result to `destek@` with `npm run mail:statutes`; no Monday mail = the job is broken): detection is automatic, applying a change is not. Findings are read with `/lawyer watch`, which may only open `legal/watch-*` PRs; it never edits templates/messages/prompts, never runs `--update-snapshots`, never deploys. A `changed <date>` row in `statutes.md` is not cited until re-verified; a snapshot moves only in the commit that re-verifies its row.

### AI clause suggestions
- Not persisted; accepting writes a version via `applySuggestionAction`, which re-reads sections server-side. `status` always `draft`, `lastEditedBy` always `ai`; `rationale` not accepted.
- Every suggestion carries `missing` (FR-04). No new primary button. `.contract-suggestions` is in the print-hide list. System prompt takes the contract's locale.
- "AI ile onar" on a finding = `/suggest` with `findingId` (`contract_findings.id`): the finding is read server-side and is written only by `replace_contract_findings` (no direct client write since `20261010120000`); its `detail` goes in a tagged user message, never the system prompt; it must belong to the latest version (else 409 `stale_findings`), yields at most one `revise_clause` for its own section, counts against `ai_suggest`. `empty_critical_field` and section-less findings get no button. A fixed finding stays listed until the check is re-run.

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
- Production `https://sozlesmeai.com`, project `sozlesmeai` on team `orke-flow`. ⚠️ **Git integration is on: a merge or push to `main` deploys to production automatically**; pushing any other branch builds a Preview only. Finish the pre-deploy checks (env, migrations, `messages/tr.json` legal text) **before** merging. `vercel deploy --prod` still works by hand.
- ⚠️ Read `docs/deploy-vercel.md` before any `vercel` command (Git Bash path trap, `vercel link` `.gitignore` damage; the `NODE_OPTIONS` hostname shim, still needed on 56.5.0 whenever the CLI renews its session).
- ⚠️ `NEXT_PUBLIC_SITE_URL=https://sozlesmeai.com` is build-time; set before build. Env values are `sensitive` and unreadable — overwrite, then measure with `check:seo`.
- A green build is not a working app (no env is checked at build any more). An alias 404 → check the project/team still exists.

## Design guidelines (non-negotiable)

- **Red is an indicator of action and importance, not decoration.** 60% light neutral / 25% dark / 10% gray / **5% red**. Never multiple red CTAs at once.
- **One primary action per screen.**
- **Forbidden:** purple-blue neon "AI" palette, gradients, neon glow, glass, toy-rounded cards, robot/brain/magic-wand imagery, decorative 3D.
- Border over shadow; single `shadow-card`; radius 8–12 px (`--radius: 10px`), 16–20 px only in large marketing areas. `lucide-react` line icons, same stroke.
- No legal-guarantee or "error-free contract" wording.
- Finish a screen → walk **design.md §12** QA list.
- **Dark surfaces are NOT dark mode:** `ink-950`/`ink-900` brand surfaces use plain utilities, never `dark:`. **Don't delete** `@custom-variant dark (&:is(.dark *))` in `globals.css`. `stone` palette is cleared on purpose.
- **Brand:** `SözleşmeAI` via `nav.brand`. Hardcoded copies: `src/lib/ai/prompts.ts`, `src/lib/email/layout.ts`, `supabase/templates/*.html` — a rename touches all plus `legal.entity.tradeName` and the artwork. `BrandLockup` is the only on-screen logo; "AI" is `brand-ai` `#DC2626` (logo only). Browser icons (`export:icons`) and logo files (`export:brand`, text outlined) are generated, never hand-edited; no `icons` metadata field. Read `docs/brand-assets.md` first.

## Billing model
- **Two ways to pay (owner's decision 2026-10-14, migration `20261015120000`, applied 2026-10-16; `docs/billing.md`):**
  - **Sözleşme hakkı.** Bought in any quantity (1–100) at `PRICE_PDF_TRY` each (299 ₺, KDV dahil). One right is spent at a contract's **first PDF** (never at creation). Rights never expire.
  - **Aylık Sınırsız.** A subscription: while it is active, first PDFs unlock with no right spent, and a contract stays unlocked after the subscription ends. Prices are set in `price.ts`, but `SUBSCRIPTION_LAUNCH_READY` is true on `feat/subscription-launch`, temporarily deployed with test-mode credentials (2026-10-17); the Production build guard requires complete payment env. Final live activation still requires the payment test scenarios and live Production setup (`docs/open-items.md`). `subscriptionPriced()` requires both that flag and a monthly price; sales also require the server env. Until launch readiness, no non-legal surface mentions it: the gate switches to the `*RightsOnly` keys (`pricing.description` / `paymentNote`, FAQ `payment` via `faqAnswerKey()`, About `payAtPdf`, `formRequirement.confirm.charge`) and the `/llms.txt` pricing line (owner's decision 2026-10-15). A copy edit to one variant is an edit to its pair. "Sınırsız" = fair use: the per-contract AI limits and the 24 h limit of 5 contracts stay for everyone.
  - Drafting, editing, previewing and every AI operation are free, and later PDFs of an unlocked contract stay free.
  - The visible unit is "sözleşme hakkı" — never "kredi" or "kontör".
  - Prices are shown KDV dahil only. Never a struck-through "old" price, never an "En avantajlı" claim (Ticari Reklam Yön. m.13–14).
- "Paid" = a `contract_payments` row with `status = 'paid'` for the contract, from a right (`right_purchase_id`), a subscription (`subscription_id`) or an old single order. One paid row per contract (`contract_payments_one_paid_idx`). Without one, the PDF route answers **402 `payment_required` `{ balance, subscriptionAvailable }`**. With an active subscription, the route writes the row itself (`unlock_contract_with_subscription`). Nothing is charged inside the PDF route. A refund turns rows `refunded` and the free-PDF right closes.
- **The five AI routes have no payment gate.** Per-contract limits are data (`operation_limits.per_contract_limit`), **reserved** by `reserve_contract_operation` before provider calls (advisory lock; the row is written before the call, so the limit counts *attempts* and a failed call still spends one — `20261009120000`); counted from `contract_operation_runs` (append-only, written only by `reserve_contract_operation`, `record_contract_operation`, and inside `create_contract_version`), not `llm_usage`. Idempotency keys are always server-generated (never a client header). `ai_draft` always counts as `draft_generate` (limit 3 attempts); `/draft` answers 409 if a version exists. An unknown operation is refused. Role guards in SECURITY DEFINER RPCs are `coalesce(current_workspace_role(ws) in (...), false) is not true` — never `not in` (NULL for non-members; Assertions 12–13).
- Prices live in one place: `src/lib/billing/price.ts` (`PRICE_PDF_TRY`, `PRICE_SUBSCRIPTION_MONTHLY_TRY` / `_FIRST_MONTH_TRY`, TRY, VAT included). The cards, `/billing`, the contract screen and JSON-LD read it; message files take `{price}`. No figure on legal pages. The Lemon Squeezy price objects (rights variant, subscription variant, first-month discount code) are the only other copies allowed (`npm run check:payments` verifies the monthly and resulting first-month amounts, code duration and variant restriction). A sole default variant may be `pending` under a published product (`docs/billing.md`). `RIGHTS_MAX_PER_ORDER` mirrors the DB CHECK. Token prices only in `src/lib/billing/rates.ts`.
- `billing-exempt.ts` ≠ `isPlatformAdmin()`. Exemption covers **only the PDF** (no 402, no payment row); never exempt the quota counter rows.
- `/admin` shows API cost only; revenue is never derived from our tables (`contract_payments` carries no amount). Nothing there throws (`—` on failure).

## Payments — Lemon Squeezy
- **Flow on the contract screen:** 402 from the PDF route opens one of two steps in `draft-panel.tsx`.
  - **Balance > 0** → `RightSpendConsent` → `POST /api/contracts/[id]/spend-right`.
  - **Balance 0** → an informational message and a link to `/billing`. No quantity picker, purchase consent or checkout on the contract screen (owner's decision 2026-10-18); `/api/contracts/[id]/checkout` is removed. Previously created checkouts can still return to `?payment=return`; the screen retains its PDF polling for those returns.
  - `/billing` is the only purchase screen: it buys rights or the subscription through `/api/billing/*`, and cancels in-app. Rights purchased here enter the workspace pool; the user spends one later from a contract's PDF action.
  - `PDF_CONSENT_POLICY_VERSION` (`src/lib/payments/consent.ts`) is bumped whenever the consent/refund text changes.
  - No Lemon.js, no third-party script.
- **Only the webhook writes or revokes a payment** (`/api/lemonsqueezy/webhook`: `order_*` and `subscription_*` events): raw-body HMAC-SHA256 of `X-Signature`, constant-time compare.
  - The product is decided **by variant**: `LEMONSQUEEZY_VARIANT_ID` = rights, `LEMONSQUEEZY_SUBSCRIPTION_VARIANT_ID` = subscription. This also blocks test-mode orders in production, because test variant ids differ.
  - Rights orders are bound to the intent row (`record_rights_purchase`; quantity read from the order items must match the intent).
  - Rights and old single orders are sold **undiscounted**: an order with `discount_total > 0` opens nothing (200 + `logAppError`, the operator refunds). The store's only code is the subscription's first-month price. Rights checkouts also hide the discount field (`checkout_options.discount: false`), but that is not the control (security review 2026-10-15).
  - Subscription events go to `record_subscription_state`, which is monotonic on `ls_updated_at`.
  - Orders with the old `custom` shape still go to `record_contract_payment`. Payment ref written is `ls:<order id>` into the legacy-named `paddle_transaction_id` column (rename still pending, needs a migration). Lemon Squeezy sends **no event id and no signed timestamp** → no replay window; idempotency is order-level (unique ref + idempotent RPCs). The payment is bound to the consent row, not to `custom_data`: `record_contract_payment(contract, ref, consent, user)` requires the consent to belong to that contract **and** user and not to another order, and consumes it; a mismatch → 200 + `logAppError` (permanent, owner's decision 2026-10-10), the `pdf-ready` email goes to that verified user. Money taken but not written otherwise → 500 (retried). An `order_created` with `refunded = true` opens nothing; a refund arriving before its order leaves a `refunded` tombstone row so the late order cannot open the right. Full refund (`status = refunded`) revokes; partial only logs; no chargeback event exists (operator calls `record_contract_refund` by hand if needed).
- **Env (all four or none):** `LEMONSQUEEZY_API_KEY`, `LEMONSQUEEZY_STORE_ID`, `LEMONSQUEEZY_VARIANT_ID`, `LEMONSQUEEZY_WEBHOOK_SECRET` — none `NEXT_PUBLIC_`. Optional subscription group: `LEMONSQUEEZY_SUBSCRIPTION_VARIANT_ID` (monthly, no free trial, the only published variant of its product) and `LEMONSQUEEZY_FIRST_MONTH_DISCOUNT_CODE` (`duration: once`, never `custom_price`, limited to the subscription variant; `check:payments` checks both). `next.config.ts` calls `assertLemonSqueezyEnv()`: none set → app runs, checkout 503 → `pdf.errorPaymentUnavailable`; partial or non-numeric ids → dev/build/start refuse (names only). Test-mode and live values are different objects in Lemon Squeezy; Production gets live ones. Never fabricate keys; ask the owner.
- Tables and RPCs: `contract_payments`, `pdf_payment_consents`, `contract_right_purchases`, `workspace_subscriptions`; `record_contract_payment` / `record_contract_refund` / `record_rights_purchase` / `record_rights_refund` / `record_subscription_state` (service_role only), `record_pdf_consent` / `create_rights_intent` / `spend_contract_right` / `create_subscription_intent` / `unlock_contract_with_subscription` / `mark_pdf_delivered` (Assertions 5, 9, 13). The rights variant must be **299 TRY, tax inclusive** (`PRICE_PDF_TRY`). Copy naming Lemon Squeezy: `pricing.paymentNote`, Terms `plans.p6`, `/refunds` `payment.p1`, Privacy `transfers.p2` / `processors.p1` / `r5*` / `dataCategories.i9`, `pdf.redirectNote` — provider or consent changes are a `/lawyer` edit to all of them. Before live: store tax-inclusive setting on (the test order was `tax_inclusive: false`); the charge drifts a few kuruş from 299 (USD rounding) — `docs/billing.md`.

## Email — Google
- **Resend is not used (owner's decision 2026-12-11).** The domain is on Google Workspace. App mail: `src/lib/email/gmail.ts` → Gmail API REST, no SDK, an OAuth client plus a **refresh token granted once by `destek@sozlesmeai.com`** (`node scripts/google-oauth-token.mjs`; scope **`gmail.send` only**), sending as `EMAIL_FROM`. Env `GOOGLE_OAUTH_CLIENT_ID` + `GOOGLE_OAUTH_CLIENT_SECRET` + `GOOGLE_OAUTH_REFRESH_TOKEN` (never in the repo), read lazily; `EmailConfigError` when unset. ⚠️ The OAuth consent screen must be **Internal**: an External app in Testing loses its refresh token after 7 days and mail stops silently (`invalid_grant`). Auth mail: Supabase SMTP via `smtp.gmail.com` with an App password of `destek@`; templates `supabase/templates/*.html` pasted into the Supabase dashboard.
- **App mail is built in the repo at send time** (no dashboard copy): design `layout.ts` → `renderEmail()`, copy `messages/*.json` → `email.*`, assembled in `templates.ts`. Pass values **raw**: `renderEmail()` escapes everything itself. `gmail.ts` refuses CR/LF in any header and validates addresses. Max one red button, one image (header logo). Links via `siteOrigin()`.
- Gmail has no idempotency header: the webhook's `sendOnce()` takes the key with `claim_email_delivery` (service_role only, Assertion 19) and releases it if the send fails. The "payment received" email (`buildPdfReadyEmail`) is sent by the Lemon Squeezy webhook on a newly written payment (key `pdf-ready:ls:<order>`). Contact form: no auto-reply.
- The subscription emails are required by law, not optional notices: `subscription-started` is the durable-medium copy of the contract (6502 m.52/2), and `subscription-cancelled` / `subscription-ended-now` are the termination notice (Abonelik Yön. 25/1). Keep the essential terms in the body (`email.subscriptionStarted.p1…p7`); a link alone is not enough. "Ended now" is Bcc'd to `destek@`, because the operator refunds the remaining days by hand. If a webhook subscription email fails to send, the webhook answers 500 so Lemon Squeezy redelivers (owner's decision 2026-12-31); "ended now" (cancel route) and `pdf-ready` failures are only logged. Send quotas in DB (`claim_email_send`). Setup (Google Cloud, Workspace delegation, SMTP, DNS): `docs/email-google.md`.

## Product principles
- Approval covers one text: any new version of a `ready` contract returns it to `draft` (`withdrawApproval()`, called before the write) and its share link and PDF wait for re-approval. The risk check never touches an approval (owner's decision 2026-12-31, `design.md` §8).
- AI output is never shown as final; draft/review/approved are visually distinct; everything is editable.
- Unknown information is never fabricated (FR-04). The consistency check is not legal advice (FR-07).
- **Cancelled, not deferred** (never "coming soon"): e-signature/signing flows, petitions (dilekçe). The wet-ink signature block in the document stays.
- Deferred: advanced client portal (not in primary nav).
- A nav item with nothing behind it is deleted, not stubbed.

## Database security
- Supabase via `supabase-js` only. **Writing a migration ≠ applying it**: apply, then re-run `supabase/checks/security_assertions.sql`.
- Live project **`oiwhiabqcfjelawnuivc`**. ⚠️ Read `docs/supabase-ops.md` before applying anything: never push to `yfqhtoyhfwxxyaihlnnu`; via MCP use `execute_sql` + a hand-written `schema_migrations` row, **never bare `apply_migration`**.
- RLS on every `public` table; never inline a policy that queries its own table — add a `private.*` SECURITY DEFINER helper.
- Policies filter rows, not columns: `contracts` / `workspaces` / `profiles` UPDATE is column-granted (a new client-written column needs a grant in a migration); `contract_findings` is written only by `replace_contract_findings` (Assertions 14–15, `20261010120000`).
- `src/lib/supabase/types.ts` is hand-annotated: regenerate, **diff, apply only real differences**.
- `service_role` only in `src/lib/supabase/admin.ts`, two justified call sites (`s/[token]`, `/api/lemonsqueezy/webhook`). ESLint enforces it.
- `contract_operation_runs`, `workspace_activity`, `admin_audit_log` are append-only; if triggers are ever disabled, re-enable in the same transaction and prove with `delete … where false`. The only DELETE they let through is `private.purge_expired_records` (transaction-local `app.retention_purge` flag **and** `current_user = 'postgres'`; Assertions 16–18). Never grant it to an API role.
- `contract_versions` only via `create_contract_version`. Don't name a column after a function's OUT parameter (42702).
- Postgres errors reach clients only through `src/lib/db/errors.ts` / `safe.ts`; extend `MESSAGE_ALLOWLIST` for new labels. Validate at the boundary with `src/lib/db/schemas.ts`.

## Open items

Full list: **`docs/open-items.md`**. Launch blockers: the rights/subscription test-mode run and final live Production payment configuration remain pending. Seller address, telephone and tax details are filled from owner input on `feat/subscription-launch` (2026-10-17). Production is temporarily using test-mode credentials for the owner-approved payment test window; restore the previous deployment and remove test env after Task 4. Final live activation is pending.

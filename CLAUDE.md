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

npm run check:i18n # tr message keys + ICU token consistency (single locale)
npm run check:templates # şablon maddelerinin yapısı: ilk madde parties, son madde final_provisions, {{token}} → tanımlı alan, yasak ifade yok
npm run check:pdf # Chromium bu makinede/sunucuda PDF basabiliyor mu (uygulamaya dokunmaz)
npm run check:seo # canlı sitede robots/sitemap/canonical/hreflang/noindex/JSON-LD (yalnızca GET)
npm run check:email # Resend anahtarı + alan adı doğrulaması (yalnızca GET, e-posta göndermez)
npm run check:payments # Lemon Squeezy: mağaza TRY mi, varyant fiyatı = PRICE_PDF_TRY mi, webhook kayıtlı mı (yalnızca GET)
npm run check:statutes # mevzuat izleme: izlenen maddeler mevzuat.gov.tr'de değişti mi + son 8 günün Resmî Gazete'si (yalnızca GET; çıkış 1 = kapsam eksik, 2 = okunacak bulgu)

npm run test:e2e # Playwright: 68 uçtan uca test, 14 dosya (kendi dev sunucusunu 3100'de kaldırır)
npm run test:e2e:ui # aynı paket, Playwright UI modunda
npm run test:e2e:report # son koşunun HTML raporu
E2E_BASE_URL=https://sozlesmeai.com npm run test:e2e # aynı paketi canlı siteye karşı koş

npm run export:icons # ikon üçlüsünü logo-mark.tsx'ten yeniden basar
npm run export:templates # şablonları + _oneriler'deki revizyon önerilerini okunur markdown'a basar
npm run seed:email-templates # Resend'de eksik şablon alias'larını oluşturur (panodakini ezmez; RESEND_ADMIN_API_KEY)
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
src/lib/billing/price.ts             # PRICE_PDF_TRY — the only fixed customer price
src/lib/payments/                    # Lemon Squeezy (lemonsqueezy/) + consent policy version
src/lib/email/                       # Resend
supabase/templates/                  # auth email templates (pasted into dashboard by hand)
messages/tr.json                     # ALL visible text
```

### i18n
- **Turkish only (`tr`), configured only in `src/i18n/routing.ts`.** `src/proxy.ts` 308-redirects `/en/*` to `/tr/*`. Adding a language back = routing + a messages file + every `Record<AppLocale, …>` (tsc lists them) + templates + Resend `-en` templates.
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
- **No blog and no page giving legal information.** `/guides` are product preparation guides only (`src/lib/seo/product-guides.ts`, `productGuides.*`, authorized 2026-10-09): template fields, examples, workflow. Product copy says "template-based, AI-assisted document editor"; on the landing "hukuk" appears only in the footer line `footer.disclaimer`. The daily SEO routine may only open `seo/daily-*` PRs.
- Banned: legal-guarantee wording, targeting **dilekçe** or **e-imza**, price figures, edits to `/terms`, `/privacy`, `/about` facts.

### Public pages — `(site)` group
- `/about`, `/terms`, `/privacy`, `/refunds`, `/acceptable-use`, `/contact` and `/llms.txt` make factual claims: changing what the product does is a copy edit there too (esp. the `/llms.txt` "Ne YAPMAZ" list).
- The refund policy is its own page (`/refunds`, `legal.refunds`); the Terms `refunds` article only points to it and keeps the `#refunds` anchor.
- `legal.entity.*` is the single fill-in point for seller identity; `legalName` stays empty until a company exists — until then the individual seller is `ownerName`. Prose that names the seller uses `{ownerName}` / `{tradeName}` (supplied by `LegalDocument`), never a typed-in name.
- No prices, team/"we", lawyer-review mention or future tense on these pages. No page speaks of credits ("kredi"): the unit is "belge" — a pack buys N documents, each spent on one contract's first PDF (owner's decisions 2026-09-30, 2026-10-14). No response-time claim on `/contact`.
- Retention/deletion is stated in four places that move together: Privacy `retention` (a `dl` table), the Settings card (`dashboard.pages.settings.data.*`), `auth.signup.retentionNote`, Terms `termination.p3`. Today's truth only (no in-app account/contract deletion; closure by request, run by the operator with `npm run close:account`, `docs/account-closure.md`). The periods are the owner's 2026-10-13 decision, enforced monthly by `private.purge_expired_records` (`20261013120000`). A period in the text and in the migration header move together, never one without the other. No other invented period, and never an absolute "silinmez" (KVKK 4/2-d, 7/1). A change goes through `/lawyer` and `docs/privacy-retention-ux.md`. The Privacy signup checkbox says "okudum ve anladım", never "kabul ediyorum" (KVKK Board decision 2026/347). In-app trust badges (`dataTrust.*`, `DataTrustNote`, Privacy "Kısaca" box) make only the claims listed in `docs/trust-claims.md`, each with its check. No "zero log" claim.
- `/refunds` is the owner's 2026-09-30 text, read by `/lawyer`: its own "last updated" line (`legal.refunds.lastUpdated`) replaces the shared effective-date line and article 3 cites articles 5 and 8 **by number** (article 4 "Belge paketleri" added 2026-10-14) — reordering `REFUNDS_ARTICLES` means rewriting that sentence. `/about` ends with a "who operates" section naming `{ownerName}`.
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
- **Legislation watch** (`npm run check:statutes`, `docs/legal/watchlist.json`, weekly routine running `/lawyer watch`): detection is automatic, applying a change is not. The routine may only open `legal/watch-*` PRs; it never edits templates/messages/prompts, never runs `--update-snapshots`, never deploys. A `changed <date>` row in `statutes.md` is not cited until re-verified; a snapshot moves only in the commit that re-verifies its row.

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
- Production `https://sozlesmeai.com`, project `sozlesmeai` on team `orke-flow`. **No Git integration** — `vercel deploy --prod` is manual.
- ⚠️ Read `docs/deploy-vercel.md` before any `vercel` command (the CLI needs a `NODE_OPTIONS` shim here).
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
- **Brand:** `SözleşmeAI` via `nav.brand`. Hardcoded copies: `src/lib/ai/prompts.ts`, `src/lib/email/layout.ts`, `supabase/templates/*.html` — a rename touches all plus `legal.entity.tradeName` and the artwork. Browser icons are generated (`export:icons`), never hand-edited; no `icons` metadata field. Read `docs/brand-assets.md` first.

## Billing model
- No subscription, no credits (`20260930120000_remove_credits_paddle_payments.sql`); the unit is **belge** and the word "kredi" appears nowhere, in copy or code (owner 2026-10-14). Drafting, editing, previewing and every AI operation are free; **a contract's first PDF costs one document**: from the workspace's pack pool if it has any (`document_packs`, Starter 5 / Professional 20, rights never expire, spent FIFO by `spend_pack_document`), otherwise a single document (299 ₺ TRY, VAT included) through Lemon Squeezy (until the four `LEMONSQUEEZY_*` env vars are set the payment step says payment is unavailable); later PDFs of an already-paid contract stay free. Packs: `docs/billing.md` "Document packs" (migration `20261014120000` not applied yet).
- "Paid" = a `contract_payments` row with `status = 'paid'` for the contract — from an order, or from the pool (`pack_id` set); at most one per contract (partial unique index). The PDF route answers **402 `payment_required` + `balance`** without one; nothing is charged or spent inside the PDF route (spending is `POST /api/contracts/[id]/spend-document`, behind the same consent gate as checkout). A refund/chargeback turns the row `refunded` and the free-PDF right closes; a full pack refund closes every PDF right opened from that pack, a partial one only its unused documents.
- **The five AI routes have no payment gate.** Per-contract limits are data (`operation_limits.per_contract_limit`), **reserved** by `reserve_contract_operation` before provider calls (advisory lock; the row is written before the call, so the limit counts *attempts* and a failed call still spends one — `20261009120000`); counted from `contract_operation_runs` (append-only, written only by `reserve_contract_operation`, `record_contract_operation`, and inside `create_contract_version`), not `llm_usage`. Idempotency keys are always server-generated (never a client header). `ai_draft` always counts as `draft_generate` (limit 3 attempts); `/draft` answers 409 if a version exists. An unknown operation is refused. Role guards in SECURITY DEFINER RPCs are `coalesce(current_workspace_role(ws) in (...), false) is not true` — never `not in` (NULL for non-members; Assertions 12–13).
- Prices live in one place: `PRICE_PDF_TRY` + `DOCUMENT_PACKS` in `src/lib/billing/price.ts` (TRY, VAT included); the cards, Settings, PDF step and JSON-LD read them, message files take `{price}` (a `formatTry` string). No figure on legal pages. The payment provider's price objects (three Lemon Squeezy variants, tax inclusive) are the only other copy allowed — `check:payments` compares them. Token prices only in `src/lib/billing/rates.ts`.
- `billing-exempt.ts` ≠ `isPlatformAdmin()`. Exemption covers **only the PDF** (no 402, no payment row); never exempt the quota counter rows.
- `/admin` shows API cost only; revenue is never derived from our tables (`contract_payments` carries no amount). Nothing there throws (`—` on failure).

## Payments — Lemon Squeezy
- **Flow:** 402 from the PDF route → consent step (`PaymentConsent` in `draft-panel.tsx`, checkbox + `PRICE_PDF_TRY` label) → `POST /api/contracts/[id]/checkout` records the consent (`record_pdf_consent`, `PDF_CONSENT_POLICY_VERSION` in `src/lib/payments/consent.ts`, bump it when the consent/refund text changes) and creates a **hosted checkout server-side** with our `custom` data (contract, consent, user, locale) → browser goes to Lemon Squeezy → returns to `/{locale}/contracts/{id}?payment=return` → the screen retries the PDF 10 × 2 s, then shows `pdf.paymentPending`. No Lemon.js, no third-party script.
- **Only the webhook writes or revokes a payment** (`/api/lemonsqueezy/webhook`, events `order_created`, `order_refunded`): raw-body HMAC-SHA256 of `X-Signature`, constant-time compare; tied to the contract only if `first_order_item.variant_id` == `LEMONSQUEEZY_VARIANT_ID` (this also blocks test-mode orders in production — test variant ids differ). Payment ref written is `ls:<order id>` into the legacy-named `paddle_transaction_id` column (rename still pending, needs a migration). Lemon Squeezy sends **no event id and no signed timestamp** → no replay window; idempotency is order-level (unique ref + idempotent RPCs). The payment is bound to the consent row, not to `custom_data`: `record_contract_payment(contract, ref, consent, user)` requires the consent to belong to that contract **and** user and not to another order, and consumes it; a mismatch → 200 + `logAppError` (permanent, owner's decision 2026-10-10), the `pdf-ready` email goes to that verified user. Money taken but not written otherwise → 500 (retried). An `order_created` with `refunded = true` opens nothing; a refund arriving before its order leaves a `refunded` tombstone row so the late order cannot open the right. Full refund (`status = refunded`) revokes; partial only logs (single document); no chargeback event exists (operator calls `record_contract_refund` by hand if needed).
- **Packs (webhook branch):** the variant picks the product (`productForVariant`: single / starter / pro). A pack order binds to the `pending` intent row written by `create_pack_intent` before checkout (`POST /api/document-packs/checkout`, from Settings), never to `custom_data`; mismatch → `pack_mismatch`, 200 + `logAppError`. `record_pack_purchase` writes `documents` from `DOCUMENT_PACKS`; `record_pack_refund` handles full and partial refunds and the tombstone. A single-document order for a contract already paid from the pool → `already_paid`, 200 + `logAppError` (duplicate payment, operator refunds). No email on a pack purchase.
- **Env (all four or none):** `LEMONSQUEEZY_API_KEY`, `LEMONSQUEEZY_STORE_ID`, `LEMONSQUEEZY_VARIANT_ID`, `LEMONSQUEEZY_WEBHOOK_SECRET` — none `NEXT_PUBLIC_`. Packs add `LEMONSQUEEZY_VARIANT_STARTER` + `_PRO` (both or neither, only with the four; unset → packs unavailable, single document unaffected). `next.config.ts` calls `assertLemonSqueezyEnv()`: none set → app runs, checkout 503 → `pdf.errorPaymentUnavailable`; partial or non-numeric ids → dev/build/start refuse (names only). Test-mode and live values are different objects in Lemon Squeezy; Production gets live ones. Never fabricate keys; ask the owner.
- Tables and RPCs: `contract_payments`, `pdf_payment_consents`, `record_contract_payment` / `record_contract_refund` / `record_pdf_consent` / `mark_pdf_delivered` (Assertions 5 and 9). The variant must be **299 TRY, tax inclusive** (`PRICE_PDF_TRY`). Copy naming Lemon Squeezy: `pricing.paymentNote`, Terms `plans.p6`, `/refunds` `payment.p1`, Privacy `transfers.p2` / `processors.p1` / `r5*` / `dataCategories.i9`, `pdf.redirectNote` — provider or consent changes are a `/lawyer` edit to all of them. Before live: store tax-inclusive setting on (the test order was `tax_inclusive: false`); the charge drifts a few kuruş from 299 (USD rounding) — `docs/billing.md`.

## Email — Resend
- Auth mail: Supabase SMTP via Resend, templates `supabase/templates/*.html` pasted into the Supabase dashboard. App mail: `src/lib/email/` REST, no SDK, `EmailConfigError` when unset. Sender `EMAIL_FROM` = `destek@sozlesmeai.com`.
- **App mail bodies live in Resend Templates (dashboard = source of truth).** Code sends only alias + variables + subject; aliases/variables are the one list in `resend-templates.ts`. No conditionals or locales in Resend → one template per locale, `share-note-*` separate. Variables print raw: escape user text in `templates.ts`. Subjects stay in `messages/*.json` `email.*.subject`. `seed:email-templates` only creates missing aliases (never overwrites the dashboard). `layout.ts` is seed-only now. Max one red button, one image (header logo). Links via `siteOrigin()`.
- The "payment received" email (`buildPdfReadyEmail`, template `pdf-ready`) is sent by the Lemon Squeezy webhook on a newly written payment (Resend idempotency key `pdf-ready:ls:<order>`). Contact form: no auto-reply. Send quotas in DB (`claim_email_send`). Setup: `docs/email-resend.md`.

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
- Policies filter rows, not columns: `contracts` / `workspaces` / `profiles` UPDATE is column-granted (a new client-written column needs a grant in a migration); `contract_findings` is written only by `replace_contract_findings` (Assertions 14–15, `20261010120000`).
- `src/lib/supabase/types.ts` is hand-annotated: regenerate, **diff, apply only real differences**.
- `service_role` only in `src/lib/supabase/admin.ts`, two justified call sites (`s/[token]`, `/api/lemonsqueezy/webhook`). ESLint enforces it.
- `contract_operation_runs`, `workspace_activity`, `admin_audit_log` are append-only; if triggers are ever disabled, re-enable in the same transaction and prove with `delete … where false`. The only DELETE they let through is `private.purge_expired_records` (transaction-local `app.retention_purge` flag **and** `current_user = 'postgres'`; Assertions 16–18). Never grant it to an API role.
- `contract_versions` only via `create_contract_version`. Don't name a column after a function's OUT parameter (42702).
- Postgres errors reach clients only through `src/lib/db/errors.ts` / `safe.ts`; extend `MESSAGE_ALLOWLIST` for new labels. Validate at the boundary with `src/lib/db/schemas.ts`.

## Open items

Full list: **`docs/open-items.md`**. Launch blockers: `legal.entity.address` is empty (KVKK art. 10) — hidden on the owner's decision 2026-09-29; Lemon Squeezy live-mode keys/product/webhook are not on Production — until then the first PDF of an unpaid contract stays closed.

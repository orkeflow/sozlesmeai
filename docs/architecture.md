# Architecture — detail behind the rules

Moved verbatim out of `CLAUDE.md` on 2026-09-29, when that file was cut down to the rules. The rule lives there; the reasoning, history and measurements live here. Headings keep their original names so code comments citing `CLAUDE.md "<section>"` still find them.


## i18n

- Languages: `tr` (default) and `en`, configured in one place: `src/i18n/routing.ts`.
- **No visible string is embedded in a component** — all live in `messages/*.json`. The only exception is the `style-guide` page (internal developer reference).
- For in-app links use `Link` / `redirect` / `useRouter` from `@/i18n/navigation`, **not** `next/link`; otherwise the language prefix is lost.
- Adding text means **both files**; a missing key is a runtime error in production. Two gates cover different halves:
  - **`tsc`** — `global.d.ts` augments next-intl's `AppConfig` with `Messages: typeof trMessages`, so every `t("...")` / `t.rich("...")` key is checked against `messages/tr.json` and deleting or renaming one is a *build* error. `tr.json` is the schema source. `Locale` is deliberately left un-narrowed: narrowing would force a cast at every `setRequestLocale(locale)` for no gain, since `[locale]/layout.tsx` already validates with `hasLocale`.
  - **`npm run check:i18n`** — what `tsc` cannot see: keys present in one locale but not the other, and `{arg}` / `<tag>` token mismatches between them. A `t.rich` key whose `<link>` is missing in one locale throws at runtime.
- Values that *carry* a message key (validation results, error codes) are typed against that schema in `src/lib/i18n-keys.ts` (`ValidationKey`, `AuthErrorKey`, `AppErrorKey`) — that is why `FieldErrors` is `Record<string, ValidationKey>` and `authErrorKey()` doesn't return a bare `string`.
- When a key list is built from an array and used in a template literal, store the **full path** (`"plans.starter.features.f1"`), not the leaf. Destructuring in `.map` decorrelates the plan key from its feature keys, so `` t(`plans.${key}.features.${featureKey}`) `` type-checks as a cross-product and invents paths that don't exist — see the comment on `PLANS` in `pricing-section.tsx`.
- **The root key union is too big to type-check: narrow it to a namespace.** `Parameters<ReturnType<typeof useTranslations>>[0]` — every leaf path — makes `tsc` give up with TS2590 now that `global.d.ts` feeds it the whole message file. A subtree is fine, so a stored-key type is written against its namespace (`MessageKey` in `templates/types.ts` is `useTranslations<"dashboard.templates">`; `src/components/legal/documents.ts` does the same), storing full paths *within* it.
- **A hand-written translator type silences next-intl's per-key argument checking.** `Translate` in `templates/labels.ts` exists because the client hook and the server function return types that aren't identical while `buildTemplateLabels` must run under both. The cost: it says "every key is callable with no arguments", so a message needing `{label}` compiles and then fails at runtime with `FORMATTING_ERROR`, printing the key path in the UI — exactly how `builder.fieldPlaceholder` shipped broken. Two rules follow: verify by hand that every key called through that type takes no arguments, and when you want the **pattern** rather than a filled sentence, use `t.raw()` — `t()` runs the ICU formatter and throws on the unfilled slot.
- **`tsc` gotcha — a stale `tsconfig.tsbuildinfo` reports message keys as missing when they exist.** `incremental: true` plus the whole message schema arriving through one JSON import in `global.d.ts` means TypeScript does not always re-read `messages/tr.json`. The symptom is misleading: `check:i18n` passes, the key is visibly there, and `tsc` still says it is not assignable. **`rm tsconfig.tsbuildinfo` and re-run before believing it** — this cost two sessions.
- **Dev-server gotcha:** deleting or renaming a key while `next dev` runs can leave a ~1s window where the JSON module has hot-updated and the component chunk has not, producing a `MISSING_MESSAGE` for a key the source no longer references. Restart the dev server before believing it; `tsc` is the authority.
- **`[locale]` is a single dynamic segment, not a catch-all.** `/tr/<unmatched>` (two+ segments, no matching `page.tsx`) never reaches `[locale]/layout.tsx` and falls straight to `src/app/global-not-found.tsx` (requires `experimental.globalNotFound: true`). `src/app/[locale]/not-found.tsx` only fires for an explicit `notFound()` from a matched route with no closer boundary (currently none call it) or a single bad-locale segment like `/xx` — and even that is redirected to `/tr/xx` by `src/proxy.ts` first, landing on global-not-found instead. `global-not-found.tsx` has no `params`, so it resolves its locale from the `x-next-intl-locale` header middleware sets, falling back to the `NEXT_LOCALE` cookie and then `Accept-Language`.

## Contract document model

The right-hand panel is an A4 document, and **preview and PDF are fed by the same model**: `src/lib/contracts/document-model.ts` is deliberately pure (no React, no `server-only`) so `contract-document.tsx` and `src/lib/pdf/contract-html.ts` cannot drift — what the user sees is what they download. Changing the structure of one alone breaks that guarantee.

- The `ContractSection` schema is `key/title/body/status/missing/lastEditedBy`; there is no separate parties field, so "parties" is lifted into a preamble block **visually only**. `isPreamble()` matches **index 0 and nothing else** (and only a parties-ish key/title), deliberately that narrow, so a "Parties" heading sitting mid-document cannot renumber the articles.
- Signature-column headings come from `partyLabels()`, derived from the `Role: value` lines of that preamble with attribute lines (address, TCKN, tax no, phone, IBAN…) filtered out by `ATTRIBUTE_HINTS`. Fewer than two role-looking labels and it returns **empty**, letting the caller fall back to its own i18n "Party 1 / Party 2" — a generic heading beats a wrong one.
- A4 geometry (`A4`, `A4_CONTENT_WIDTH/HEIGHT`) lives here and nowhere else. The toolbar's 75–125% zoom is screen-only: it changes neither the pagination nor the PDF's measurements.
- **Pagination gotcha.** `pages` holds fragment *indices* and is recomputed in a `useLayoutEffect`, i.e. after render, so on a render where the fragment count drops (filling a template field removes a "missing info" fragment) the list still names an index that no longer exists and `renderFragment` crashes. The component checks the list against the current fragments before drawing and falls back to "everything on one page" (`visiblePages`); the layout effect writes the real pagination before paint. Don't add new code that reads `pages` directly.
- **PDF margins come from `page.pdf({ margin })`, not from body padding** — padding applies to the first page only, so from page 2 on the text sat against the paper's edge.
- **The PDF is locale-aware and must stay that way.** `contract-html.ts` once printed `TARAFLAR`, `Ad Soyad`, `İmza`, `Tarih`, `Sürüm {n}`, `<html lang="tr">` and the disclaimer as literals, so an `/en` user downloaded a Turkish PDF from an English screen — while every one of those strings already existed in both locales under `dashboard.contractScreen.document.*`. `buildContractHtml` is `async` and calls `getTranslations({ locale, namespace })`; that explicit-locale form is safe outside `[locale]` because next-intl feeds the passed locale into `i18n/request.ts` as `requestLocale`. The locale travels in the **POST body** and is `hasLocale`-validated — the route sits outside the segment and `src/proxy.ts` excludes `/api`, so `getLocale()` would silently return the default. `profiles.locale` was rejected: a preference set at signup and never revisited would desynchronise the PDF from the preview the user is looking at, which is the one thing this shared model exists to prevent.
- **Date format is `formatDocumentDate()` in this file, for both consumers.** They had already drifted — "14 Eylül 2026" in the preview against "14.09.2026" in the PDF — which is exactly the divergence this module exists to make impossible. `templates/render.ts` keeps its own `intlLocale()` on purpose: it formats *field values* in a pipeline that must stay dependency-free.
- **`buildContractFooterTemplate()` takes no locale and should stay that way** — it carries only Puppeteer's own `pageNumber`/`totalPages` spans (the brand wordmark was removed from the page footer, preview and PDF, on 2026-10-12).

## Ready templates

`/contracts/new` is the single entry point for creating a contract: ready-made templates on top, "start from scratch" below. `/templates` **redirects** there (the route was kept so old links don't die); `/templates/[templateId]` is still the fill-in screen.

- The registry is `src/lib/contracts/templates/` — four templates (`nda`, `rental`, `employment`, `service`), each of them **data**: `TemplateArticle.body` is plain text carrying `{{fieldName}}` placeholders, not a function.
- `content` is keyed per locale but is **not** in `messages/*.json`: it is document text written to the DB once and frozen there, not interface copy — the same reasoning as `RULES_TR`/`RULES_EN` in `src/lib/ai/prompts.ts`.
- **Every template's first article must be `parties`**, with role lines written as `Kiraya Veren: {{...}}` — the signature block is derived from them (see "Contract document model") — **and every template's last article must be `final_provisions`**: two counterparts, read and signed, one delivered to each party (the practically useful part, for HMK art. 200 purposes), plus Turkish law as the governing law. Two things are **deliberately absent from every template**: a venue (yetkili mahkeme) clause, because HMK art. 17 allows a choice-of-venue agreement only between merchants and public legal entities while employment venue (İş Mahkemeleri K. art. 6) and immovable-property venue (HMK art. 12) are mandatory, so boilerplate would be void or misleading in half of them; and a "the signatories declare they are authorised to represent" sentence, because the parties block accommodates natural persons and a possibly-false declaration does not belong inside a signed document. `npm run check:templates` enforces the structural half of this.
- Article keys are kept 1:1 with `contract_types.section_keys`, so the AI editing a template-born contract reuses those keys instead of inventing a parallel naming. **Adding an article also means appending its key to `contract_types.section_keys`** in a migration (precedent: `20260914120000_template_final_provisions_section_key.sql`), or `/suggest` invents a parallel name for the same clause and then reports it as missing.
- `renderTemplateSections()` is pure and next-intl-free, because the same function runs in two places that must produce the *same* text: the client live preview (`template-builder.tsx`) and the server version written to the DB (`actions/templates.ts`). Resolved labels are passed in — resolving them inside would force the module to be `"use client"` or `server-only`, and it can be neither.
- A required-but-empty field is never invented: the document gets the soft placeholder `[<label> girilmedi]` and the warning lives on the form side (PRD FR-04).
- `createFromTemplateAction` inserts the `contracts` row and then calls `create_contract_version(..., 'manual', randomUUID())`. No LLM call happens on this path, so there is **no `can_afford` gate**: there are no provider tokens to burn and the charge still lands at the PDF. If the version write fails the empty contract row is deliberately **left** rather than deleted (a delete path has to be designed together with the append-only side of `workspace_activity`).
- **The landing page renders these too, from the same registry.** `templates-section.tsx` calls `getActiveTemplates()` and reads the names from `dashboard.templates` — a marketing page reaching into the dashboard namespace on purpose, so a template name has one source and a new template appears on the landing by itself. **Never hand-write that list.** Its cards are deliberately not links (the fill-in screen is behind auth, and five card CTAs would break design.md §3/§5); the one action is a secondary button to `/signup`. If every template goes `draft`, the section renders nothing rather than an empty grid.
- **Landing copy asserts that the template path exists** — `hero.description` and `faq.items.types.answer` name individual templates — so retiring or adding a template is a copy edit too, in both locales. Note `faq.items.types.answer` keeps a separate claim about the *AI* path: `propose_contract_type` offers every code in `CONTRACT_TYPE_CODES` (nine), which is not the same set as the four templates.
- **Adding a landing section shifts design.md's §6 numbering**, and every landing component carries a `design.md §6.x` comment that has to move with it. Numbering follows page order in §6 — keep it that way rather than appending at the end. This has bitten three times; check `globals.css` for stale `§6.x` references too.

## Landing demo

The landing page **described** the product everywhere and **showed** it nowhere: `hero-panel.tsx` is a static mock and the template cards are deliberately not links, so the only way to see an output was to sign up and spend a credit. `src/components/landing/demo-section.tsx` (design.md §6.5) is where a visitor produces a real A4 document with no account, on both paths.

- **The AI path is SCRIPTED, and that is a cost decision, not a shortcut.** The demo is anonymous and session-less, the project has no request-rate limiting, and every visitor would otherwise trigger an interview plus an opus draft. The scenarios live in `src/lib/demo/scenarios.ts` as data. **What is *not* scripted is the half that matters**: question order (`decideNextStep`), readiness (`computeReadiness`) and the never-ask-twice lock (`nextAskableFields`) all come from the real engine in `src/lib/contracts/interview/`, which is pure and runs in the browser unchanged. Only the model's two jobs — extracting facts from an answer and phrasing the question — are pre-written, and `demo.note` says so on screen.
- **A scenario must be seeded so the engine genuinely completes.** `decideNextStep` checks `requiredComplete` **first**, so once every `required` field is answered it returns `ready` and a `recommended` field is **never asked** — any `{{token}}` for such a field would then render as `[<label> girilmedi]` in the finished demo draft: correct FR-04 behaviour and a broken-looking shop window. Both scenarios therefore seed every `recommended` field up front (`start_date` on service, `deposit_amount` on rental) and ask only unseeded `required` ones: three questions each, ending at a real 100%. Adding a field to `interview/registry.ts` means revisiting these seeds.
- **Nothing is persisted and nothing is fetched** — no table, no RLS, no API route, no server action; state lives in the panels and is gone on refresh. What is worth keeping is worth a row, and a demo is not.
- **The watermark is preview-only.** `ContractDocument`'s optional `watermark` prop (default `false`) is passed only by the two demo panels; `src/lib/pdf/*` is untouched on purpose, because the paid PDF never carries the brand. Three details are load-bearing — the source PNG is a **white** wordmark, so `filter: brightness(0)` is what makes it visible on `paper-50` (`invert(1)` would turn the red "AI" cyan); `aspect-[1403/287]` + `bg-contain` lock the ratio while `w-[62%]` ties the size to the page, so zoom scales it with the document; and the layer is `absolute`, so it never reaches the measuring pass that computes pagination. **If a watermark is ever wanted in the PDF it cannot be an `<img src="/brand/…">`** — `setRequestInterception` aborts everything that is not `data:`/`about:`/`blob:`, so it would have to be base64-embedded the way `pdf/fonts.ts` does.
- **Document text is data, not i18n.** Scenario articles and template sample values sit under `src/lib/demo/`, for the reason already written on the templates' `content` field; only interface copy is in the root `demo` namespace. Sample dates derive from "next month" rather than being hardcoded, so the demo does not go stale.
- **`DemoArticle` is not `TemplateArticle`**, and the one difference is deliberate: the template type carries a `titleKey` resolved out of `dashboard.templates`, and demo article titles do not belong in that namespace. The `{{token}}` convention and the renderer's shape (`renderDemoSections`, pure, labels passed in) are otherwise the same.
- **The example chip carries its scenario id; free text falls back to keywords.** `matchScenario()` guessed wrong exactly once — the English lease example contains neither "lease" nor "rent" — so the chip now sets the scenario directly and the keyword list is only for text the visitor typed.
- **Both panels are `next/dynamic` with `ssr: false`.** Statically imported they would pull the template registry's TR+EN article text, the demo scenarios, the interview engine and the A4 document component into the landing's first load, on a page that is otherwise almost entirely server components.
- **One red in the section and it is "Taslağı oluştur"** (design.md §3); the signup call below the workbench is `secondary`. `TemplateForm` gained an optional `fields` prop so the demo can show ~6 fields instead of the full form; the default is unchanged, so `/templates/[templateId]` behaves exactly as before.

## Public pages — the `(site)` group

`src/app/[locale]/(site)/{about,terms,privacy,refunds,acceptable-use,contact}/page.tsx` plus the shared `layout.tsx` that wraps them in `SiteHeader`/`SiteFooter`. `/terms`, `/privacy`, `/refunds` and `/acceptable-use` render their articles from `src/components/legal/documents.ts` (declarative article/block spec, full message paths per the `PLANS` rule) through `legal-document.tsx`. **The refund policy became its own page on 2026-09-30** (`legal.refunds`): Paddle's website review wants Terms, Privacy and Refund Policy as separate pages reachable from the navigation, so the footer link moved from `/terms#refunds` to `/refunds` and the Terms `refunds` article shrank to one paragraph pointing there (the anchor is kept so shared links survive); `/about` states that missing fields are never invented, that every output is a draft, that preview and PDF come from one model, and that the charge lands at the PDF.

- **They make factual claims, so changing what the product does is a copy edit here too** — share-link pinning or expiry, analytics, a payment provider, the LLM provider, a deletion path, a retired capability — **and on `/llms.txt`**, whose "Ne YAPMAZ" list (`src/app/llms.txt/route.ts`) is what stops a generative engine attributing a capability the product does not have. Article ids are locale-independent anchors (`#sharing`, `#ai-providers`), so deep links survive a language switch.
- **Retention and deletion are said in four places that move together** (2026-10-13, `Txt.md` Faz 1; proposal and fact table in `docs/privacy-retention-ux.md`): the Privacy `retention` article (a `dl` table, one row per data kind: how long, deletable or not, what an account-closure request does), the Settings card `dashboard.pages.settings.data.*`, the signup line `auth.signup.retentionNote`, and Terms `termination.p3`. They state today's truth — no in-app account or contract deletion, closure is a request to `legal.entity.email` (from the registered address — Tebliğ 5/1), payment/consent and append-only records are kept **"while the retention reason continues"**, never "never deleted" (KVKK 4/2-d, 7/1; `/lawyer` read 2026-10-13, `Hazır Şablonlar/_oneriler/2026-10-13-gizlilik-saklama-okumasi.md`) — and **no invented periods**: only measured ones (signed PDF URL 300 s, IP hash pruned after two days on the next send). Changing what is stored or deleted (a deletion flow, a cleanup job, share-link expiry) means editing all four plus the fact table, and a `/lawyer` read. Settings carries no "Hesabı sil" button until a real flow exists — the link goes to `mailto:` instead.
  - **Second round, same day (2026-10-13).** The owner picked periods from the second `/lawyer` read (`Hazır Şablonlar/_oneriler/2026-10-13-saklama-sureleri-ve-guven.md`):
    - payments: while the contract exists, then 3 years after the last payment event;
    - unconsumed consents: 30 days;
    - operation runs: when their contract is gone;
    - `workspace_activity`: 12 months;
    - `llm_usage`: 90 days;
    - `admin_audit_log`: 3 years;
    - contract-creation counter: 2 days;
    - support mailbox: 12 months / KVKK requests 3 years.

    `private.purge_expired_records` enforces them monthly via pg_cron (`20261013120000`), so these periods are decided, not invented. A period that changes in the text changes in the migration too. Closure became an operator script with a runbook (`npm run close:account`, `docs/account-closure.md`), so `retention.p3` moved to option A.
  - In the same change, the signup Privacy checkbox became "okudum ve anladım" (KVKK Board principle decision 2026/347 calls "okudum, kabul ediyorum" unlawful for a notice), and `controller.p2` stopped calling the Policy part of the Terms. `llm_usage` is disclosed (`dataCategories.i5`, `purposes.i4`, `retention.r8`).
  - Trust badges (`dataTrust.*` via `DataTrustNote`, `auth.brandPanel.bullets.b4`, the Privacy "Kısaca" box `legal.privacy.summary.*`) make only the claims in `docs/trust-claims.md`, each with a source and a check. "Zero log" is deliberately not claimed (that file says why).
- **`legal.entity.*` is the single fill-in point** for the company identity, read by both legal documents *and* `/contact`; `LegalDocument`'s `dl` block skips empty rows, so filling a field in is a one-file edit with no text rewrite. Since 2026-09-30 Terms art. 1 also names the seller and the brand **in prose** (Paddle requires the legal name in the Terms, and a box under the sentence was not judged enough): the message carries `{ownerName}` / `{tradeName}` and `LegalDocument` passes both from `legal.entity` to every paragraph and list item, so the name is still typed in one place. `email` is `destek@sozlesmeai.com`, `tradeName` is `"SözleşmeAI"`, `ownerName` is the individual seller's full name (filled 2026-09-29); `address` was filled the same day and emptied again on the owner's decision, so the KVKK art. 10 launch blocker is open again (see "Open items"); every other field is `""` — `legalName` deliberately so, since no registered company exists yet and a brand name there would be a false entry. When a company is registered, `legalName` is filled and `ownerName` emptied.
- **`/contact` has a form since 2026-09-26** (Resend; see "Email — Resend"), with the `mailto:` address kept above it as a fallback. The form's "Gönder" is the page's one red action, so the address is no longer red. Both read `legal.entity.email` rather than a constant, and carries **no response-time claim**: there is no support team. Still missing: the error pages offer "go back" but no `mailto:` link carrying the reference code `errors.page.referenceHint` tells the user to share.
- **What these pages deliberately do NOT contain:** prices or credit counts (a third copy of a hand-synced number is how a migration makes the UI lie — `/about` states the policy and links to `/#pricing`); the words "credit" and "balance" in the Terms and the refund policy (owner's decision 2026-09-30 for the Paddle application — a payment is described as one contract's PDF; Terms `definitions.i6` and `plans.p4` were deleted without renumbering the remaining keys; the Privacy Policy still names the ledger records); a künye, founding year, team or "we" on `/about`; any mention of lawyer review; any future tense in the boundaries block (e-signature is cancelled, not deferred).
- **Navigation.** design.md §6.1 fixes the navbar at four items that are all landing *sections*, so **About and Contact are reached from the footer only**. `SiteHeader` is `"use client"` and uses `usePathname()` from `@/i18n/navigation`, with a local `NavLink` that renders a plain `<a>` on the landing and `<Link href={"/" + href}>` — i.e. `/tr#pricing` — everywhere else; without that split every menu item on a `(site)` page just appends a dead fragment. Same ternary for the brand lockup; the skip link stays a plain `<a href="#main">`. In the footer, `HREFS` renders `#`-prefixed entries as plain `<a>`. **If there is no page behind a link, don't add the link at all** (the rule that deleted Reminders).
- Route group names never reach the URL, but `.next/types` is generated from the route tree and goes stale when a route moves — `TS2307: Cannot find module '…/(legal)/terms/page.js'` until a `next build`/`next dev` regenerates it. Don't read that as a broken import.

## Server errors — `hata.md`

**No error monitoring is configured** (no Sentry/Datadog/etc.), but server errors are not confined to terminal scrollback: `src/lib/dev/error-log.ts` appends each one to a gitignored `hata.md` at the repo root, and `src/lib/dev/known-errors.ts` prints a documented fix next to it when the error matches a known one. Dev-only (Vercel's filesystem is read-only), and it never throws.

- **Two feeds, and the split matters.** `src/instrumentation.ts`'s `onRequestError` catches what Next itself catches (anything reaching an `error.tsx` boundary); everything the app swallows in its own `try/catch` (the PDF route's four branches, every LLM route, `toPublicError`, `withApiErrors`) has to report from the call site via `logAppError`, a drop-in for `console.error`.
- Entries are deduplicated by a `<!-- fp:… -->` fingerprint computed from scope + normalised message — **not** the stack, whose line numbers shift on every dev recompile — so a hand-written solution is never overwritten and a render-time error cannot start a write→refresh→error loop. Business-rule refusals (`insufficient_credits`, `not_found`) are filtered out; `forbidden` is not, because an RLS bug can hide there.
- **One entry class is not a code defect and reads exactly like one:** `ReferenceError: <name> is not defined` on a render, with a stack pointing into `.next/dev/.../chunks` rather than at your source. That is the hot-update skew the i18n section documents for `MISSING_MESSAGE`, applied to an ordinary JS binding — a multi-file edit made while `next dev` is running can land a call in one write and its `import` in the next. `tsc` and `next build` are the authority; a genuinely missing import fails `tsc` with "Cannot find name".
- The 404/error pages (`src/app/[locale]/{not-found,error}.tsx`, `src/app/global-{not-found,error}.tsx`, `src/app/[locale]/(app)/{not-found,error}.tsx`, shared presentation in `src/components/feedback/status-view.tsx`) deliberately avoid claiming "our team has been notified", since that would be false. Update that copy once monitoring exists.

## Product principles

- **AI output is never shown as automatically "final".** Draft / review / approved states are visually distinct (design.md §8); every output is editable and subject to user approval.
- Unknown information is **never fabricated**; missing or ambiguous fields are marked explicitly (PRD FR-04).
- The risk/consistency check is not legal advice or a validity guarantee (PRD FR-07).
- **Signing is out of scope and not planned** (2026-09-13): electronic signatures, secure-link signing by the counterparty, signature-status tracking, signed-document archive. A *cancellation*, not a deferral — nothing here is ever marked "coming soon" and no surface may promise it. The product's job ends at the PDF. **Don't confuse this with the wet-ink signature block** at the foot of the document and the PDF (`partyLabels()`, the `signature` fragment, `signatureColumn`, the `document.signature*` keys) — that is part of the printed contract and it matters *more* now that the app will never sign anything.
- **Petitions (`dilekçeler`) are CANCELLED, not deferred** (2026-09-18) — the signing rule applied a second time, so the roadmap item and all of its copy were removed rather than moved. The same decision took the `resignation` template with it, along with its contract-type code, its `REGISTRY` field set, its interview field labels, its `hr` template category and the `contract_types` row (`20260918120000_remove_resignation_contract_type.sql`, which refuses to run if any contract still carries that type). Reviving petitions means writing all of it again; nothing was left commented out.
- **Still out of MVP scope but merely deferred:** an advanced client portal. Don't present it as available in primary navigation (design.md §7.1); "coming soon" is allowed here, unlike the cancelled items.
- **A nav item with nothing behind it gets deleted, not stubbed.** "Reminders" was removed because no table, DAL function or action existed behind it, so under no condition could it show content (design.md §7.1).

## Project

AI-powered **contract SaaS**: the user describes their needs in natural language, the system asks for missing information, generates an editable contract draft, converts it to PDF, and archives it.

Three documents precede the code and are read rather than re-derived:

- **`design.md`** (English) — Design system. Color tokens, typography, landing sections, the dashboard, contract screen, admin panel, button/status system, responsive rules, design QA list in §12. Ready to implement and binding. Originally authored in Turkish; translated to English in place — the section numbering (§1…§13) is unchanged, so every `design.md §N` cross-reference elsewhere in this file still resolves.
- **`prd.md`** (English) — Product requirements. **Cut off in FR-08 (PDF)**: No written requirements for archiving, sharing, credit accounting, and admin panel; only mentioned in the §3 MVP scope list. Ask the user before making assumptions in these areas.
- **`ai-contract-interview-engine.md`** (Turkish, repo root) — the interview engine's specification, **cited by section number from the code** (`spec §7`, `§8`, `§9`, `§11`, `§15`, `§16`, `§17`, `§23`, `§29`, from `interview/*`, `src/lib/ai/*`, `src/lib/admin/dal.ts`). **Do not renumber its sections and do not translate it** — the numbering is the contract between the document and those comments. It was deleted collaterally by a UI commit once and nothing broke, because nothing imports it: every `spec §N` reference simply dangled until it was restored byte-identical on 2026-09-24. Deliberately **jurisdiction-agnostic**; the Turkish-law procedure is `docs/legal/drafting-flow.md`.


## Architecture (stack notes)

**Next.js 16.3.4 + React 19 + TypeScript + Tailwind v4 + shadcn/ui (Radix) + next-intl.**

Next.js 16 is different from your tutorial. Read the relevant guide under `node_modules/next/dist/docs/` before writing code. Here are some things it has bitten off on:

- **`middleware.ts` is now `proxy.ts`.** The file is `src/proxy.ts`, export name is `proxy` or default. The function is the same.
- **`params` is a Promise** — `const { locale } = await params`.
- **`PageProps<'/[locale]'>` and `LayoutProps<'/[locale]'>` are global type helpers; don't write your own props interface. - Readable without locale prop-drilling via `next/root-params` (in Server Components).

**Detail that does not fit here lives in `docs/`** and is named from the section it belongs to: `legal/` (the contract-lawyer agent's notebook), `seo/` (the SEO agent's), `prompts/`, plus `pdf-render.md`, `brand-assets.md`, `deploy-vercel.md`, `supabase-ops.md` and `email-resend.md`. The rule always stays in this file; the mechanism behind it may not.


## Design guidelines (non-negotiable)

Essence of design.md §1, §3, §5, and §12. These are priorities when writing a screen:

- **Red is not a decorative color, but an indicator of action and importance.** Overall ratio: 60% light neutral / 25% dark / 10% gray / **5% red**. Do not expose the user to multiple red CTAs simultaneously.
- **Each screen has only one primary action.**
- **Forbidden visual language:** purple-blue neon "AI" palette, gradients, neon glow, glass effects, overly rounded toy cards, robot/brain/magic wand images, 3D illustrations that do not support the content.
- **Border is dominant over shadow.** Single shadow `shadow-card`; radius 8–12 px (`--radius: 10px`), 16–20 px only in large marketing areas. - Icons are line-based and have the same stroke weight (`lucide-react`).
- Do not write text that includes legal guarantees or claims of a "completely error-free contract".

When you finish a screen, go through the **QA list in design.md §12** one by one.

## Dark surfaces are NOT dark mode

The `ink-950` / `ink-900` fields in design.md (navbar, hero, sidebar, final CTA, left panel of the contract screen) are **brand surfaces** that live inside the open theme. Write them with open utilities like `bg-ink-950`; not with `dark:`.

The line `@custom-variant dark (&:is(.dark *))` in `globals.css` is intentionally left: it binds the `dark:` variant to a `.dark` class that is never added, so `dark:` classes from shadcn components remain dead. **Do not delete** — if deleted, Tailwind v4 falls back to `prefers-color-scheme` and the palette silently breaks for visitors whose OS is in dark mode.

Tailwind's built-in `stone` palette is also deliberately cleared (`--color-stone-*: initial`). Writing an off-palette shade (e.g. `stone-500`) then generates no class at all — visibly broken is preferred over silently wrong.


## Folders (original annotated tree)

```
src/app/[locale]/ # root layout here (html/body), all routes under
src/app/[locale]/style-guide/ # internal design reference, non-i18n
src/components/landing/ # landing sections, each a separate component
src/components/ui/ # primitives (button, status-badge) according to design.md §10
src/i18n/ # routing, navigation, request configuration
src/proxy.ts # locale detection (formerly middleware)
src/lib/contracts/templates/ # ready-made template registry (data, not components)
src/components/templates/ # template gallery, fill-in form, live preview
src/lib/contracts/document-model.ts # one document model, shared by preview and PDF
src/lib/contracts/form-requirement.ts # form-requirement kinds (TS mirror of a CHECK, not of the data)
src/lib/contracts/interview/    # interview engine core — pure, no React, no server-only
src/lib/ai/interview-tool.ts    # interview tool schema + zod mirror
src/lib/ai/interview-turn.ts    # one interview turn; route AND server action share this body
src/lib/ai/interview-prompts.ts # layered system prompt (§23); volatile block LAST
src/lib/ai/draft-tool.ts        # draft tool + prompt (Anthropic path)
src/lib/credits/reasons.ts # credit_ledger.reason label allowlist (user + admin)
src/lib/ai/suggest-tool.ts # AI clause-suggestion tool + locale-aware system prompt
src/lib/email/ # Resend: config, send, layout (shared shell), templates
supabase/templates/ # auth email templates, pasted into the Supabase dashboard by hand
messages/{tr,en}.json # ALL visible text
```

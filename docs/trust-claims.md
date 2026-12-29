# Trust claims — what the UI promises and how each promise is checked

2026-10-13 (Txt.md Phase 1F). The owner's request was a "zero log / zero retention" declaration. **It is not made** (see the last section). The Service makes only claims that can be checked in this repository or in the live project. Every claim is listed here with its source, how to check it, and when it was last checked. All wording comes from the `/lawyer` read `Hazır Şablonlar/_oneriler/2026-10-13-saklama-sureleri-ve-guven.md` (e). If you change a claim, change its text through `/lawyer` too.

**A failing test or check means the claim is false.** Either revert the code or change the text. Never weaken the test.

## Where the claims appear

| Surface | Key(s) | Claim |
| --- | --- | --- |
| Signup/login brand panel (`auth-shell.tsx`) | `auth.brandPanel.bullets.b4` | C3 |
| `/contracts/new` below the input (`new-contract-workbench.tsx`) | `dataTrust.ai.*` | C4 |
| Dark interview panel (`interview-panel.tsx`, compact) | `dataTrust.ai.title` | C4 |
| `/contracts/new` "Hazır şablonla başla" area (`new-contract-workbench.tsx`) | `dataTrust.templates.*` | C5 |
| Template form page (`templates/[templateId]/page.tsx`, compact) | `dataTrust.templates.title` | C5 |
| Privacy Policy "Kısaca" box (`legal.privacy.summary.*`, `LegalDocument`) | i1–i6 | C1, C4, C5, C3, —, C7, — |

Nothing is added to the A4 document. Preview and PDF share `document-model.ts` and carry no badge.

## The claims

| # | Claim (short) | Source of truth | Automated check | Manual check | Last checked |
| --- | --- | --- | --- | --- | --- |
| C1 | The database and file storage are in the EU (Ireland). Hosting, AI, e-mail and payment providers process data outside Türkiye and the EU. | Supabase project `oiwhiabqcfjelawnuivc`, region eu-west-1 (`docs/supabase-ops.md`); providers in Privacy `processors` / `transfers` | — | Read the project region in the Supabase dashboard. The claim deliberately does **not** say "data stays in the EU": Vercel's region is not pinned in the repo (default `iad1`), and Anthropic is in the US. | 2026-10-13 |
| C2 | The PDF is produced on the server the app runs on, without sending the contract to a separate PDF service. | `src/lib/pdf/provider/{local,serverless}.ts` (headless Chromium, no remote renderer); the render page blocks every non-`data:/about:/blob:` request (`src/lib/pdf/render.ts`) | — | `grep -rn "fetch(\|https://" src/lib/pdf` finds no remote renderer. Wording "uygulamanın çalıştığı sunucuda", never "kendi sunucusunda". | 2026-10-13 |
| C3 | No advertising, profiling or third-party tracking cookies or analytics in the app. | `package.json` (no analytics package); cookies `NEXT_LOCALE`, `active_workspace`, `sb-*-auth-token*` | `tests/e2e/trust.spec.ts`: no third-party request on `/tr`, `/tr/privacy`, `/tr/signup` and a guide page; every cookie is a known first-party name | The Lemon Squeezy checkout is LS's own page and is out of scope. The text says so. | 2026-10-13 (e2e green) |
| C4 | What you write is sent to the AI provider (Anthropic) only when you start an AI action, and only that contract's content. | `getLlmProvider()` call sites: `api/contracts/[id]/{turn,draft,review,suggest}/route.ts`; `lib/ai/interview-turn.ts`, called from `api/contracts/[id]/{interview,guided}/route.ts` and `createContractAction` (first turn after "Devam et") | — (no logged-in e2e by rule) | `grep -rln "getLlmProvider(\|interview-turn" src`: every caller must be a route or action the user triggers. A new caller on a page load, cron or webhook makes C4 false. | 2026-10-13 |
| C5 | The template form does not use AI, either while you fill it or when the draft is created. AI is used only if you later ask for it. | `createFromTemplateAction`, `src/components/templates/*`: no import from `src/lib/ai`, no `fetch` | — | `grep -rn "lib/ai\|fetch(" src/components/templates src/actions/templates*` finds nothing. | 2026-10-13 |
| C6 | Contract text, versions and chat are visible only to workspace members. Platform admins see titles, status, profiles and payment and usage rows, not contract text. | RLS policies (`pg_policies`); Privacy `security.i1` | `supabase/checks/security_assertions.sql` (1, 6, 12–15) | `select tablename, policyname from pg_policies where schemaname = 'public' and qual ilike '%is_platform_admin%'` must not list `contract_versions`, `contract_messages`, `contract_findings`, `contract_documents` or `contract_interviews`. A share link opens title, latest version and PDF to whoever holds it, and the text says so. | 2026-10-13 |
| C7 | Retention periods are enforced: a monthly periodic destruction deletes expired rows, and every run and every account closure is recorded. | `20261013120000_retention_purge.sql` (`private.purge_expired_records`, pg_cron `retention-purge`, `public.record_account_closure`); `scripts/close-account.mjs` | `trust.spec.ts`: "Kısaca" box + retention rows visible. `security_assertions.sql` 16–18: purge not callable by API roles, cron job active, append-only exception closed to `service_role`. | After the 1st of each month: `select * from cron.job_run_details order by start_time desc limit 3` and the newest `admin_audit_log` row with `action = 'retention_purge'`. | 2026-10-13 (assertions green; purge proven in a rolled-back transaction; closure run on a test account) |

C6 is stated in the Privacy Policy only. There is no in-app badge for it, because the lawyer read found the short form ("Sözleşmen yalnızca çalışma alanına görünür") overstated.

## Why there is no "zero log" claim

These facts make it false today:

- Contracts, versions, chat and PDFs are **stored** while the account is open (that is the product).
- Content is **sent to Anthropic** for every AI action. Anthropic's retention follows its own terms, and there is no zero-data-retention agreement.
- `llm_usage` (token counts, 90 days), payment and consent rows (3 years after the contract is gone), and the append-only logs are kept on purpose (Privacy "Saklama süreleri").
- Vercel and Supabase keep their own request logs.

For a truthful "geçici işleme / kayıt tutulmaz" claim, all of these would be needed:

1. A mode that does not save the contract: no `contracts`/`contract_versions` rows, and the PDF is streamed without going to Storage.
2. A signed zero-data-retention agreement with the AI provider, in place before the claim is printed.
3. Host and database request logs reduced to what is necessary and disclosed.
4. A `/lawyer` read and the same treatment as above: source, automated check, manual check.

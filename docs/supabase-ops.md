# Supabase — projects, connections, applying a migration

The rules live in `CLAUDE.md` → "Database security". This file holds the operational half:
which project, which connection, and how a migration actually gets applied from here.

## Two projects, one of which must never be touched

**The live project is `oiwhiabqcfjelawnuivc`** (name `sozlesmeai`, region **eu-west-1 /
Ireland** — which is what makes the "AB (İrlanda)" claim in `legal.privacy` true), and it
is what the local env points at.

⚠️ **An earlier project `yfqhtoyhfwxxyaihlnnu` still exists and must never be a `db push`
target.** Its migrations were applied through MCP, which stamps its own timestamps, so the
remote versions do not match the repo filenames and a push would try to re-apply
everything.

## Why `db push` is the right tool here

All migrations were applied to the live project in one
`npx supabase db push --db-url <session pooler URI>`, so
`supabase_migrations.schema_migrations` matches the repo filenames one-for-one. No
`supabase/config.toml` and no `supabase link` were needed — `--db-url` alone locates
`supabase/migrations/`, which is why that file is deliberately absent from the repo.

⚠️ **Applying a migration through MCP is `execute_sql` + a hand-written
`supabase_migrations.schema_migrations` row carrying the repo filename's exact version —
never a bare `apply_migration`**, which stamps its own timestamp and would drop this
project into the state described above, permanently costing it `db push`.

## The connection that works from this machine

- **Session pooler, port 5432**, host `aws-1-eu-west-1.pooler.supabase.com`, user
  `postgres.<ref>`.
- The **transaction pooler on 6543 is not for DDL**.
- The direct `db.<ref>.supabase.co` host is **IPv6-only and unreachable here**.
- The assertions run without psql:
  `npx supabase db query --file supabase/checks/security_assertions.sql --db-url …`
- The two `auth.users` triggers and the three `storage.objects` policies survive a push
  unchanged, because the pooler connects as `postgres` — the same role MCP uses.

## The MCP server

`.mcp.json` registers the hosted HTTP endpoint with OAuth; no personal access token is
stored. Two query parameters are load-bearing:

- `project_ref=oiwhiabqcfjelawnuivc` puts the dangerous old project outside the server's
  reach entirely.
- `features=database` keeps the tool surface at `execute_sql`/`apply_migration` rather than
  also handing it account, branching and edge-function powers on a live project.

`read_only` is deliberately absent — DDL has to run.

On 2026-10-13 `execute_sql` sometimes answered `Invalid or expired requestState` for a statement containing `delete`, with nothing applied. Check (`to_regprocedure`, `schema_migrations`), then send it again.

## Retention purge and account closure (2026-10-13, `20261013120000`)

- **Monthly purge:** `private.purge_expired_records(p_dry_run boolean default true)`, scheduled by pg_cron as `retention-purge` (`0 3 1 * *`, runs as `postgres`). The periods are in the migration header and in the Privacy Policy `retention` table. Change both together.
  - `select * from private.purge_expired_records(true)` counts and deletes nothing.
  - A real run writes one `admin_audit_log` row (`action = 'retention_purge'`) with counts per table (Yönetmelik 7/3).
  - After the 1st of each month, read `cron.job_run_details`.
  - To prove the delete path without deleting: run `select * from private.purge_expired_records(false)` inside `begin; … rollback;`. This was done on 2026-10-13: 4 orphaned run rows + 7 counter rows + 1 audit row, all rolled back.
- **The one append-only exception:** `private.tg_append_only()` lets a DELETE through only when `app.retention_purge = 'on'` (transaction-local) **and** `current_user = 'postgres'`. Only the purge function sets the flag. `service_role` with the flag set is still refused by the trigger itself (Assertion 18). UPDATE and TRUNCATE are never let through.
- **Account closure:** `scripts/close-account.mjs` + `public.record_account_closure` (service_role only). The runbook is `docs/account-closure.md`.


---

_The sections below were moved verbatim from `CLAUDE.md` on 2026-09-29._

## Database security

Supabase/PostgREST, no `DATABASE_URL`, no ORM — every DB access goes through `@supabase/supabase-js` (`.from()`/`.rpc()`), parametric by construction. **Writing a migration file is not applying it**: apply it, then re-run `supabase/checks/security_assertions.sql`. The two-day gap between writing and applying the 2026-09-08 hardening pass was not free — the app called RPCs that did not yet exist and the contract chat failed on every message with a generic "Mesaj gönderilemedi", because `contract-workspace.tsx` collapses any non-2xx into that one string.

**The live project is `oiwhiabqcfjelawnuivc`** (eu-west-1 / Ireland, which is what makes the "AB (İrlanda)" claim in `legal.privacy` true) and `npx supabase db push` is the right tool for the next migration. ⚠️ **Two traps can permanently cost this project `db push`, and both are in `docs/supabase-ops.md` — read it before applying anything**: the older project `yfqhtoyhfwxxyaihlnnu` must never be a push target, and a migration applied through MCP goes `execute_sql` + a hand-written `schema_migrations` row, **never a bare `apply_migration`**. That file also holds the only connection that works from this machine, the `.mcp.json` parameters that fence the old project off, and the procedure for suspending the append-only triggers.

- **Tenant isolation.** RLS is on for every `public` table; `private.*` SECURITY DEFINER helpers (`workspace_ids_for_current_user`, `current_workspace_role`, `is_workspace_admin`, `coworker_ids`, `is_platform_admin`) break the `workspace_members` RLS-recursion trap (42P17) — **never inline a policy that queries its own table**, add a helper in `private` instead. `contract_documents`/`contract_findings` carry a **composite FK** to `(contract_versions.id, contract_id)`, not just `version_id`, which is what stops a forged `contract_id` + someone-else's `version_id` pairing. `contract_documents.storage_path` is **not client-writable in practice**: `tg_contract_documents_normalize_path` recomputes it from `contract_id`/`version_no` on every insert/update, which is what makes the public `/s/[token]` page's `storage_path`-based signed URL trustworthy.
- **`src/lib/supabase/types.ts` is generated BUT hand-annotated — diff, never overwrite.** Its header says "regenerate when the schema changes"; taken literally that destroys the explanatory comments no generator produces (the composite-FK notes citing `20260908100000`) and at least one deliberate divergence (`contract_documents_version_fkey`, see "Open items"). Run `generate_typescript_types`, **diff, apply only the real differences** — a typical diff is two lines against ~950.
- **Least privilege.** No `app_user`/`migration_user` pair to create: the project maps 1:1 onto Supabase's roles — `authenticated`/`anon` (JWT roles, no DDL, grants + RLS only) are the CRUD role, `postgres` (MCP/CLI only, never application code) is the migration role, and `service_role` (bypasses RLS) is the one to keep rare: used in exactly one file, `src/lib/supabase/admin.ts`, from two justified call sites (`s/[token]/page.tsx`, for `createSignedUrl` only; and `api/paddle/webhook/route.ts` since 2026-09-30 (moved from `api/webhooks/paddle` on 2026-10-01), which has no session at all and calls only `service_role`-only RPCs: the two payment RPCs and the two webhook-event RPCs). `eslint.config.mjs` enforces that with `no-restricted-imports`, so a new call site must be justified rather than just added. `alter default privileges` closes new tables/sequences/functions to `anon`/`authenticated`.
  - `contracts` is UPDATE-able by `authenticated` only on `title`, `contract_type`, `status`, `archived_at`, and `workspaces` only on `name` (column grants, `20261010120000`; Assertion 14). The update policies filter rows, not columns: before this an editor could rewrite `created_by`/`workspace_id`/`current_version_id` and a workspace admin `owner_id`/`is_personal`. `contract_findings` has no direct write grant at all — only `replace_contract_findings` (Assertion 15).
  - **Role guards fail closed (2026-10-09, `20261009120000`).** Four SECURITY DEFINER RPCs checked `if private.current_workspace_role(ws) not in ('admin','editor') then raise`. For a non-member the role is NULL, `NULL not in (...)` is NULL, and plpgsql treats `IF NULL` as false — the raise was skipped and any signed-in user who knew a contract UUID (every share-link recipient) could write versions to it, burn its AI quota, add consents and stamp its paid PDF as delivered. Positive `in (...)` policies were unaffected. Write `if coalesce(private.current_workspace_role(ws) in (...), false) is not true`. Assertion 12 greps for the bad form; block 13 calls the five contract-writing RPCs as a stranger (and a viewer, if one exists) inside a rolled-back transaction and expects 42501. Live check on 2026-10-10 before the fix: no foreign `contract_versions`, run or consent rows.
  - `profiles` is UPDATE-able by `authenticated` only on `full_name` and `locale` (column grant, `20261002100000`; Assertion 11). A table-level UPDATE let any signed-in user rewrite `profiles.email`, which the share mail (sender/reply-to) and the payment mail (recipient) read.
  - That pass only covered tables created **after** it; `20260913180000_revoke_unusable_write_grants.sql` removed the older "grant everything to `authenticated`" leftovers. Most were inert (no policy → RLS refuses regardless of the grant), but **`TRUNCATE` was not: RLS does not apply to TRUNCATE at all**, so the privilege was the only thing in the way — the append-only tables had their `_no_truncate` triggers, the rest were protected only by PostgREST never exposing TRUNCATE over HTTP. Assertion **7** now fails any future grant that reintroduces it.
- **Append-only audit tables.** `contract_operation_runs`, `workspace_activity`, `admin_audit_log` reject `UPDATE`/`DELETE`/`TRUNCATE` at the trigger level (`private.tg_append_only`, statement-level, fires for `service_role` too). No application connection gets around it — but the **table owner does**: `postgres` can `alter table … disable trigger`, and that is the role MCP and the SQL editor connect as. So it is a guarantee against the app, not against a maintainer at the console; it was suspended deliberately once, to purge two test accounts. **If that happens again, re-enable inside the same transaction and prove it with a `delete … where false` that raises `append_only`** — reading `pg_trigger.tgenabled` is not proof. Consequence for the schema: `actor_id`/`contract_id` are **plain `uuid` columns, not cascadable FKs**, so a deleted contract or profile never rewrites a historical row; `workspace_id` *is* a real FK on `credit_ledger` and `workspace_activity` (`on delete restrict`), as is `workspace_activity.actor_id → profiles` (it served the `profiles(full_name)` embed of the activity card, removed 2026-12-30). Those two are why deleting a user is a multi-step operation and never a cascade. Run `security_assertions.sql` after any migration touching these tables or adding a SECURITY DEFINER function.
- **Telemetry is not an audit table.** `llm_usage` is deliberately shaped differently: **no append-only trigger**, because telemetry grows by volume and must stay prunable. What locks it down is the absence of policies — SELECT is platform-admin only, and there is no INSERT/UPDATE/DELETE policy at all, so no application connection can touch a row. `workspace_id` is a real FK (`on delete restrict`), `contract_id` a plain `uuid`, as on `credit_ledger`. Writes go through `record_llm_usage()`, which checks membership and caps absurd values; it is granted to `authenticated`, so a malicious user *can* write fake token counts — accepted, because **this is cost telemetry, not billing**, and no money moves on it (the service-role upgrade path is written in the migration). `admin_llm_usage_summary()` aggregates in SQL rather than JS and, being a `returns table`, has **every column qualified with `u.`** — the 42702 trap below; don't remove the qualifiers.
- (2026-10-02: `paddle_webhook_events` and its two RPCs were dropped in `20261002110000`; Assertion 9 now lists only the two payment RPCs.) **Payment integrity (since 2026-09-30).** `contract_payments` and `pdf_payment_consents` have a SELECT policy only; nothing but `record_contract_payment` / `record_contract_refund` (granted to `service_role` only — Assertion 9) writes or revokes a payment, `record_pdf_consent` writes a consent for the caller only, `mark_pdf_delivered` stamps the first delivery once. `contract_payments.paddle_transaction_id` is unique, which is the webhook's payment-level idempotency; since 2026-10-01 `paddle_webhook_events.event_id` (written by `record_paddle_webhook_event`, read by `paddle_webhook_event_seen`, both `service_role`-only — Assertion 9) is the event-level one in front of it. Assertion 5 fails if any write policy appears on the payment, consent, run-counter or webhook-event tables.
- **Credit integrity (history — the credit tables and functions were dropped on 2026-09-30 in `20260930120000_remove_credits_paddle_payments.sql`; the append-only triggers were dropped in the same transaction as the table).** `workspace_credits.balance >= 0` is a DB-level `CHECK`, not application logic. `credit_ledger.idempotency_key` (unique, nullable) makes `consume_credits`/`refund_credits`/`admin_add_credits` safe to retry. `contract_versions` has **no direct INSERT grant** for `authenticated` — the only way to create a version is `create_contract_version(contract_id, sections, source, idempotency_key)`, which locks the parent `contracts` row, computes `version_no`, deducts credit and inserts in one transaction, so there is no "credit spent, version write failed" gap. `can_afford` is a pre-flight gate only; the authoritative deduction is `consume_credits` inside the RPC, and zero-cost operations still write an `amount = 0` row. `refund_credits` matches the consume row on `workspace_id` **and** the idempotency key — the key-only lookup it shipped with let an admin/editor of one workspace mint a refund into their own workspace from another workspace's key.

  **Don't name a column after an OUT parameter of the same function.** `create_contract_version` is declared `returns table (version_id, version_no, balance)`, which puts those names in scope as plpgsql variables; its body read `max(version_no)` unqualified, plpgsql refused the ambiguity with 42702, and the RPC raised on **every** call for three days while `contract_versions` stayed empty. Fixed by qualifying the column (`cv.version_no`) in `20260911150000_fix_create_contract_version_ambiguity.sql`; the OUT names were deliberately **not** renamed, since the PostgREST response shape and `createContractVersionResultSchema` depend on them. `get_shared_contract` uses the same pattern safely — `language sql`, every column alias-qualified.

  **Don't write `tg_credit_ledger_apply()` as a single upsert again.** It used to materialize the balance with `insert … on conflict do update set balance = balance + excluded.balance`. Postgres evaluates CHECK constraints on the **proposed insert tuple**, before conflict resolution — `ON CONFLICT` only catches unique/exclusion violations — so once `workspace_credits_balance_nonneg` went live, every negative `amount` was tested as `(workspace_id, -1)` and raised 23514, failing *every* paid operation even on a workspace with credits to spare. The trigger now ensures the row (`values (workspace_id, 0) on conflict do nothing`) and then `UPDATE`s it. A real overdraw still raises 23514, but nothing reaches it: `consume_credits` raises `insufficient_credits` (P0001 → HTTP 402) first.
- **Error handling.** `src/lib/db/errors.ts` (`toPublicError`, `DbError`) and `src/lib/db/safe.ts` (`dbQuery`, `dbRpc`, `withApiErrors`) are the *only* place a Postgres/PostgREST error is translated for a client response — never `error.message` directly. Classification is by SQLSTATE (`PG_CODE_MAP`) plus a narrow allowlist of this project's own `raise exception '<label>'` strings (`MESSAGE_ALLOWLIST`); anything outside it is logged server-side with a short `reference` code and returned as `generic`. Extend the allowlist when a new RPC introduces a label, never by matching Postgres's own generated text.
- **Input validation at the DB boundary.** `src/lib/db/schemas.ts` is a second, narrower Zod layer than `src/lib/validation.ts` — the latter is form/UX validation returning i18n keys (deliberately not Zod, see its header comment); `db/schemas.ts` is what a route or action parses a route param, header or RPC argument through immediately before it reaches Supabase.

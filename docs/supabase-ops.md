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

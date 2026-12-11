# SözleşmeAI — AI-Powered Contract SaaS

The user describes their needs in natural language; the system prompts for missing information, generates an editable contract draft, converts it to PDF, and archives it. The site is Turkish-only.

## Source Documents

- **`CLAUDE.md`** — Working rules: architecture, design, billing, database and deployment constraints.
- **`docs/`** — The reasoning, history and incidents behind those rules (`CLAUDE.md` has the section → file table). Open items and launch blockers: `docs/open-items.md`.
- **`design.md`** — Design system (color, typography, section and screen designs, QA list). Binding.
- **`prd.md`** — Product requirements. Cut off in FR-08; no written requirements for archiving, sharing, payment accounting, and admin.
- **`ai-contract-interview-engine.md`** — Interview engine spec (Turkish), cited from code as `spec §N`.
- **`AGENTS.md`** — Next.js 16 is not the Next.js of older tutorials; read `node_modules/next/dist/docs/` before writing code.

## Getting Started

```bash
npm install
cp .env.example .env.local
npm run dev
```

Fill in at least the three Supabase values and `ANTHROPIC_API_KEY`. No payment provider is connected: the first PDF of an unpaid contract (299 ₺) answers 402 and the screen says payment is unavailable. Drafting, editing, previewing and the AI paths are free.

- <http://localhost:3000> → redirects to `/tr` (`/en/*` redirects to `/tr/*`)
- <http://localhost:3000/tr/style-guide> → internal design reference

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind v4 · shadcn/ui (Radix) · next-intl · Supabase · Anthropic · Puppeteer/Chromium · Gmail API (Google Workspace) · Playwright

## Commands

```bash
npm run build           # production build + TypeScript check
npm run lint
npm run check:i18n      # tr message keys + ICU token consistency
npm run check:templates # template structure (parties first, final_provisions last, tokens defined)
npm run check:pdf       # can Chromium print a PDF on this machine
npm run check:seo       # robots/sitemap/canonical/JSON-LD on the live site (GET only)
npm run check:email     # Gmail API service-account token + MX/SPF/DKIM/DMARC (sends nothing)
npm run test:e2e        # Playwright end-to-end suite (own dev server on port 3100)
```

The e2e suite covers the anonymous surface only; there is no logged-in test. See `CLAUDE.md` "Commands" for the full list.

## Status

All five phases are code-complete — skeleton and landing page, Supabase auth/workspaces/RLS, the contract screen and its AI paths, PDF/archive/sharing, and the admin panel. Production runs at <https://sozlesmeai.com> (deployed manually with `vercel deploy --prod`; see `docs/deploy-vercel.md`).

**AI paths:** `/interview` and `/draft` were verified end to end with live calls (2026-09-20). `/turn`, `/review` and `/suggest` have not yet completed a live call. All five share one Anthropic account and fail together if it runs out.

**Launch blockers** (`docs/open-items.md`): the `rental` template's deposit and term clauses need correcting, the seller address on the legal pages is empty, and no payment provider is connected (Lemon Squeezy is named in the copy but not wired).

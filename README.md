# AI-Powered Contract SaaS

The user describes their needs in natural language; the system prompts for missing information, generates an editable contract draft, converts it to PDF, and archives it.

## Source Documents

- **`design.md`** — Design system (color, typography, section and screen designs, QA list). Binding.
- **`prd.md`** — Product requirements. Cut off in FR-08; no written requirements for archiving, package/credits, and admin.
- **`CLAUDE.md`** — Architectural decisions, design rules, and resolved conflicts.
- **`AGENTS.md`** — Next.js 16 is not the Next.js of older tutorials; read `node_modules/next/dist/docs/` before writing code.

## Getting Started

```bash
npm install
cp .env.example .env.local
npm run dev
```

Fill in at least the three Supabase values and `ANTHROPIC_API_KEY`. No payment provider is connected: a PDF that the balance does not cover answers 402 and the screen says payment is unavailable.

- <http://localhost:3000> → redirects to `/tr`
- <http://localhost:3000/en> → English
- <http://localhost:3000/tr/style-guide> → internal design reference

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind v4 · shadcn/ui (Radix) · next-intl · Supabase · Anthropic · Puppeteer/Chromium

## Commands

```bash
npm run build      # production build + TypeScript check
npm run lint
npm run check:i18n # tr/en message parity + ICU token parity
npm run check:pdf  # can Chromium print a PDF on this machine
```

There is no test infrastructure yet; `npm run build` is the only type-safety gate.

## Status

All five phases are code-complete — skeleton and bilingual landing page, Supabase auth/workspaces/RLS, the contract screen and its AI paths, PDF/archive/sharing/credits, and the admin panel. Production runs at <https://sozlesmeai.vercel.app>.

**Standing caveat:** no LLM path has ever made a successful live call. The Anthropic account has no balance and all five AI routes share it, so they fail together. Everything else has been verified end to end.

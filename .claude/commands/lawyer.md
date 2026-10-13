---
description: Turkish-law contract review and drafting — audit templates, revise a clause, add a template, maintain the AI legal rules
argument-hint: "[audit [template] | clause <template> <article> | new <code> | prompts | watch [--since YYYY-MM-DD]]  (empty = full audit run)"
---

Run the `contract-lawyer` agent. Argument: `$ARGUMENTS`

With no argument, do a **full audit run** — every step 1–5 in the agent definition,
over all four active templates plus the disclaimer and `formRequirement.*` copy.
Otherwise do only the requested part:

| Argument | What to do |
| --- | --- |
| `audit` | Steps 1–2, then read the templates against `docs/legal/statutes.md` and write findings as `Hazır Şablonlar/_oneriler/<id>.tr.md` proposals. **No `.ts` edit.** A template id after `audit` narrows it to that one. |
| `clause <template> <article>` | Write or revise that one article (Turkish, the only locale) and apply it. Run the template gates. |
| `new <code>` | Add a template end to end, following `docs/legal/playbook.md` in order. Stop before applying any migration. |
| `prompts` | Only the legal rule blocks in `src/lib/ai/` — `TYPE_RULES_TR/EN`, `CORE_RULES_*`, `JURISDICTION_*`, and the numbered rules in `draft-tool.ts` / `suggest-tool.ts` / `prompts.ts`. |
| `watch [--since YYYY-MM-DD]` | Legislation watch (the agent's `watch` section): `npm run check:statutes`, triage, a `<date>-mevzuat-izleme.md` proposal and a `legal/watch-*` PR. Exit 0 → nothing is written. **No `.ts`, message or migration edit, no `--update-snapshots`.** |

Step 1 is not optional in any mode: `npm run check:templates` and
`npm run check:i18n` run **first**, before any reasoning about text.

The **Limits** section of the agent definition applies in every case. In particular:
never apply a migration or deploy (write the `.sql` and hand it over), no
legal-guarantee wording, no template for the four form-bound codes, no price figures,
no citation you have not verified this run, and nothing touching the factual claims
on `/terms`, `/privacy`, `/about` or `/llms.txt`.

When the run is finished, prepend an entry to `docs/legal/log.md` and update
`docs/legal/state.json`.

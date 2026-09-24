# Legal notebook

Working notes for the `contract-lawyer` agent (`.claude/agents/contract-lawyer.md`,
invoked as `/lawyer`). This folder is the agent's memory between runs; the code is
the source of truth.

Everything here is **English**. Contract clause text is not — `content.tr` is
Turkish, `content.en` is its article-for-article twin, and both are drafted under
**Turkish law**.

| File | Answers |
| --- | --- |
| `drafting-flow.md` | **How do I go from a stated need to a finished contract?** Eight steps, from the form gate to delivery, as a legal layer over the pipeline that already exists. Start here. |
| `statutes.md` | *What does the law say?* The citation register — one row per provision the product actually relies on, with its verification status. Nothing gets cited in shipped text until its row says `verified`. |
| `clause-library.md` | *What must each article contain?* Per article key: substance, the provision that constrains it, known traps. Patterns, **not** a second copy of the shipped text. |
| `playbook.md` | *How do I change the repo?* Ordered checklists: adding a template, revising an article, adding an article, changing a form requirement, editing the AI legal rules. |
| `log.md` | Run journal, newest first. |
| `state.json` | Machine-read state: last run, per-template audit status, open items. |

One more document lives **outside** this folder and is required reading next to
`drafting-flow.md`: `ai-contract-interview-engine.md` at the repo root. It specifies
the interview *mechanism* — ranking, contradiction detection, readiness — and
`src/lib/contracts/interview/*` cites it by section number (`spec §7`, `§9`, `§11`,
`§15`, `§16`). It is deliberately jurisdiction-agnostic and must not be renumbered or
translated. It is the mechanism; `drafting-flow.md` is the law.

## Where the legal surfaces live

Legal knowledge in this repo is spread over seven layers. Nothing keeps them in
sync automatically, which is why the agent exists.

| Layer | Path | Example |
| --- | --- | --- |
| **Policy (authoritative)** | `supabase/migrations/20260914100000_contract_type_form_requirement.sql` | which contract type needs which form; TBK art. 237 / 583, TTK art. 595 |
| Type mirror | `src/lib/contracts/form-requirement.ts`, `src/lib/contracts/interview/codes.ts` | the CHECK's **value set** only, never the mapping |
| Template text | `src/lib/contracts/templates/{rental,employment,nda,service}.ts` | TR + EN article bodies; the venue-clause rationale sits in a block comment above `final_provisions` in each |
| Interview registry | `src/lib/contracts/interview/registry.ts` | nine types × field sets; the TBK art. 583 note on the surety field set |
| AI prompts | `src/lib/ai/interview-prompts.ts` (`TYPE_RULES_TR/EN`, `CORE_RULES_*`, `JURISDICTION_*`), `draft-tool.ts`, `suggest-tool.ts`, `prompts.ts` | one sentence of substantive law per contract type |
| User copy | `messages/{tr,en}.json` → `formRequirement.*`, `legal.*`, `dashboard.contractScreen.document.*` | the form warnings and the document disclaimer |
| Prose rationale | `CLAUDE.md` ("Form requirements", "Ready templates"), `Hazır Şablonlar/_oneriler/*.md` | why there is no venue clause |

## The gate

`npm run check:templates` (`scripts/check-templates.mjs`) — plain Node, no app, no
DB, no network, in the `check-i18n` / `check-pdf` / `check-seo` family. It asserts
what used to be comment-only:

- the first article is `parties` and the last is `final_provisions`, in both locales
- TR and EN article keys are identical and in the same order
- every `{{token}}` names a declared field; so does every `omitWhenEmpty` and `titleField`
- every `titleKey` / `labelKey` / `placeholderKey` / `nameKey` / `descriptionKey`
  resolves in **both** message files
- no legal-guarantee wording and no venue clause in any article body

It deliberately does **not** query the database. Instead it prints each template's
article keys so they can be diffed against `contract_types.section_keys` with one
read-only query:

```sql
select code, section_keys, form_requirement from contract_types order by code;
```

## Out of scope for this notebook

- Prices, credits, packs — `operation_costs` and the message files own those.
- Search visibility — that is `docs/seo/` and the `seo-geo-aeo` agent.
- The *design* of legal pages — `design.md` owns it; this notebook owns only whether
  their statements are true.
- Applying migrations, `db push`, deploys. The agent writes the `.sql` and stops.

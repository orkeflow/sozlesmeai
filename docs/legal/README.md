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
| Prose rationale | `CLAUDE.md` (rules) + this file ("Form requirements") and `docs/architecture.md` ("Ready templates"), `Hazır Şablonlar/_oneriler/*.md` | why there is no venue clause |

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


---

_The sections below were moved verbatim from `CLAUDE.md` on 2026-09-29._

## Form requirements — when the PDF is not enough

In Turkish law form freedom is the rule (TBK art. 12), so the PDF this product generates **is already a valid contract once it is signed** — the document's "not a guarantee of validity" line does not say the paper is void, it says we do not guarantee it. The risk lives in the *exception*: a handful of contract types are **void** unless made in a specific form.

- **`contract_types.form_requirement` is policy stored as data** (`20260914100000_contract_type_form_requirement.sql`), for the same reason as `operation_costs.per_contract_limit`: form rules follow legislation, legislation changes, and changing one type's requirement should be a migration rather than a deploy. Five kinds: `simple_written` (the default and the honest answer for most types), `written_mandatory`, `notarized`, `official_deed`, `handwritten_surety`. `src/lib/contracts/form-requirement.ts` mirrors **the CHECK's value set, never the mapping** — which type needs which form stays in the DB and the server reads it.
- **Four form-bound codes exist and deliberately have no template**: `real_estate_sale` (`official_deed`, TBK art. 237), `vehicle_sale` (`notarized`, Highway Traffic Act art. 20/d), `surety` (`handwritten_surety`, TBK art. 583 + the spousal consent of art. 584), `limited_share_transfer` (`notarized`, TTK art. 595). They exist so the model can *classify* the need and the screen can warn; the goal is to send the user to the right authority, not to produce that contract. The code is `limited_share_transfer`, not `share_transfer`, because art. 595 covers limited companies only — an anonim şirket share transfer needs no notary, and one code with one requirement would have been wrong for half the population. There is no type picker in the UI, so adding a code is **not** offering the user a product.
- **The warning is factual information, never a guarantee.** The existing disclaimer is untouched; design.md §1 and PRD FR-07 stand. The `written_mandatory` copy in particular must stay **conditional** — Labour Act art. 8/1 leaves employment contracts form-free and only art. 8/2 (one year or longer) and art. 11/1 (fixed-term) require writing, so the message describes a condition the user evaluates rather than asserting one about their contract.
- **Three surfaces, and only three.** A workbench `Alert variant="warning"` above the document (`.contract-form-notice`, in the `@media print` hide list); **one sentence appended to the document's existing disclaimer line**, in the preview *and* the PDF, so the two cannot drift; and a `ConfirmDialog` before PDF generation for the three kinds where the document alone is not enough (`requiresExternalForm()` — `written_mandatory` is excluded on purpose, since there the wet-signed printout *is* the required form and a dialog would be friction that prevents nothing). The şekil note goes next to the disclaimer and **not into the document body**: it is a note about the document, not a clause of it.
- **`requiresExternalForm()` is a type predicate, and that is load-bearing.** Callers build a message key from its result (`formRequirement.kinds.${kind}`) and `simple_written` has no such key, so a plain `boolean` made `tsc` type-check the cross-product and fail. The narrowing keys the message set to the kind set.
- **Staleness:** `propose_contract_type` can change the type mid-stream and `contract-workspace.tsx` deliberately never calls `router.refresh()`, so `/turn` emits a `contract_type` event carrying the requirement read from the dictionary server-side. It is emitted **only where the DB write succeeded** — the generic `tool` event also fires on a failed tool call, and reading the type from there would warn about a type the database rejected.
- `contracts-table.tsx` and `admin/contracts/page.tsx` read `CONTRACT_TYPE_CODES` rather than hand-copied code arrays that `tsc` could not check (an unknown code silently rendered "—"). With `propose_contract_type`'s enum also derived from it, that divergence is closed on every surface.

## Legal maintenance — the contract-lawyer agent and `docs/legal/`

Legal knowledge lives in **seven layers** — the `form_requirement` migration, the TS mirrors, the four templates' article bodies, `interview/registry.ts`, the legal rule blocks in four prompt files, `messages/*.json` (`formRequirement.*`, `legal.*`, the document disclaimer) and the prose in this file — with nothing keeping them in sync and every structural invariant existing **only as a comment** until 2026-09-24. `.claude/agents/contract-lawyer.md` (`/lawyer`) owns them; its notebook is `docs/legal/`, whose `README.md` says what each file answers and where each layer lives.

- **The failure mode it exists to catch is not the void contract, it is the misleading clause.** Form freedom is the rule, so the exceptions are already data (above). The dangerous half is **mandatory provisions**: a clause contradicting an emredici hüküm is **worse than no clause at all**, because it is unenforceable while *looking* enforceable to the party it appears to favour — "either party may terminate at the end of the term" tells a tenant something TBK art. 347/1 denies the landlord, where silence would have left the statute to do its work. Hence the standing order: **a correct clause > no clause > a clause that contradicts a mandatory provision.**
- **`npm run check:templates` is the gate**, the contract-**text** member of the `check-i18n` / `check-pdf` / `check-creem` / `check-seo` family: plain Node, no app, no DB, no network. It asserts what was comment-only — first article `parties`, last `final_provisions`, TR/EN keys identical and in order, every `{{token}}` naming a declared field, every `*Key` resolving in both message files, no legal-guarantee wording and no `yetkili mahkeme`. **It deliberately does not query the database**: `section_keys` lives there and is never copied into TS, so the script *prints* each template's key list for a one-query hand diff. A failing assertion **is** the finding — weakening it to get past it voids the file.
- **Nothing gets cited in shipped text until `docs/legal/statutes.md` says the row is verified.** Every row starts `repo-asserted`, which permits keeping existing text and forbids writing new clause text on it. An invented article number inside shipped contract text is the worst failure available here — when a provision cannot be verified, the clause is written without the citation or not at all.
- **`audit` mode's deliverable is a proposal file, not an edit**, written to `Hazır Şablonlar/_oneriler/<templateId>.<tr|en>.md` in the format `scripts/export-templates.mjs` already reads; `templates/*.ts` is edited only in `clause` and `new` modes.
- **The agent never applies a migration, never `db push`es, never deploys** — it writes the `.sql` and hands over the command; its `mcp__supabase__execute_sql` is `SELECT`-only, and it must not request `apply_migration`. Other hard limits: no legal-guarantee wording, **no template for the four form-bound codes**, no edits to the factual claims on `/terms`, `/privacy`, `/about` or the "Ne YAPMAZ" list in `/llms.txt`, no price figures, no fifth `cache_control` block, nothing promising a cancelled capability.

# Legal run log

Newest first.

## 2026-09-24 — drafting flow written; deleted engine spec restored

Mode: `setup`. No contract text changed.

**Written.** `docs/legal/drafting-flow.md` — the procedure the notebook was missing:
how a stated need becomes a finished contract, in eight steps from the form gate to
delivery. It is a legal layer *over* the pipeline that already exists rather than a
parallel procedure, so every step names the file that implements it and the closing
table maps step → code in both directions. Two of its rows say **nothing**, and those
are the two the document exists for: the mandatory-provision scan (step 2) and the
legality half of self-review (step 6) have no code behind them anywhere.

**Restored.** `ai-contract-interview-engine.md` at the repo root — a 1208-line spec
added in `cb8a260` and deleted in `134eb0a`, a UI commit ("tipografi token'larını
cn'in birleştirmesinden koru, landing'i elden geçir"), i.e. collaterally. It was not
noticed because nothing breaks: the code merely cites it. But
`src/lib/contracts/interview/*` cites it **by section number** — `spec §7`, `§8`,
`§9`, `§11`, `§15`, `§16` — so every one of those references had been dangling since
that commit. Restored byte-identical with a provenance comment on top; the Turkish
text and the section numbering are deliberately untouched, because the numbering is
the contract between the document and the code. It is jurisdiction-agnostic (its §13
asks which country's law should govern and names no statute), so it does not overlap
with the drafting flow: it is the mechanism, the flow is the law.

**Dry-run.** Walked steps 0–7 against `rental`. The flow surfaces both defects already
on the books and **two gaps that were not**:

- `TYPE_RULES_TR.rental` tells the model *"Kira artış şartı Türkiye'de sık sorulan bir
  konudur"* — but there is **no `rent_increase` field in `registry.ts` and no
  `increase` article in `rental.ts`**. So the AI path cannot collect the fact that TBK
  344 turns on, and could not print it if it did. The prompt asks for something the
  data model has nowhere to put.
- The same rule says the residential/commercial distinction *"sonraki soruları
  değiştirir"*, and `property_type` is documented in the registry as the branching
  example — but `getFields` is `code ? REGISTRY[code] : UNTYPED`, a flat lookup with
  no state-dependent branch. Residential and commercial ask the identical thirteen
  fields.

Both added to `state.json` → `openItems`. Neither is fixed here: the first is a
registry field + a template article + a `section_keys` migration, and it should land
together with the pending `_oneriler/rental` proposals rather than ahead of them.

**Next run.** Unchanged from below: verify the lease rows in `statutes.md`
(TBK 339 ff., 342, 344, 347), then triage `_oneriler/rental.*.md` — now with
`drafting-flow.md` step 2 as the procedure for doing it.

## 2026-09-24 — notebook and gate set up

Mode: `setup`. No contract text changed.

**Why.** Legal knowledge in this repo was real and substantial but spread across
seven layers (see `README.md`) with nothing keeping them in sync, and the invariants
that hold the document together — first article `parties`, closing article
`final_provisions`, TR/EN parity, tokens resolving to declared fields — existed only
as comments. The `check-i18n` / `check-pdf` / `check-seo` family had no member for
contract text.

**Built.**

- `.claude/agents/contract-lawyer.md` + `/lawyer` command.
- This notebook: `README.md`, `statutes.md`, `playbook.md`, `clause-library.md`,
  `log.md`, `state.json`.
- `scripts/check-templates.mjs` + `npm run check:templates`. It reuses the loader from
  `export-templates.mjs` rather than parsing the `.ts` files a second way.

**Gate result.** Green against the four active templates as they stand — 4 templates,
tr/en parallel. Each assertion was then deliberately broken once and confirmed to
fail with a message naming the template, the locale and the article: first article
renamed, `{{ghostField}}` token, non-existent `labelKey`, a venue clause added to
`final_provisions` in both locales, and an article deleted from the EN array only.
The working tree was restored after each.

`npm run export:templates` regenerated `Hazır Şablonlar/` byte-identically,
confirming the new script shares the existing loader rather than reimplementing it.

**Invariant 1 checked against the database** (the one thing `check:templates` cannot
see, since `section_keys` lives in Postgres and is never copied into TypeScript).
One read-only query — `select code, section_keys, form_requirement from
contract_types` — and all four template codes match their article keys exactly, in
order. `form_requirement` is `written_mandatory` for `employment` and
`simple_written` for `rental`, `nda` and `service`, as expected.

**Found, not fixed.**

- **Two live defects in the lease template.** `deposit` says the deposit is paid
  directly to the landlord, where TBK 342 requires a blocked time-deposit account and
  caps it at three months' rent. `term` says either party may end the contract at
  expiry and sets thirty days' notice, where TBK 347/1 denies the landlord that
  ground and sets a fifteen-day floor for the tenant. Both are the failure mode this
  agent exists to catch: a clause that contradicts a mandatory provision is worse than
  no clause, because it misleads the party it appears to favour. Hand-written
  proposals for both already exist and are unapplied.
- **23 unapplied revision proposals** in `Hazır Şablonlar/_oneriler/`, dated
  2026-09-18 — rental 6, service 7, employment 5, nda 5. Seven of them propose
  articles that do not exist yet and therefore each need a `section_keys` migration.
- **No statute in `statutes.md` is verified.** Every row was seeded from the repo's
  own existing citations and starts at `repo-asserted`. Seeding is not verifying.

**Next run.** Verify the lease rows first (TBK 339 ff., 342, 344, 347) — they carry
both live defects and the largest block of pending proposals — then triage
`_oneriler/rental.*.md`.

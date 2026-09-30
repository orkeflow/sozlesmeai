# Drafting flow — Turkish law

How a stated need becomes a finished contract. Eight steps; each says what you do,
what you consult, and what makes you stop.

The notebook's other files answer *what the law says* (`statutes.md`), *what each
article must contain* (`clause-library.md`) and *how to change the repo*
(`playbook.md`). This one answers **how to draft**.

**This is a legal layer over the pipeline that already exists** — the interview
engine, `/draft`, `/turn`, `/suggest`, `/review`, approve, PDF. It does not describe a
second procedure. Every step names the file that implements it, so the document and
the code can be checked against each other in either direction (map at the end).

The mechanism of the interview itself — ranking, contradiction detection, readiness —
is specified separately in `ai-contract-interview-engine.md` at the repo root, which
is jurisdiction-agnostic. That document is the *mechanism*; this one is the *law*.

## The principle the whole flow turns on

> a correct clause **>** no clause **>** a clause that contradicts a mandatory provision

Turkish law's default is form freedom (TBK art. 12), so a contract this product prints
is valid once it is signed. The danger is not invalidity, it is a clause that
**contradicts a mandatory provision (emredici hüküm)**: it is unenforceable while
looking enforceable to the party it appears to favour. Silence would have left the
statute to do its work; the sentence actively misleads. When you cannot get a clause
right, leave it out.

---

## 0. Form gate — is a document even the right output?

**Do this before anything else.** Drafting first and discovering the form requirement
afterwards wastes the whole interview.

Read `form_requirement` for the type from `contract_types` — it is **policy stored as
data**, never a mapping in TypeScript, because form rules follow legislation.

| Requirement | Verdict | What you do |
| --- | --- | --- |
| `simple_written` | proceed | nothing special. The honest answer for most types. |
| `written_mandatory` | proceed | the wet-signed printout **is** the required form. Warn, but conditionally. |
| `notarized` | **stop** | the deed is done at a notary. This text is preparation only. |
| `official_deed` | **stop** | land registry. A private deed does not transfer title. |
| `handwritten_surety` | **stop** | elements must be in the surety's own handwriting. A typed text cannot satisfy it. |

The three `stop` kinds are `BLOCKING` in `src/lib/contracts/form-requirement.ts`;
`requiresExternalForm()` is a type predicate, which is what keys the message set to
the kind set. `written_mandatory` is deliberately excluded from that list — there the
printout *is* the form, so a confirmation dialog would be friction that prevents
nothing.

**Do not restate the warnings — they already exist**, in both locales, at
`dashboard.contractScreen.formRequirement.kinds.*` (the screen alert) and
`.documentNote.*` (the sentence appended to the document's disclaimer).
`simple_written` has no message key on purpose.

**The `written_mandatory` wording must stay conditional.** İş K. 8/1 leaves employment
contracts form-free as a rule; only 8/2 (one year or longer) and 11/1 (fixed term)
require writing. The message describes a condition the user evaluates — it must never
assert that *their* contract needs writing.

**The four form-bound codes have no template and never will.** `real_estate_sale`,
`vehicle_sale`, `surety`, `limited_share_transfer` exist so the classifier can name
the need and the screen can warn. The goal is to send the user to the right authority,
not to print something void.

---

## 1. Classification

Which named contract type, and therefore which legal regime and which question list.

Nine codes in `CONTRACT_TYPE_CODES` (`src/lib/contracts/interview/codes.ts`), which
mirrors the `contract_types_code_check` CHECK:

| Code | Regime highlights | Template? |
| --- | --- | --- |
| `service` | general provisions; scope, fee, payment schedule are the core | yes |
| `nda` | scope and purpose are make-or-break | yes |
| `freelance` | delivery deadline and IP ownership most often missed | no |
| `rental` | residential / roofed workplace branches everything (TBK 339 ff.) | yes |
| `employment` | fixed vs indefinite; İş K. governs hours, leave, termination | yes |
| `real_estate_sale` | TBK 237 — official deed | no, by design |
| `vehicle_sale` | 2918 SK 20/d — notary | no, by design |
| `surety` | TBK 583 + 584 — handwriting, spousal consent | no, by design |
| `limited_share_transfer` | TTK 595 — writing + notarised signatures + GA approval | no, by design |

**Classification is load-bearing beyond the warning.** A wrong or null
`contracts.contract_type` makes `/suggest` read an empty `section_keys` and silently
produce a degraded suggestion. It also fixes the question list for the rest of the
interview.

Two mechanics worth knowing:

- The type settles at confidence **≥ 0.7** and, once settled, is **never retracted**
  (`merge.ts`). Re-litigating it every turn would swap the question list mid-flight
  and make `askedFields` meaningless.
- **Until it settles, readiness is measuring the wrong list.** `getFields(null)`
  returns the three-field `UNTYPED` set — `contract_purpose`, `party_a`, `party_b` —
  which has no `recommended` members, so answering those three scores 1.0 and flips
  `requiredComplete` true against a list that is not the real one. Never read a
  readiness figure taken before the type was known.

---

## 2. Mandatory-provision scan

The step that makes this a Turkish-law flow rather than generic drafting. Before
writing anything, list the provisions that the parties **cannot** contract around.

| Type | Check at minimum | Where |
| --- | --- | --- |
| `rental` | TBK 339 ff. (scope), 342 (deposit), 344 (increase), 347 (term & notice), 352 | `statutes.md` → Lease |
| `employment` | İş K. 8/1, 8/2, 11/1; venue under İş Mah. K. 6 | `statutes.md` → Form; Venue |
| `nda`, `service`, `freelance` | no type-specific mandatory core; the venue rule still applies | `statutes.md` → Venue |
| any | HMK 17, 12, 200 — why there is no venue clause and why counterparts matter | `statutes.md` → Venue and evidence |

**The register's own rule applies here and is not negotiable:** a row marked
`repo-asserted` has not been checked against the current text of the legislation. You
may keep existing text that rests on it; **you may not write new text on it.** Verify
the row first — upgrade it to `verified <date>` — or draft the clause without the
citation, or do not draft the clause.

Output of this step is a short list you carry into steps 5 and 6: *these are the
sentences I am not allowed to contradict.*

---

## 3. Fact collection

### What blocks and what does not

`src/lib/contracts/interview/fields.ts`:

| Requirement | Meaning |
| --- | --- |
| `required` | no draft without it — it is a blocker |
| `recommended` | improves the contract, does not block |
| `optional` | **never volunteered**; `nextAskableFields` filters it out entirely |

`isAnswered` treats an empty string and an empty array as unknown, but **`false` and
`0` are valid answers** — "no confidentiality clause" is an answer, not a gap.

### Order

Requirement layer first, then `rank` within the layer (`compareFields`): every
`required` by rank, then every `recommended` by rank. The real ask order for the four
templated types, from `registry.ts`:

**`service`** — provider · client · service_description · price · payment_terms ·
term_duration ‖ start_date · termination_notice · liability_cap · confidentiality ·
governing_law

**`nda`** — disclosing_party · receiving_party · purpose · confidential_scope ·
term_duration ‖ mutual · exceptions · remedies · governing_law

**`rental`** — landlord · tenant · property_address · property_type *(select:
residential / commercial)* · monthly_rent · lease_start · lease_duration ‖
deposit_amount · payment_day · utilities_responsibility ·
maintenance_responsibility · termination_notice

**`employment`** — employer · employee · position_title · start_date · salary ·
employment_duration *(select: indefinite / fixed_term)* · working_hours ‖
workplace_address · probation_period · annual_leave · confidentiality ·
termination_notice

(`‖` separates required from recommended. Each type also has `contact_details` as
`optional`, which is never asked.)

Commercial facts before legal ones — subject, fee, payment, term, then IP,
confidentiality, termination, disputes. The goal is the fewest questions that
complete the picture, not the most.

### The gate

```
requiredComplete  =  zero blockers  AND  zero unresolved contradictions
```

An open contradiction blocks the draft exactly like a missing required fact. The
readiness score weights `required` at 80% and `recommended` at 20%; `optional` never
counts toward it.

**This is computed server-side from `facts` + the registry, never asked of the model**
and never persisted — persisting it would make it stale the first time the registry
changed.

### Rules that are enforced, not merely requested

- **Never ask the same thing twice.** `resolveQuestionField` overrides the model if it
  proposes a field already asked or one the registry does not know. A prompt rule
  would only be advice; this is the product's core promise.
- **A contradiction is clarified, never resolved by preference.** The model reports it;
  it is marked resolved structurally when a fact answering that field arrives.
- **Two different caps, and they count different things.**
  `MAX_INTERVIEW_QUESTIONS = 12` counts *questions*; the DB's `interview_turn` limit of
  14 counts *turns*, and a clarification turn spends one without asking a new field.
- **The field vocabulary is `registry.ts` and nothing else.** An id the registry does
  not know is silently ignored by `computeReadiness`. This has already cost a live
  incident: a first message containing the rent, the address and the property type
  scored **0%** with all seven required fields listed as blockers, because the model
  wrote `rent_amount` / `property_use` / `property_location` instead of `monthly_rent`
  / `property_type` / `property_address`. The user was one turn away from being asked
  for the rent they had just stated.

---

## 4. Article skeleton

Before any prose, fix the list of articles and their keys.

1. **`parties` is always first**, and its body carries one `Rol: değer` line per party
   (`Kiraya Veren: Ahmet Yılmaz`). `partyLabels()` in `document-model.ts` derives the
   signature-column headings from those lines; fewer than two role-looking lines and
   the document falls back to generic "Party 1 / Party 2".
2. **`final_provisions` is always last** — counterparts, reading, signing, delivery of
   one copy to each party, Turkish law governing.
3. **Keys come from that type's `contract_types.section_keys`**, 1:1, in order. Do not
   invent a parallel naming: `/suggest` reads that list, will not find your article,
   and will propose the same clause again under a different key.
4. **No article numbers inside bodies.** The document layer numbers them; a body
   saying "Madde 4" is wrong the moment an article is inserted above it.
5. A draft is capped at 30 sections (`MAX_DRAFT_SECTIONS`).

Adding an article that is not already in `section_keys` is a migration as well as a
text edit — see `playbook.md` § C.

---

## 5. Drafting, clause by clause

What each article must contain is in `clause-library.md` and is not repeated here.
These are the rules that apply to every clause:

- **Never invent a fact.** No party name, amount, date or address that was not given.
  Write a bracketed placeholder in the body (`[taraf adı girilmedi]`) **and** list the
  field in that section's `missing` array. That is FR-04 working, not a gap to paper
  over.
- **A leftover contradiction becomes a placeholder, not a choice.** Do not impose a
  preference the user never expressed.
- **An assumption that was folded into the text still goes into `missing`**, so the
  user sees it. Note that assumptions flagged `requiresConfirmation` and not yet
  confirmed are **withheld from the drafter entirely** — if it is legally significant
  and unconfirmed, it is not available to write with.
- **No legal advice, no validity claim.** Never assert that a clause is valid in every
  circumstance, and never write "hatasız", "garantili", "hukuken geçerli" or their
  English equivalents. `npm run check:templates` fails the build on those.
- **No venue clause, no representation-authority declaration.** See
  `clause-library.md` → `final_provisions`.
- **Language follows the document, not the interface.** The draft is written in
  `state.language`, which need not match the UI locale.
- Each article must read on its own. The drafter receives fact *values* only — source
  and confidence are stripped — so anything the sentence needs must be in the value.

---

## 6. Self-review

Two layers. The second is the one the product does **not** do for you.

### Consistency — what `/review` covers

Seven codes in `src/lib/ai/review-tool.ts`: `party_name_mismatch`,
`date_inconsistency`, `payment_mismatch`, `undefined_term`, `empty_critical_field`,
`conflicting_clause`, and `other` as the escape hatch. The first six are PRD FR-07
one for one. Severity is the DB's own `finding_severity`: `info` / `warning` /
`error`. Capped at 5 runs per contract.

### Legality — what nothing covers

Go back to the list from step 2 and ask, clause by clause: **does this contradict a
mandatory provision?**

`/review`'s prompt looks for internal inconsistency only, and says so explicitly — it
is not a legality check and does not claim to be. That is precisely how the two live
lease defects shipped: the `deposit` article contradicts TBK 342 and the `term`
article contradicts TBK 347/1, and both are perfectly self-consistent. A consistency
checker cannot catch them. You are the check.

Also confirm before you stop:

- every `{{token}}` / placeholder resolves to a declared field
- the article keys still match `section_keys`
- TR and EN are article-for-article parallel
- `npm run check:templates` is green

---

## 7. Delivery

The finished document carries:

- the counterpart and delivery sentence (who holds a copy — the point of HMK 200)
- a signature column per party, derived from `parties`
- the standard disclaimer — *"Bu belge bir sözleşme taslağıdır; hukuki görüş veya
  geçerlilik garantisi değildir."* — with the form note appended to it where one
  applies. **The form note goes next to the disclaimer, never inside an article
  body:** it is a note *about* the document, not a clause *of* it.

### Status path, as it actually is

```
draft ──(consistency check only)──► review ──(explicit human approval only)──► ready
```

- `review` is written by `/review` and nothing else.
- `ready` is written by `approveContractAction` and nothing else. No AI tool call can
  advance it — design.md §8: AI output is never automatically presented as final.
- Approve is reachable from **both** `draft` and `review`, so the consistency check stays
  optional rather than becoming a mandatory opus call in front of every PDF. The
  one-primary-action rule is kept through emphasis instead.
- Creating a share link requires `ready` but does **not** advance the status.
- `shared` and `error` are in the enum and **nothing in the codebase writes either
  one.** Do not draw them into a lifecycle diagram.

### The charge

The credit lands at the PDF: **5 credits, once per contract, ever** — the idempotency
key is `pdf:<contract_id>`, so every later PDF of the same contract is free.
Everything before it — interview, draft, chat, manual editing, consistency check, clause
suggestions — costs 0 and still writes an `amount = 0` ledger row for audit
continuity and for the per-contract quota.

---

## Step → implementation

| Step | Implemented in |
| --- | --- |
| 0 Form gate | `contract_types.form_requirement` · `src/lib/contracts/form-requirement.ts` · `dashboard.contractScreen.formRequirement.*` |
| 1 Classification | `interview/codes.ts` · `merge.ts` (0.7 threshold) · `interview-tool.ts` `contractTypeCode` |
| 2 Mandatory scan | **nothing** — `docs/legal/statutes.md` and this step are the only place it happens |
| 3 Fact collection | `interview/fields.ts` · `registry.ts` · `engine.ts` (`computeReadiness`, `nextAskableFields`, `resolveQuestionField`, `decideNextStep`) · `merge.ts` · `ai/interview-prompts.ts` |
| 4 Article skeleton | `contract_types.section_keys` · `templates/*.ts` · `ai/draft-tool.ts` rules 2–4 |
| 5 Drafting | `ai/draft-tool.ts` (`buildDraftSystemBlocks`) · `templates/render.ts` · `docs/legal/clause-library.md` |
| 6 Self-review | `ai/review-tool.ts` (consistency) · **nothing** for legality · `scripts/check-templates.mjs` |
| 7 Delivery | `contracts/document-model.ts` · `pdf/contract-html.ts` · `actions/contracts.ts` (`approveContractAction`) · `api/contracts/[id]/pdf/route.ts` |

Two rows say **nothing**, and those are the two rows this document exists for.

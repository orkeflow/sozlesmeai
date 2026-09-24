# Clause library

What each standard article has to do, what constrains it, and what has gone wrong
before.

**This is not a copy of the shipped text.** The canonical article bodies live in
`src/lib/contracts/templates/*.ts` and nowhere else — a second copy here would be a
second thing to keep in sync, and it would drift the first time somebody edited one
of them. Read the text there; read the constraints here.

Every statutory reference below points at a row in `statutes.md`. If that row still
says `repo-asserted`, you may keep existing text but you may not write new text on
it.

---

## Structural articles — present in every template

### `parties` — always first, no exceptions

Must contain one `Rol: {{token}}` line per party, plus the attribute lines each party
needs (identifier, address, tax number, IBAN, phone).

**The signature block is derived from this article.** `partyLabels()` in
`src/lib/contracts/document-model.ts` reads the role lines out of it and uses them as
the headings of the signature columns, filtering out attribute lines by keyword. Two
consequences:

- Write the role as the label the parties should sign under — `Kiraya Veren`,
  `İşveren`, `Hizmet Alan`. Not "Taraf 1".
- Fewer than two role-looking lines and `partyLabels()` returns empty, so the document
  falls back to generic "Party 1 / Party 2" headings. A generic heading beats a wrong
  one, but it is still a defect.

`isPreamble()` matches **index 0 and nothing else**, so this article is lifted into a
preamble block visually and the remaining articles are numbered from 1. Putting a
parties-like heading mid-document does not renumber anything, and moving `parties` off
index 0 breaks both the preamble and the signature block. `check:templates` asserts it.

Never invent a name or an identifier. An unfilled required field renders
`[<label> girilmedi]`.

### `final_provisions` — always last

Three things, in this order:

1. The contract was drawn up in **two counterparts**, read and signed by the parties,
   and **one delivered to each party**. This is the practically useful sentence — it
   records who holds a counterpart of the deed, which is what matters for written
   evidence (HMK 200).
2. Turkish law governs.
3. Nothing else.

**Two things are deliberately absent, and adding either is a regression:**

- **No venue clause.** HMK 17 permits a choice-of-venue agreement only between
  merchants and public legal entities; employment venue (İş Mah. K. 6) and
  immovable-property venue (HMK 12) are mandatory. A boilerplate venue clause would be
  void or misleading in half the templates. `check:templates` fails on
  `yetkili mahkeme` / `competent court` in any article body.
- **No "the signatories declare they are duly authorised to represent" sentence.** The
  parties block accommodates natural persons, and a possibly-false declaration does
  not belong inside a signed document.

### `special_terms` — optional by construction

Carries `omitWhenEmpty`, so the article does not enter the document at all when the
field is blank. An empty "Special Terms" heading on a contract reads as an oversight.
Keep the body a pure passthrough of the user's text; do not wrap it in language that
changes its legal effect.

---

## Lease (`rental`)

The template with the most mandatory law around it, and the one with **two open
defects** — see `state.json` and the proposals in `Hazır Şablonlar/_oneriler/`.

| Article | Must contain | Constraint | Trap |
| --- | --- | --- | --- |
| `subject` | The property's address **and its nature** (residential / roofed workplace / other) and the permitted use. | TBK 339 ff. apply only to residential and roofed-workplace leases; everything else falls under the general provisions. | The shipped article forbids use "outside the purpose set out in the contract" while no field records that purpose — the clause refers to a record that does not exist. Proposal pending. |
| `rent` | The monthly amount, and a cross-reference to the increase article. | — | Saying the rent cannot change during the term while `term` renews the contract for a year leaves the renewal period unpriced. |
| `deposit` | Amount, the cap, and how it is held. | TBK 342: capped at three months' rent; paid into a blocked time-deposit account, not handed to the landlord; released on the terms of 342/3. | **The shipped article says the deposit is paid to the landlord directly.** This is the clearest instance of "a clause worse than no clause". Proposal pending; a `depositAmount ≤ 3 × rentAmount` form check is proposed with it. |
| `term` | Start, duration, renewal, notice. | TBK 347/1: the landlord cannot end the contract by relying on expiry of the term; the tenant's notice floor is fifteen days and the rule is mandatory. | **The shipped article says "either party" and sets thirty days' notice** — it grants the landlord an exit the statute denies, and burdens the tenant beyond the floor. Proposal pending. |
| `increase` | The CPI cap, and the five-year rule. | TBK 344. | **This article does not exist yet.** It is the single most litigated point in Turkish leases and the document is currently silent on it. Adding it needs a `section_keys` migration (playbook C). |
| `payment` | Day of the month, method, account. | — | Cash payment with no receipt mechanism is a common real-world failure; naming a bank account is the useful default. |
| `obligations` / `utilities` | Who bears what. | — | Keep them factual; do not import a general "tenant is liable for all damage" sweep. |
| `termination` | The agreed grounds, expressly reserving the statutory ones. | TBK 352 and the other statutory grounds are mandatory. | A list that reads as exhaustive misleads both sides. Reserve the statutory grounds explicitly. |

## Employment (`employment`)

| Article | Must contain | Constraint | Trap |
| --- | --- | --- | --- |
| `position` / `workplace` / `start_date` | Job title, place of work, start date, and whether the term is fixed or indefinite. | İş K. 11/1 requires writing for a fixed term; 8/2 for one year or longer; 8/1 leaves the rest form-free. | The form warning must stay **conditional** — it describes a condition the user evaluates, never an assertion about their contract. |
| `salary` | Gross/net, period, payment date. | Statutory minimum wage. | Never propose a figure below the minimum wage, and never fill the amount in yourself. |
| `working_hours` | Weekly hours, overtime handling. | İş K. | Referring to "applicable labour legislation" is correct and deliberate — writing a specific hour cap into the body dates the document. |
| `leave` | Annual leave entitlement. | İş K. | Same: reference rather than restate, because entitlement scales with seniority. |
| `confidentiality` | Scope, duration. | — | A post-termination restraint is a different clause with its own validity conditions; do not let a confidentiality article quietly become a non-compete. |
| `termination` | Notice, the statutory rights reserved. | İş K.; venue is mandatory (İş Mah. K. 6). | No venue clause. See `final_provisions`. |

## NDA (`nda`)

| Article | Must contain | Trap |
| --- | --- | --- |
| `confidential_information` | What is covered — and the **purpose** it may be used for. | Scope and purpose are the make-or-break fields. A definition that covers "all information" with no purpose limit is the classic unenforceable NDA. |
| `obligations` | Use restriction, disclosure restriction, standard of care, who may receive it. | Forgetting to permit disclosure to employees/advisers who need it makes the clause unworkable in practice. |
| `exceptions` | Public domain, independently developed, lawfully received, **legally compelled disclosure**. | The compelled-disclosure carve-out is the one most often missed; without it the clause asks a party to break the law. |
| `term` | Duration of the obligation, separately from the duration of the relationship. | These are two different clocks. |
| `remedies` | What follows a breach. | A liquidated-damages figure is a substantive choice — never insert one on your own initiative, and never call it "guaranteed" enforceable. |

## Services (`service`) and freelance work

| Article | Must contain | Trap |
| --- | --- | --- |
| `scope` | What is delivered, to what standard, by when. | The most common real defect is a scope with no deadline. |
| `payment` | Amount, schedule, invoicing, late payment. | Staged payment tied to delivery is usually what the parties actually mean. |
| `term` / `termination` | Duration, notice, what happens to work in progress. | Silence about part-completed work is where these disputes start. |
| `liability` | Allocation, and any cap. | A blanket exclusion of all liability is not something to draft casually; keep it proportionate and never describe it as watertight. |
| *(freelance)* IP ownership | Who owns the work product, and from when. | Together with the deadline, the most frequently omitted term on this path — `TYPE_RULES` already tells the interview to ask for it. |

---

## Forbidden in any article body

`check:templates` fails the build on these:

| Pattern | Why |
| --- | --- |
| `hatasız`, `garantili`, `hukuken geçerli`, `yasal olarak geçerli`, `avukat onaylı`, `error-free`, `guaranteed valid`, `attorney-approved` | The product does not guarantee validity (`design.md §1`, PRD FR-07). The disclaimer says so; an article body must not contradict it. |
| `yetkili mahkeme`, `competent court` | See `final_provisions`. |

And two rules the checker cannot see:

- **No article numbers in the body.** The document layer numbers the articles; a body
  that writes "Madde 4" will be wrong the moment an article is inserted above it.
- **No invented facts.** Names, amounts, dates and identifiers come from fields. If a
  required field is empty the document prints `[<label> girilmedi]` and the form
  carries the warning — that is FR-04 working, not a gap to paper over.

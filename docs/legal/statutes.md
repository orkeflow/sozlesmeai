# Citation register

Every statutory provision this product relies on, and where it relies on it.

## The rule that makes this file useful

A row has a **status**, and the status governs what you may do with it:

| Status | Meaning | You may |
| --- | --- | --- |
| `repo-asserted` | The repo already cites it somewhere, but no run of this agent has checked it against the current text of the legislation. | Keep the existing text as-is. **Do not write new text on it.** |
| `verified <date>` | Checked against the legislation's current text on that date, with the source recorded. | Cite it in new clauses, prompts and warnings. |
| `superseded` | The legislation changed. Keep the row — shipped text and applied migrations still reference it. | Nothing, except fix what points at it. |

Seeding this file from the repo's existing citations does **not** verify them. Every
row below starts at `repo-asserted` for exactly that reason: they were written by
people who presumably checked, but "presumably" is not a status. Upgrading a row is
the cheapest useful work available to this agent, and the priority order is the
**Used by** column — provisions that already appear in shipped contract text or in a
user-facing warning matter more than ones that only appear in a comment.

An invented article number inside shipped contract text is the worst failure
available here. When in doubt, write the clause without the citation.

## Abbreviations

| Short | Full |
| --- | --- |
| TBK | Türk Borçlar Kanunu (6098) |
| TTK | Türk Ticaret Kanunu (6102) |
| HMK | Hukuk Muhakemeleri Kanunu (6100) |
| İş K. | İş Kanunu (4857) |
| İş Mah. K. | İş Mahkemeleri Kanunu (7036) |
| 2918 SK | Karayolları Trafik Kanunu (2918) |
| 6502 SK | Tüketicinin Korunması Hakkında Kanun (6502) |
| KVKK | Kişisel Verilerin Korunması Kanunu (6698) |

Citation style follows the surface, not this file: `TBK m.237` on Turkish surfaces,
`TBK art. 237` on English ones.

## Form and validity

| Provision | Effect (one line) | Mandatory? | Used by | Status |
| --- | --- | --- | --- | --- |
| TBK 12 | Form freedom is the rule; a special form is required only where the law says so. | — | The whole product's premise. `CLAUDE.md` "Form requirements"; `form-requirement.ts` `simple_written` | `repo-asserted` |
| TBK 237 | Sale of immovable property is valid only by official deed at the land registry. | yes | `contract_types.form_requirement = official_deed` for `real_estate_sale`; `messages/*.json` → `formRequirement.kinds.official_deed`; `interview-prompts.ts` TYPE_RULES | `repo-asserted` |
| TBK 583 | Suretyship requires writing, plus the maximum amount, the date and any joint-surety wording **in the surety's own handwriting**. | yes | `form_requirement = handwritten_surety`; `interview/registry.ts` surety field set; TYPE_RULES | `repo-asserted` |
| TBK 584 | A married surety needs the spouse's written consent. | yes | `formRequirement` warning copy; `surety` section key `spousal_consent` | `repo-asserted` |
| TTK 595 | Transfer of a **limited company** share: written form plus notary-certified signatures, and general assembly approval. Does not apply to anonim şirket shares. | yes | `form_requirement = notarized` for `limited_share_transfer`; the code is named for limited companies for this reason | `repo-asserted` |
| 2918 SK 20/d | Vehicle transfer must be made before a notary; otherwise invalid. | yes | `form_requirement = notarized` for `vehicle_sale`; TYPE_RULES | `repo-asserted` |
| İş K. 8/1 | An employment contract is **not** subject to a special form as a rule. | — | Why the `written_mandatory` warning copy must stay **conditional** rather than asserting the user's contract needs writing | `repo-asserted` |
| İş K. 8/2 | A contract of one year or longer must be in writing. | yes | `form_requirement = written_mandatory` for `employment` | `repo-asserted` |
| İş K. 11/1 | A fixed-term employment contract must be in writing. | yes | Same warning | `repo-asserted` |

## Venue and evidence — why clauses are *absent*

| Provision | Effect | Mandatory? | Used by | Status |
| --- | --- | --- | --- | --- |
| HMK 17 | A choice-of-venue agreement is possible only between merchants and public legal entities. | yes | The reason **no template carries a venue clause**. Block comment above `final_provisions` in all four templates; asserted by `check:templates` | `repo-asserted` |
| HMK 12 | Venue for disputes over rights in rem in immovables is exclusive. | yes | Same | `repo-asserted` |
| İş Mah. K. 6 | Venue in labour disputes is mandatory. | yes | Same | `repo-asserted` |
| HMK 200 | Written evidence requirement — why it matters who holds a counterpart of the deed. | — | The counterpart/delivery sentence in every `final_provisions` article; `docs/seo/keywords.md` content angle | `repo-asserted` |

## Lease — the mandatory core

These are the provisions the pending `_oneriler/rental.*.md` proposals turn on.
**None is verified yet, and the proposals are not applied.** See `state.json`.

| Provision | Effect | Mandatory? | Used by | Status |
| --- | --- | --- | --- | --- |
| TBK 339 ff. | The provisions on residential and roofed-workplace leases; they apply only to those categories, which is why the property's nature has to be recorded. | yes | `_oneriler/rental.tr.md` → `subject` proposal (new `propertyType` / `usagePurpose` fields); already a required interview fact (`property_type`) | `repo-asserted` |
| TBK 342 | The deposit is capped at three months' rent and must go into a blocked time-deposit account, not to the landlord directly; the bank releases it on the terms in 342/3. | yes | `_oneriler/rental.tr.md` → `deposit` proposal. **The shipped `deposit` article contradicts this** — open finding. | `repo-asserted` |
| TBK 344 | Rent increase on renewal is capped by the twelve-month average CPI change; an agreement above it has no effect for the excess. 344/3 sends leases beyond five years to the judge. | yes | `_oneriler/rental.tr.md` → proposed **new** `increase` article. Requires a `section_keys` migration. | `repo-asserted` |
| TBK 347/1 | In residential and roofed-workplace leases the **landlord** cannot end the contract by relying on the expiry of the term; the tenant's notice floor is fifteen days. | yes | `_oneriler/rental.tr.md` → `term` proposal. **The shipped `term` article contradicts this** (says "either party", sets thirty days) — open finding. | `repo-asserted` |
| TBK 352 | Tahliye taahhüdü and the other statutory eviction grounds. | yes | Cited in `20260914100000_contract_type_form_requirement.sql` | `repo-asserted` |

## Consumer and data protection

| Provision | Effect | Used by | Status |
| --- | --- | --- | --- |
| 6502 SK | Consumer protection. | `legal.terms` article text | `repo-asserted` |
| KVKK 5/2-ç (with GDPR 6/1-c) | Processing necessary to comply with a legal obligation. | `legal.privacy` article text | `repo-asserted` |
| KVKK 10 | Duty to inform — requires the controller's identity, including an address. | **Launch blocker.** `legal.entity.address` is still empty; `legal.entity.legalName` is deliberately empty because no company is registered yet. | `repo-asserted` |

## How to verify a row

1. Fetch the current consolidated text of the provision from an official source
   (mevzuat.gov.tr is the primary one). Read the article itself, not a summary.
2. Check whether it is **emredici** — a clause contradicting a mandatory provision is
   worse than no clause, so this column drives the drafting decision.
3. Change the status to `verified <YYYY-MM-DD>` and note the source in the run entry
   in `log.md`.
4. If the text has changed since the repo's citation was written: mark the old row
   `superseded`, add the new row, and list every surface in the **Used by** column as
   an open item in `state.json`. Shipped contract text, applied migrations and
   user-facing warnings each need their own fix.

# Legal run log

Newest first.

## 2026-09-30 — audit: provider-neutral payment copy after Creem removal

Mode: `audit`, scoped to the caller's proposed replacements for
`legal.terms.articles.plans.p6`, `refunds.p2`, `refunds.p3` and
`legal.privacy.articles.processors.r5Label/r5Value` (both locales). Interim state: no
payment provider, no checkout, nobody can pay; PDF only for billing-exempt accounts and
hand-credited workspaces. No message file, code, template or migration touched; findings
returned to the caller as text.

**Gates.** `check:templates` green; `check:i18n` green (1413 keys — the drop from 1435 is
the caller's in-progress Creem removal).

**Findings.**

1. **`refunds.p2` — the consent assertion must not survive the checkout.** The 2026-09-29
   follow-up closed the consent gap through Creem's Buyer Terms; that basis is gone with
   the provider and the `withdrawalNotice` dialog. "Kullanıcı … açıkça onay verir" would
   now state a consent no screen collects and nothing records — the misleading-clause
   pattern (reads as enforceable for the seller, is not). Recommended: drop the assertion
   and let the statute work — describe the PDF as instantly delivered digital content,
   defer withdrawal to "ilgili mevzuat", "no refund after delivery" only "to the extent
   those provisions allow". Restore a consent sentence only together with an own consent
   step and record.
2. **`plans.p6` and `processors.r5` — present tense states a collection that does not
   happen.** Made conditional ("çevrim içi ödeme alındığı hâllerde"); true in both the
   interim and the future state. "Ödeme hizmeti sağlayıcısı" is a regulated term of art —
   use the plain "ödeme sağlayıcısı" until the provider's status is known. "Hiçbir zaman
   ulaşmaz" dropped from r5: an absolute about an integration that does not exist.
3. **`processors.r5` row — keeping it is acceptable** as a conditional recipient category
   (KVKK art. 10/1-c speaks of to whom data *may* be transferred), but not as a present
   fact under `processors.p1` ("aşağıdaki … yararlanılır … yalnızca Şirket'in talimatları
   doğrultusunda"): a payment provider handles card data as its own controller.
4. **`refunds.p3`** — acceptable as proposed.
5. **Hand-credited workspaces.** If a manual credit is ever given against money received
   off-platform, the Company is the distance seller with no pre-contract information and
   no consent step. Manual credits should stay unpaid grants until that exists.
6. Still presupposing the old payment model (key paths reported to the caller):
   `terms.plans.p1` (USD denomination), `terms.plans.p2` (pay → credit → deduct in one
   step; "Ödeme tamamlanmadan ilgili PDF oluşturulmaz"), `privacy.processors.p1`,
   `privacy.processors.r6Value` ("ödeme bildirimi" — the payment email has no caller as of
   today), `privacy.purposes.i3`, `privacy.transfers.p2`, `privacy.dataCategories.*` (no
   billing-identity category once the Company invoices itself).

**Citations.** MSY art. 15 re-read in substance (instant electronic performance / instantly
delivered intangible goods; still cite without the bent letter). KVKK art. 10/1 (a)–(c)
wording confirmed against kvkk.gov.tr's own summary page and consistent reproductions —
row upgraded to `verified 2026-09-30` for those three items only. Nothing new is cited in
the recommended copy ("ilgili mevzuat" only).

**Open, needs a lawyer / accountant.** With no merchant of record the individual owner is
the seller: invoicing/tax registration (`legal.entity.taxOffice` is empty), the published
address (already a launch blocker) and the USD price towards Turkish consumers all have to
be settled before any new provider goes live.

## 2026-09-29 — audit: Acceptable Use Policy, refund article, AI-model notice

Mode: `audit`, scoped to today's uncommitted legal copy prepared for Creem's account review:
`legal.acceptableUse.*`, `legal.terms.articles.refunds.*`, `plans.p6` (edited sentence),
`acceptableUse.p3`, `about.data.aiModels`. No message file, code, template or migration
touched. Deliverable: `Hazır Şablonlar/_oneriler/2026-09-29-aup-refunds.md` (not a
template id, so `export:templates` ignores it).

**Gates.** `check:templates` green; `check:i18n` green (1435 keys).

**Finding (open, not a shipped-template defect).** The refund article's "no refund once the
PDF is delivered" relies on the Distance Contracts Regulation's instant-electronic-performance /
consent-based withdrawal exceptions, but the PDF checkout dialog neither informs the consumer
that withdrawal is lost nor collects consent, and nothing records it. Recommended: a required
checkbox in the checkout dialog plus a server-side consent record (needs a migration). Until
then the current p2 (with its statutory reservation) must stay as is. Also: move the consumer
reservation to a standalone p4; align `plans.p6` with refunds p3 (requests go to the support
email, not "through Creem"). Applicability of Turkish MSY when a foreign MoR sells — lawyer
confirmation needed.

**Follow-up (same day).** Consent gap closed via Creem Buyer Terms (read 2026-09-29: seller
Armitage Labs OÜ; buyer gives prior express consent to digital-content delivery within the
14 days and acknowledges loss of withdrawal; accepted by completing the purchase) instead of
an own checkbox. Re-read `refunds.p2` (OK) and `checkout.withdrawalNotice` (OK in wording; EN
"our" dropped for parity suggested). Remaining: the notice renders *below* the card frame in
`pdf-checkout-dialog.tsx` — move it above; no own record of which notice text was shown;
MSY applicability to a foreign MoR still needs a lawyer.

**Citations.** 6502 SK upgraded to `verified 2026-09-29` (Act identity + art. 48, secondary
sources). MSY art. 15 and art. 5 added, `verified 2026-09-29` for substance only — current
bent letters disputed between sources after the 2022 amendment and Danıştay annulments; cite
without a letter. mevzuat.gov.tr PDF unparseable from this machine.

## 2026-09-28 — audit: second guide batch + `/yapay-zeka-ile-sozlesme-hazirlama`

Mode: `audit`, scoped to the five new uncommitted guides
(`realEstateSalePromiseVsSale`, `employmentProbationPeriod`, `ndaBreachPenaltyClause`,
`freelanceIpTransfer`, `missingFieldsInContract`) and the commercial page's
`aiDrafting.*` copy. Informational pages, so fixes were applied directly in
`messages/{tr,en}.json` at the caller's request. `ai-drafting-faq.ts` holds ids only —
no change. `guides.ts`: comments only (stale "numbers not given" block and two
"ürün üretmez" CTA comments). `dashboard.interview.*` (another session's work) was
guarded byte-for-byte by the edit script. No template, migration, interview-engine
file, `/terms`, `/privacy`, `/about`, `llms.txt` or `CLAUDE.md` touched.

**Gates.** Before: `check:templates` green, `check:i18n` green (1375 keys). After:
`check:i18n` green (1396 keys — the growth is the other session's, this run added no
keys); `npx tsc --noEmit` (tsbuildinfo removed) **exit 0** on the final run — an intermediate run showed two errors in `src/app/[locale]/(site)/blog/feed.xml/route.ts`, another session's untracked work (stale route types), which cleared without any change from this run. eslint clean on
`guides.ts`.

**Citations.** Kept, already `verified 2026-09-27`: TBK 12, HMK 200, FSEK 52.
Newly verified and **added as numbered citations**: TBK 237 (real-estate guide),
İş K. 15 (probation guide), TBK 179, 180, 182 (NDA penalty guide). Verified, used
**without** a number: TMK 705 (ownership passes on registration), TTK 22 (merchant
cannot ask for penalty reduction). **Not verified**, used without a number and hedged
"uygulamada / in practice": Noterlik K. 60/3, 89 (notarial *düzenleme* form of the
promise) — only secondary summaries were read, and some say land-registry offices can
also draw up a promise, so the guide never says "only a notary". Sourcing caveat as on
2026-09-27 (verbatim reproductions, not mevzuat.gov.tr). No citation was removed.
EN citations follow the existing public-guide convention ("Code of Obligations
art. 237"), not the `TBK art.` short form, so the ten guides read alike.

**What was wrong, and was fixed (tr and en carry the same claim):**

1. **Real estate — the product claim was wrong for the promise.** s3/q3 said that
   describing *either* type makes the screen show "which form is required". There is
   no satış-vaadi code; the best case is classification as `real_estate_sale`, whose
   warning (`official_deed`) names the **land-registry deed** — the wrong authority for
   a promise, which needs a notary. Now says exactly that. q3 no longer answers
   "Hayır" to "can it draft…" (the AI path can produce text — log 2026-09-27 finding B).
   Also: "the sale agreement transfers ownership" corrected to "ownership passes on
   registration" (TMK 705); "invalid" softened to "as a rule" (case law recognises
   abuse-of-right exceptions); "signature certification is not enough" added.
   Keys: `metaDescription`, `answer`, `sections.s1/s2/s3.body`, `faq.q1/q2/q3.answer`.
2. **Probation — omitted the rule that matters most.** İş K. 15 applies "when the
   parties put a probation clause into the contract"; there is no default probation.
   The guide implied one and described the template's "yasal deneme süresi içinde…"
   sentence as a reminder of a statutory right. Now: probation exists only if agreed,
   the template clause does not agree one or its length, state it explicitly. Scope
   limited to Labour-Act contracts. Unverifiable "the excess has no probation effect"
   replaced by the statute's own point (only a collective agreement can extend).
   TR q1's "tek taraflı kararlaştırma" (a contradiction in terms) fixed. EN
   "without paying severance" → "without compensation" (statute: *tazminatsız*).
   Keys: `metaDescription`, `answer`, `sections.s1/s2(en)/s3.body`, `faq.q1/q2/q3`,
   `cta.note`.
3. **NDA penalty — one-sided picture of the penalty.** Added the verified limits that
   stop a user reading a large penalty as automatically enforceable: judge reduces an
   excessive penalty of its own motion (TBK 182/3), merchant exception (TTK 22),
   excess loss needs fault (TBK 180/2), and that by default the creditor claims
   performance **or** penalty (TBK 179/1), so the clause should say whether it is
   cumulative. HMK 200 was tied to "asserting the breach" — a breach is a fact, not a
   legal transaction; now tied to proving the agreement and the penalty. EN q2 said
   the penalty "removes" the burden where TR said "lightens": both now say "up to the
   agreed amount". Keys: `answer`, `sections.s1/s3.body`, `faq.q1/q2.answer`.
4. **Freelance IP.** "Moral rights' exercise can be left to another" was unverified —
   removed; moral rights now "personal and as a rule not transferred like economic
   rights". "Must state when the transfer takes effect" was presented as a legal
   requirement — now advice. Product claim "the system never invents a rights transfer
   — you write that clause" was wrong for the AI path (a draft may contain one if the
   user mentions it) — now "may be written; check each right is listed".
   Keys: `answer`, `sections.s2/s3.body`, `faq.q3.answer`, EN `metaDescription`
   (apostrophe pushed it to 160 rendered).
5. **Missing fields — absolute product claims narrowed to what code guarantees.** The
   template path is deterministic (`render.ts`: required-but-empty → placeholder);
   the AI path is a prompt rule. "Asla uydurmaz / never invents anything" narrowed to
   facts (party name, amount, date) and the AI half now says the model is instructed
   to mark rather than invent, plus "check every draft". TR meta suffix aligned with
   repo usage (`SözleşmeAI’ın`). Keys: `metaDescription`, `teaser`(en), `answer`,
   `sections.s3.body`, `faq.q3.answer`.
6. **`aiDrafting.*`.** TR `templates.formNote` called kefalet and limited-share
   transfer "resmî şekle tabi" — kefalet is handwritten written form, TTK 595 is
   notarised signatures; now "kanunda özel bir şekle bağlı", matching EN. `formWarning`
   said *any* form-bound contract triggers a warning — only the four coded types do,
   and only when classified so; now conditional and enumerated (same for `formNote`,
   `faq.formBound`). `lead` / `neverInvent` narrowed to facts; EN "never invents"
   → "does not invent" to match TR. Pricing copy checked against billing: accurate, no
   figures.
7. Meta lengths: every guide meta now ≤155 rendered (incl. yesterday's
   `leaseEssentials` tr 156 / en 158, trimmed).

No legal-guarantee wording, e-signature, petition, "coming soon" or price figure in
scope before or after (scanned).

**Findings NOT fixed (outside edit scope):**

- **E — shipped template clause, flag as live defect.** `employment.term`: "Yasal
  deneme süresi içinde taraflar sözleşmeyi bildirim süresine uymaksızın feshedebilir"
  (EN "During the statutory probation period…"). İş K. 15 (verified today) has no
  statutory default probation; the sentence suggests a termination freedom that exists
  only if a probation period is agreed, and agrees none. Whether a court would read it
  as a 2-month probation clause is unsettled — avukat teyidi gerekir. The fix already
  exists as `_oneriler/employment` → `start_date` proposal (explicit `probationMonths`
  field, `omitWhenEmpty`); needs a `clause` run plus a registry field.
- **F — product gap.** No satış-vaadi contract type; a described promise is at best
  classified `real_estate_sale` and warned about the land registry, not the notary.
  Product decision (new code + `form_requirement = notarized` migration) or a
  `formRequirement.kinds.official_deed` wording that mentions the promise.
- **G — unverified support.** Noterlik K. 60/89 and the land-registry-can-also-draw-up
  question — verify verbatim before any number is printed.
- Findings A–D from 2026-09-27 still open.

**Next run.** Rental live defects (TBK 342, 347/1 — verify first), finding A, then E.

## 2026-09-27 — audit: public guide texts (`guides.*`, both locales)

Mode: `audit`, scoped to the new, uncommitted `/guides` section
(`src/components/guides/guides.ts` + `messages/{tr,en}.json → guides.*`). These are
informational pages, not contract text, so the deliverable was a direct edit of the
message files (requested by the caller) rather than an `_oneriler/` proposal. No
template, migration, `/terms`, `/privacy`, `/about` or `llms.txt` touched.

**Gates.** Before: `check:templates` green (4 templates, tr/en parallel), `check:i18n`
green (1239 keys). After: `check:i18n` green (1239 keys, no keys added or removed),
`npx tsc --noEmit` exit 0 (tsbuildinfo removed first), eslint clean on `guides.ts`.

**Citations verified** (all six the guides use, plus five supporting rows; see
`statutes.md` for source per row and the sourcing caveat — mevzuat.gov.tr was
unreachable from this machine, so Lexpera consolidated texts and agreeing verbatim
reproductions were used): TBK 12, HMK 200, İş K. 8/1, 8/2, 11/1, 2918 SK 20/d → all
`verified 2026-09-27`. Added and verified: İş K. 8/3, TBK 393, 470, 502, FSEK 52.
No citation had to be removed.

**What was wrong in the guide text, and was fixed (tr and en carry the same claim):**

1. **HMK 200 was cited for a rule it does not contain.** The lease guide said "the
   contract is made in at least two copies … (HMK m.200)". Art. 200 is the written-
   evidence requirement above a revalued value threshold; it sets no copy count. Now:
   two copies is stated as *practice*, and HMK 200 as the reason each party should keep
   a signed copy. No threshold amount is printed (it is revalued yearly).
   Keys: `leaseEssentials.{metaDescription,answer,sections.s2.body,faq.q1.answer}`.
2. **Lease guide promised template behaviour it does not have.** "The lease template
   asks for every item above" — the template has no field for the property's nature or
   intended use (that is the pending `_oneriler/rental` `subject` proposal). Rewritten
   to list the fields it actually has and to say what the user must add.
   "mutlaka yer almalıdır" / "must identify" softened: beyond the thing and the rent,
   those items are good practice, not legal essentials. Deposits are not mentioned
   anywhere in the guides.
3. **Employment guide misdescribed the product's warning.** It said the written-form
   notice appears "when the interview finds the contract is fixed-term or over a year".
   The notice is driven by `contract_types.form_requirement` (`employment =
   written_mandatory`, read 2026-09-27) and shows on **every** employment document; the
   user evaluates the condition. Keys `s3.body`, `faq.q3.answer`.
4. **Employment guide: conditional rule sharpened.** FAQ q1 said an indefinite contract
   needs writing "once it exceeds a year" — neither the statute's wording ("bir yıl ve
   daha fazla") nor settled for indefinite-term contracts. Now states the 8/2 rule and
   recommends writing without classifying the user's contract. 11/1 now described as
   the statute does it: a fixed-term contract is *defined* as one made in writing on
   objective conditions. Added the verified 8/3 duty (written statement within two
   months) because it is the practically useful consequence of *not* writing.
   Keys: `answer`, `metaDescription`, `sections.s1.body`, `s2.body`, `faq.q1/q2.answer`.
5. **Vehicle guide understated 2918 SK 20/d.** It said a non-notarised sale agreement
   "can record the agreed terms but does not transfer ownership". The statute says such
   sales and transfers are **geçersiz** (invalid). Rewritten on the statute's own words,
   limited to *registered* vehicles as the text is.
6. **Vehicle guide made a product claim the code does not support** — see finding B
   below. "SözleşmeAI does not produce this type" became "has no ready-made template;
   if you describe it, the contract screen warns about the required form; no text from
   SözleşmeAI replaces the notary". Keys: `metaDescription`, `teaser`, `answer`,
   `sections.s1/s2/s3`, `s2.heading`, `faq.q1/q2/q3.answer`, `cta.note`; and
   `guides.index.metaDescription`.
7. **Freelance guide used "hizmet sözleşmesi" against its TBK meaning.** TBK 393's
   *hizmet sözleşmesi* is the dependent (employment) contract; the guide said "in a
   hizmet sözleşmesi the freelancer commits to a result". Now explains the terminology,
   that freelance work is usually eser (result) or vekâlet (effort), and that the actual
   relationship, not the label, decides. Also: the answer said written form is not
   required (TBK 12) while recommending an IP clause — but a transfer of economic rights
   must be written and list each right (FSEK 52), so that exception is now stated, and
   the guide says the `service` template has no IP article. Keys: `answer`, `s2.body`,
   `s3.body`, `faq.q1.answer`, `faq.q3.answer`.
8. **NDA guide** now says the template is one-way (Açıklayan / Alan Taraf), since it
   discusses mutual NDAs and then points at that template. Key `s2.body`.
9. TR disclaimer typo: "danışman önerilir" → "danışmanın önerilir".

No legal-guarantee wording, e-signature, petition or "coming soon" text was present
before or after (scanned).

**Findings NOT fixed here (outside this audit's edit scope):**

- **A — LIVE DEFECT, shipped copy.** `formRequirement.documentNote.written_mandatory`
  ("Bu türde yazılı şekil zorunludur; belge taraflarca imzalanmadıkça hüküm doğurmaz." /
  "Written form is mandatory for this type; the document has no effect until signed by
  the parties.") is printed next to the disclaimer on **every** employment document,
  preview and PDF. It is unconditional — contradicting İş K. 8/1 and the repo's own
  rule that this copy stays conditional — and "hüküm doğurmaz" asserts a validity
  consequence that 8/2's text does not state. `formRequirement.kinds.written_mandatory`'s
  second sentence ("…sözlü anlaşma bu türde yeterli değildir" / "an oral agreement is
  not sufficient for this type") is unconditional in the same way. Proposed direction:
  make both conditional ("Süresi bir yıl veya daha uzunsa ya da belirli süreliyse
  yazılı yapılmalıdır (İş K. m.8/2, m.11/1)"). Needs a `prompts`/copy run and both
  locales.
- **B — product-fact discrepancy, product decision.** The AI path *does* produce text
  for form-bound types: `TYPE_RULES.vehicle_sale` collects plate/chassis, `/draft` has
  no form-bound refusal, `formRequirement.kinds.notarized` itself says "you can use
  this text as preparation", and the PDF confirm dialog offers "Yine de indir". So
  "does not produce form-bound contracts" in `llms.txt` ("Ne YAPMAZ" and the guide-list
  line "ürün bu sözleşme türünü üretmez"), and in `CLAUDE.md`, is stronger than the
  code. The guides now say only what is true either way. Either the draft path should
  refuse these codes, or those surfaces should say "no template; warns".
- **C — new traffic to known live defects.** The lease guide's CTA goes to the landing
  demo, whose rental scenario seeds `deposit_amount`, so the demo prints the shipped
  `deposit` article (TBK 342 defect) and the `term` article (TBK 347/1 defect). The
  guides themselves say nothing about either, but they will send visitors to both.
  Raises the priority of the two `clause`-mode fixes already on the books.
- **D — `service` template name.** It is titled "Hizmet Sözleşmesi", which in TBK 393
  terms names the employment contract. Not wrong as a commercial label, but worth a
  note in `_oneriler/service` alongside the pending `independence` proposal.

**Next run.** Unchanged priority: the two rental live defects (TBK 342, 347/1 — still
`repo-asserted`, verify first), then finding A.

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

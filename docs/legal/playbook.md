# Playbook

Ordered checklists. The order matters: each one is arranged so that nothing is left
dangling if you stop halfway, and so the type system catches what a human would miss.

---

## A. Revising an article in an existing template

The common case. Two phases, and the first one produces something reviewable on its
own.

**Phase 1 — propose**

1. `npm run check:templates` and `npm run check:i18n`. Green before you start.
2. Read the article in `src/lib/contracts/templates/<id>.ts`, **both locales**.
3. Check it against `statutes.md`. If the provision you need is still
   `repo-asserted`, verify it first — you cannot write new text on an unverified row.
4. Write the proposal to `Hazır Şablonlar/_oneriler/<id>.<tr|en>.md`:
   `## <articleKey>` → `### Proposal` → `### Rationale`. Contract text in the file's
   language, rationale in English. A `##` key that matches no existing article is how
   you propose a new one.
5. `npm run export:templates` — reads your proposal back in the context of the
   article it revises, so you can see it next to the current text.
6. Log it. If the finding is that a *shipped* clause is currently wrong, say so
   explicitly in `log.md` and add it to `state.json` → `openItems`.

**Phase 2 — apply** (only in `clause` mode, or when the user asks)

7. Edit the article body in **both** `content.tr` and `content.en`. Keys and order
   must stay identical; `check:templates` enforces it.
8. New field needed? Add it to `fields`, then add `labelKey` (and `placeholderKey` if
   the form needs a hint) to **both** message files under
   `dashboard.templates.items.<id>.fields.<name>`.
9. New article? See checklist C — it needs a migration.
10. Gates: `npm run check:templates` → `npx tsc --noEmit` → `npm run export:templates`.
    If you touched message files: `npm run check:i18n`, then `rm tsconfig.tsbuildinfo`
    before believing `tsc`.
11. Remove the entry from `_oneriler/` once it is applied — a proposal that has landed
    is noise, and `export:templates` would keep printing it under the article.

---

## B. Adding a new template

Longer, and step 1 is the one that cannot be reordered: `contracts.contract_type` is
a foreign key to `contract_types(code)`, so the row has to exist before any contract
can be created with that code.

1. **Migration file** (write it, do not apply it):
   - widen the `contract_types_code_check` CHECK to include the new code
   - `insert into contract_types (code, name_key, section_keys, form_requirement)`
     with the article keys you are about to write, in order
   - `on conflict (code) do nothing`
   - Precedent: `20260912100000_template_contract_types.sql` and
     `20260914100000_contract_type_form_requirement.sql`.
   - Hand it to the user with the apply command. **Stop here until it is applied** —
     everything below will otherwise pass `tsc` and fail at runtime on the FK.
2. `src/lib/contracts/interview/codes.ts` — add the code to `CONTRACT_TYPE_CODES`.
   It mirrors the CHECK.
3. `src/lib/contracts/interview/registry.ts` — add the field set. `REGISTRY` is an
   exhaustive `Record<ContractTypeCode, …>`, so `tsc` will demand this; that is the
   point. Reuse existing field ids (`payment_terms`, `governing_law`) rather than
   inventing synonyms — the same fact must never land under two names.
4. `src/lib/contracts/templates/<id>.ts`:
   - `fields` — every `{{token}}` you are going to use
   - `content.tr` — first article `parties` with `Rol: {{token}}` lines, last article
     `final_provisions`
   - `content.en` — same keys, same order
   - article keys **1:1 with the `section_keys` you wrote in step 1**
5. `src/lib/contracts/templates/index.ts` — add it to `ALL_TEMPLATES`.
6. `messages/tr.json` **and** `messages/en.json` under
   `dashboard.templates.items.<id>`: `name`, `description`, `articles.<key>` for every
   article, `fields.<name>.label` (+ `.placeholder`), and option labels for any
   `select`. Also the interview labels under `dashboard.interview` for step 3's fields.
7. **Landing copy check.** `templates-section.tsx` renders from the registry, so the
   card appears by itself — but `hero.description` and `faq.items.types.answer` *name*
   individual templates in prose, and `faq.items.types.answer` separately claims how
   many contract types the AI path offers. Both locales.
8. Gates: `npm run check:templates` → `npm run check:i18n` → `rm tsconfig.tsbuildinfo`
   → `npx tsc --noEmit` → `npm run build` → `npm run export:templates`.
9. Verify step 4 against step 1 with one read-only query:
   `select code, section_keys from contract_types where code = '<code>';`
   `check:templates` prints the template's keys for exactly this comparison.

**Do not do this for `real_estate_sale`, `vehicle_sale`, `surety` or
`limited_share_transfer`.** Those codes exist so the classifier can name the need and
the screen can warn. Printing the document would produce something void.

---

## C. Adding an article to an existing template

The trap is that the template and the database disagree silently: `/suggest` reads
`section_keys`, does not find your article, invents a parallel key for the same
clause, and then reports the clause as missing.

1. Migration file appending the key, idempotently. Precedent:
   `20260914120000_template_final_provisions_section_key.sql` —
   `where not ('<key>' = any(section_keys))`. Hand it over; do not apply.
2. Insert the article in **both** locales, at the same index. Never after
   `final_provisions`.
3. Message keys: `dashboard.templates.items.<id>.articles.<key>` in both files.
4. New fields → checklist A step 8.
5. Gates as in A step 10.

---

## D. Changing a form requirement

Form rules follow legislation. Legislation changes. That is why the mapping is a
database row and not a TypeScript constant — changing it must be a migration, not a
deploy.

1. Verify the provision in `statutes.md` first and upgrade its status.
2. Migration file: `update contract_types set form_requirement = '<kind>' where code = '<code>';`
   Hand it over.
3. If the *kind* itself is new (not one of the five in the CHECK): widen the CHECK,
   add the value to `FORM_REQUIREMENTS` in `src/lib/contracts/form-requirement.ts`,
   decide whether it belongs in `BLOCKING`, and add `formRequirement.kinds.<kind>` to
   **both** message files. `requiresExternalForm()` is a type predicate, so `tsc` will
   tell you if a kind has no message key.
4. Warning copy must stay **factual and conditional**. The `written_mandatory` text in
   particular describes a condition the user evaluates (İş K. 8/2, 11/1) — it must not
   assert that *their* contract needs writing, because İş K. 8/1 leaves employment
   contracts form-free as a rule.
5. `TYPE_RULES_TR` / `TYPE_RULES_EN` in `src/lib/ai/interview-prompts.ts` carry one
   sentence per type — update it there too, in both languages, without adding a fifth
   `cache_control` block.

---

## E. Editing the AI legal rules (`prompts` mode)

1. The rule blocks: `CORE_RULES_*`, `QUESTION_STRATEGY_*`, `JURISDICTION_*`,
   `TYPE_RULES_*` in `interview-prompts.ts`; the numbered rules in `draft-tool.ts` and
   `suggest-tool.ts`; `RULES_TR`/`RULES_EN` in `prompts.ts`.
2. **Every one of them exists in a TR and an EN twin.** Edit both or the two languages
   drift apart silently — nothing type-checks prompt prose.
3. Do not add a fifth `cache_control` block. Merge into an existing one; the per-type
   rules and the field vocabulary already share a block for this reason.
4. The prompt must carry the **vocabulary**, not just guidance. A tool schema tells
   the model the shape; only the prompt tells it the allowed field ids, and
   `computeReadiness` silently ignores ids the registry does not know. This has cost a
   whole interview path once already.
5. A **tool-schema** edit is unproven until one real call has gone out with it. Say so
   rather than reporting it as working.
6. Gates: `npx tsc --noEmit` → `npm run lint`.

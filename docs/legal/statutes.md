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
| FSEK | Fikir ve Sanat Eserleri Kanunu (5846) |
| TMK | Türk Medeni Kanunu (4721) |
| Noterlik K. | Noterlik Kanunu (1512) |

Citation style follows the surface, not this file: `TBK m.237` on Turkish surfaces,
`TBK art. 237` on English ones.

## Form and validity

| Provision | Effect (one line) | Mandatory? | Used by | Status |
| --- | --- | --- | --- | --- |
| TBK 12 | Form freedom is the rule; a special form is required only where the law says so (12/1). A form the law prescribes is, as a rule, a validity form; a contract made without it has no effect (12/2). | — | The whole product's premise. `CLAUDE.md` "Form requirements"; `form-requirement.ts` `simple_written`; `guides.items.{leaseEssentials,ndaBasics,freelanceServiceAgreement}` | `verified 2026-09-27` — Lexpera consolidated text (version in force 31.07.2026), both paragraphs read verbatim |
| TBK 237 | (1) A sale of immovable property is valid only if the contract is made in official form. (2) A **promise to sell** immovable property (satış vaadi), buy-back and option contracts are not valid unless made in official form. (3) A pre-emption contract needs written form. The article itself does not name the authority — the land registry for the sale, the notary for the promise, come from other statutes (TMK 706, Tapu K. 26, Noterlik K. 60/89). | yes | `contract_types.form_requirement = official_deed` for `real_estate_sale`; `messages/*.json` → `formRequirement.kinds.official_deed`; `interview-prompts.ts` TYPE_RULES; `guides.items.realEstateSalePromiseVsSale` (answer, s1, s2, faq q2) | `verified 2026-09-28` — three paragraphs reproduced verbatim at mehmettokar.av.tr, consistent with ilhanhelvacidersleri.com and av-saimincekas.com search extracts |
| TMK 705 | Ownership of immovable property is acquired by registration (tescil); inheritance, court judgment, enforcement, occupation, expropriation and other statutory cases acquire before registration. | yes | `guides.items.realEstateSalePromiseVsSale` ("mülkiyet tescille geçer", substance only, no number printed) | `verified 2026-09-28` — first sentence quoted identically across ilhanhelvacidersleri.com, e-uyar and av-saimincekas.com extracts |
| Noterlik K. 60/3, 89 | Notaries draw up (düzenleme şeklinde) immovable-sale promises; a promise merely signature-certified (onaylama) is invalid (Yargıtay line). | yes | `guides.items.realEstateSalePromiseVsSale` ("uygulamada noterde düzenleme şeklinde", substance only, **no number printed**) | `secondary-sourced 2026-09-28` — **not verified**: only law-firm summaries (mihci.av.tr, delilavukatlik.com, ugurhukukburosu.com) were read, not the article text. Some sources say land-registry offices may also draw up the promise; the guide therefore says "in practice" and never "only a notary". Do not cite by number until read verbatim. |
| TBK 583 | Suretyship requires writing, plus the maximum amount, the date and any joint-surety wording **in the surety's own handwriting**. | yes | `form_requirement = handwritten_surety`; `interview/registry.ts` surety field set; TYPE_RULES | `repo-asserted` |
| TBK 584 | A married surety needs the spouse's written consent. | yes | `formRequirement` warning copy; `surety` section key `spousal_consent` | `repo-asserted` |
| TTK 595 | Transfer of a **limited company** share: written form plus notary-certified signatures, and general assembly approval. Does not apply to anonim şirket shares. | yes | `form_requirement = notarized` for `limited_share_transfer`; the code is named for limited companies for this reason | `repo-asserted` |
| 2918 SK 20/d | Every sale and transfer of a **registered** (tescilli) vehicle is carried out by a notary (after checks for tax/fine debts and restrictive records); "Noterler tarafından yapılmayan her çeşit satış ve devirler geçersizdir" — the sale itself is invalid, not merely non-transferring. Current wording from 5942 s.K. (2009). | yes | `form_requirement = notarized` for `vehicle_sale`; TYPE_RULES; `formRequirement.kinds.notarized`; `guides.items.vehicleSaleNotary` | `verified 2026-09-27` — Lexpera consolidated text (version in force 31.07.2026), first and last sentence of (d) read verbatim |
| İş K. 8/1 | An employment contract is, unless the law provides otherwise, **not** subject to a special form. | — | Why the `written_mandatory` warning copy must stay **conditional**; `guides.items.fixedTermEmploymentWrittenForm` | `verified 2026-09-27` — Lexpera consolidated text (version in force 01.05.2026), verbatim |
| İş K. 8/2 | A contract with a term of one year or longer must be made in writing; written contracts are exempt from tax, duty and fees. The text does not say whether the form is one of validity or evidence, nor how it reaches an indefinite-term contract — both are doctrine, so surfaces keep this conditional and never call an unwritten contract void. | yes | `form_requirement = written_mandatory` for `employment`; guide above | `verified 2026-09-27` — Lexpera consolidated text + ≥2 consistent reproductions quoting "Süresi bir yıl ve daha fazla olan iş sözleşmelerinin yazılı şekilde yapılması zorunludur" |
| İş K. 8/3 | Where no written contract is made, the employer must give the employee, within two months at the latest, a written document of the working conditions, hours, basic wage, pay period, term (if fixed) and termination rules; not applicable to fixed-term contracts of up to one month. | yes | `guides.items.fixedTermEmploymentWrittenForm` (s1, faq q1) | `verified 2026-09-27` — Lexpera consolidated text (version in force 01.05.2026) |
| İş K. 11/1 | Defines a fixed-term employment contract as one **made in writing** between employer and employee, in fixed-term work or tied to objective conditions (completion of a specific job, occurrence of a specific event). Writing is part of the definition, alongside the objective-condition requirement. | yes | Same warning; guide above | `verified 2026-09-27` — definition sentence confirmed verbatim across multiple reproductions (yargi.calismatoplum.org and others); Lexpera page returned only the preceding sentence |

## Venue and evidence — why clauses are *absent*

| Provision | Effect | Mandatory? | Used by | Status |
| --- | --- | --- | --- | --- |
| HMK 17 | A choice-of-venue agreement is possible only between merchants and public legal entities. | yes | The reason **no template carries a venue clause**. Block comment above `final_provisions` in all four templates; asserted by `check:templates` | `repo-asserted` |
| HMK 12 | Venue for disputes over rights in rem in immovables is exclusive. | yes | Same | `repo-asserted` |
| İş Mah. K. 6 | Venue in labour disputes is mandatory. | yes | Same | `repo-asserted` |
| HMK 200 | Legal transactions whose value at the time made exceeds the statutory threshold (2,500 TL in the text, revalued every year — **never print an amount**) must be proven by a written instrument (senet), even if the value later drops (200/1); witnesses may be heard only with the other side's express consent (200/2). It says **nothing** about how many counterparts a contract must have — it is why holding a signed copy matters, not a copy-count rule. | — | The counterpart/delivery sentence in every `final_provisions` article; `guides.items.leaseEssentials`; `docs/seo/keywords.md` content angle | `verified 2026-09-27` — statutory text reproduced verbatim at muratocal.av.tr, consistent with ≥3 other reproductions; Lexpera page did not render art. 200 |

## Lease — the mandatory core

These are the provisions the pending `_oneriler/rental.*.md` proposals turn on.
The 2026-10-06 review applied selected corrections directly to the templates.
See `2026-10-06-template-review.md` for primary sources and consolidation limits.

| Provision | Effect | Mandatory? | Used by | Status |
| --- | --- | --- | --- | --- |
| TBK 339 ff. | The provisions on residential and roofed-workplace leases; they apply only to those categories, which is why the property's nature has to be recorded. | yes | `_oneriler/rental.tr.md` → `subject` proposal (new `propertyType` / `usagePurpose` fields); already a required interview fact (`property_type`) | `repo-asserted` |
| TBK 342 | The deposit is capped at three months' rent and must go into a protected time-deposit account; bank release follows the statutory conditions. | yes | Rental `deposit`, demo and AI instructions corrected. | `verified 2026-10-06` — TBMM original enactment, all paragraphs read; consolidation limits in review note |
| TBK 344 | Twelve-month average CPI ceiling on renewal agreements; five-year judicial determination and foreign-currency distinctions remain. | yes | Existing rental `rent` section and AI instructions; no new section key. | `verified 2026-10-06` — TBMM 6098 plus 7161 article 56, read together |
| TBK 347/1 | Landlord cannot terminate solely on expiry; tenant's expiry notice is at least fifteen days; ten-extension-year exception follows its own notice conditions. | yes | Rental `term`, demo and AI instructions corrected. | `verified 2026-10-06` — TBMM original enactment; consolidation limits in review note |
| TBK 352 | Tahliye taahhüdü and the other statutory eviction grounds. | yes | Cited in `20260914100000_contract_type_form_requirement.sql` | `repo-asserted` |

## Contract classification and IP — the freelance guide

Added 2026-09-27 for `guides.items.freelanceServiceAgreement`. The guide states the
substance of these rows **without** citing article numbers; the rows exist so that the
substance is checked, and so a later clause can cite them.

| Provision | Effect | Mandatory? | Used by | Status |
| --- | --- | --- | --- | --- |
| TBK 393 | "Hizmet sözleşmesi" is the contract in which the worker works **dependently** for the employer, for a definite or indefinite term, for a wage — i.e. the TBK name for the employment contract. A freelance "service agreement" is therefore not a TBK *hizmet sözleşmesi* unless the work is dependent. | — | Freelance guide s2, faq q1. Also relevant to the `service` template's name — see `log.md` 2026-09-27 | `verified 2026-09-27` — 393/1–3 reproduced verbatim at av-saimincekas.com, consistent with other reproductions |
| TBK 470 | Eser sözleşmesi: the contractor undertakes to produce a work (a result) for a price. | — | Freelance guide s2 (substance only) | `verified 2026-09-27` — definition quoted consistently across ≥3 reproductions |
| TBK 502 | Vekâlet sözleşmesi: the agent undertakes to carry out a task or transaction for the principal (effort, not a result). | — | Freelance guide s2 (substance only) | `verified 2026-09-27` — definition quoted consistently across ≥3 reproductions |
| FSEK 52 | Contracts and dispositions concerning economic (mali) rights must be **in writing** and must **list each right separately** — a validity requirement. A form exception inside an otherwise form-free service agreement. | yes | Freelance guide answer, faq q3 (substance only). Relevant to the pending `service.intellectual_property` proposal | `verified 2026-09-27` — "Mali haklara dair sözleşme ve tasarrufların yazılı olması ve konuları olan hakların ayrı ayrı gösterilmesi şarttır" reproduced at mehmettokar.av.tr, consistent with other reproductions |

## Probation and penalty clauses — the 2026-09-28 guides

Added 2026-09-28 for `guides.items.employmentProbationPeriod` and
`guides.items.ndaBreachPenaltyClause`.

| Provision | Effect | Mandatory? | Used by | Status |
| --- | --- | --- | --- | --- |
| İş K. 15 | (1) **When the parties put a probation clause into the contract**, it may last at most two months; a collective labour agreement may extend it to four. (2) During probation either party may terminate without notice and without compensation; wages and other rights for days worked are preserved. There is **no statutory default probation** — it exists only if agreed. | yes | Probation guide (answer cites it; s1, s2, faq). Also shows the shipped `employment.term` article's "Yasal deneme süresi içinde…" is misleading — see `log.md` 2026-09-28 | `verified 2026-09-28` — both paragraphs verbatim at app.e-uyar.com (madde 15), consistent with ahmetcan.av.tr and others |
| TBK 179 | (1) If a penalty is agreed for non-performance or improper performance, then unless the contract indicates otherwise the creditor may claim **either** performance **or** the penalty. (2) For a penalty tied to time/place, both unless waived. (3) Debtor may prove a right to withdraw by paying the penalty. | no (default rule) | NDA penalty guide s1 (why the clause must say whether the penalty is cumulative with continued confidentiality) | `verified 2026-09-28` — verbatim at av-saimincekas.com (madde 179) |
| TBK 180 | (1) The agreed penalty is due even if the creditor suffered no loss. (2) Loss exceeding the penalty is recoverable only if the creditor proves the debtor's fault. | yes | NDA penalty guide answer, s1, faq q1/q2 | `verified 2026-09-28` — verbatim at av-saimincekas.com (madde 180), consistent with e-uyar and ilhanhelvacidersleri.com |
| TBK 182 | (1) Parties fix the amount freely. (2) No penalty if the main obligation is invalid or became impossible without the debtor's responsibility (unless otherwise agreed). (3) **The judge reduces an excessive penalty of its own motion.** | yes (182/3) | NDA penalty guide answer, s1 | `verified 2026-09-28` — verbatim at av-saimincekas.com (madde 182) |
| TTK 22 | A debtor with merchant status cannot ask the court to reduce an agreed fee or penalty as excessive in the cases of TBK 121/2, 182/3 and 525. Case law still allows reduction where the penalty would ruin the debtor economically. | yes | NDA penalty guide s1 (substance only, no number printed, "kural olarak") | `verified 2026-09-28` — verbatim at lawindex.com.tr (6102 m.22) |

**Sourcing caveat for every row verified 2026-09-28** — same as below: mevzuat.gov.tr
not attempted again this run (unreachable 2026-09-27); verbatim reproductions used.

**Sourcing caveat for every row verified 2026-09-27.** mevzuat.gov.tr was unreachable
from this machine that day (WebFetch: TLS "unable to verify the first certificate";
curl: connection timeout, with and without `-k`). The texts were read from Lexpera's
consolidated versions where its page rendered the article, otherwise from verbatim
reproductions that agreed with one another. Re-check against mevzuat.gov.tr on the next
run that can reach it; a discrepancy demotes the row to `superseded` per the procedure
below.

## Consumer and data protection

| Provision | Effect | Used by | Status |
| --- | --- | --- | --- |
| 6502 SK | Consumer protection. Art. 48: distance contracts; 14-day withdrawal right without reason; details (exceptions, information duties) delegated to the regulation. | `legal.terms.articles.plans.p5` names the Act; `refunds` deliberately says "ilgili mevzuat" | `verified 2026-09-29` — identity of the Act and art. 48 substance only; secondary sources (tuketici.ticaret.gov.tr compilation listing, Lexpera, law-firm summaries), not the mevzuat.gov.tr text |
| Mesafeli Sözleşmeler Yönetmeliği art. 15 | Withdrawal-right exceptions, incl. services performed instantly in electronic form / intangible goods delivered instantly, and services started with the consumer's approval before the withdrawal period ends. | `/refunds` article 3 ("Dijital içerik istisnası", substance only, no number printed) and the checkout consent checkbox (2026-09-30) | `verified 2026-09-29` — **substance only, cite without the bent letter**: original RG 27.11.2014 text read (items ğ, h); the 2022 amendment re-lettered the article and Danıştay annulled some added items, and Lexpera / hukukcularevi.com disagree on current letters; mevzuat.gov.tr PDF could not be parsed |
| Mesafeli Sözleşmeler Yönetmeliği art. 5 | Pre-contract information must include, where an art. 15 exception applies, that the consumer cannot withdraw or under which conditions the right is lost. | The checkout consent checkbox text (`dashboard.contractScreen.pdf.consentLabel`), recorded server-side per purchase (2026-09-30) | `verified 2026-09-29` — original RG 2014 text; current item letter not confirmed, cite without it |
| KVKK 5/2-ç (with GDPR 6/1-c) | Processing necessary to comply with a legal obligation. | `legal.privacy` article text | `repo-asserted` |
| KVKK 5/2-e (with GDPR 6/1-f) | Processing necessary to establish, exercise or protect a right ("bir hakkın tesisi, kullanılması veya korunması için veri işlemenin zorunlu olması"). | `legal.privacy.articles.purposes.i3` — basis for keeping the withdrawal-consent record (`pdf_payment_consents`) | `verified 2026-09-30` — kvkk.gov.tr "Kişisel Verilerin İşlenme Şartları" (kvkk.gov.tr/Icerik/4190) and consistent reproductions |
| KVKK 4/2-(d) | Processing principle: data kept only "İlgili mevzuatta öngörülen veya işlendikleri amaç için gerekli olan süre kadar". | `legal.privacy.articles.retention.*` (no number printed) — basis for tying retention to the reason, not "never deleted" (log 2026-10-13) | `verified 2026-10-13` — verbatim, consolidated 2022 copy of the mevzuat.gov.tr PDF (1.5.6698, acibadem.edu.tr mirror); Law 7499 (2024) amended arts. 6, 9 and the fine-appeal rule only; mevzuat.gov.tr did not resolve |
| KVKK 7/1–3 | Once the reasons for processing cease, the controller deletes, destroys or anonymises, ex officio or on the data subject's request; other laws reserved (7/2); procedure by regulation (7/3). | `legal.privacy.articles.retention.p2` (substance, no number) | `verified 2026-10-13` — verbatim, same source |
| KVKK 11/1-(e) | Right to request deletion or destruction "7 nci maddede öngörülen şartlar çerçevesinde". | `legal.privacy.articles.rights.i5` | `verified 2026-10-13` — verbatim, same source |
| KVKK 13/1–3 | Application in writing or by Board-designated method; controller resolves "en kısa sürede ve en geç otuz gün içinde" free of charge (tariff fee possible for extra cost); accepts, or rejects with reasons, in writing or electronically. | `legal.privacy.articles.rights.p3` (proposed "en geç otuz gün", no number) | `verified 2026-10-13` — verbatim, same source |
| Silme, Yok Etme veya Anonim Hale Getirme Yönetmeliği art. 7/1, 11, 12/1 | 7/1: all conditions of KVKK 5–6 ceased → delete/destroy/anonymise. 11: ex officio at the first periodic destruction (interval ≤ 6 months); a controller without a retention-policy duty does it within 3 months of the duty arising. 12/1: on request — (a) conditions ceased → act, resolve within 30 days; (b) notify third-party recipients; (c) conditions persist → may reject with reasons within 30 days. | Rationale for `retention.r4Value`/`r5Value`/`p3` (log 2026-10-13); nothing printed | `verified 2026-10-13` — kvkk.gov.tr/Icerik/5441 (model-summarised fetch; quoted sentences returned verbatim). Which art. 11 branch applies to this operator (VERBİS threshold) is **not** established |
| Veri Sorumlusuna Başvuru Usul ve Esasları Hakkında Tebliğ art. 5/1 | Application may be sent in writing, by KEP, secure e-signature, mobile signature, or from the e-mail address previously notified to and registered in the controller's system, or via an application built for the purpose. | Proposed `dashboard.pages.settings.data.account`, `contact.channels.privacy.body` (no number printed) | `verified 2026-10-13` — verbatim quotation in KVKK Board decision 2019/296 (kvkk.gov.tr/Icerik/6557) |
| KVKK 5/2-(f) (with GDPR 6/1-f) | Legitimate interest: "İlgili kişinin temel hak ve özgürlüklerine zarar vermemek kaydıyla, veri sorumlusunun meşru menfaatleri için veri işlenmesinin zorunlu olması". | `legal.privacy.articles.purposes.i4` (already printed; proposed extension to AI cost measurement, log 2026-10-13 second run) | `verified 2026-10-13` — exact-phrase search matched multiple reproductions (cottgroup and others); mevzuat.gov.tr unresolvable, kvkk.gov.tr/Icerik/4190 PDF did not parse. GDPR 6(1)(f) verbatim at gdpr-info.eu |
| GDPR art. 12(3), 13(2)(a) | 12(3): answer to a rights request "without undue delay and in any event within one month", extendable by two months. 13(2)(a): inform of the storage period "or if that is not possible, the criteria used to determine that period". | Rationale for concrete periods in `retention.*` and the 30-day closure sentence; nothing printed | `verified 2026-10-13` — gdpr-info.eu |
| Silme Yönetmeliği art. 4, 5/1–3, 7/3, 11/1–4 | 4: *anonim hale getirme* = cannot be linked to a person "başka verilerle eşleştirilse dahi"; *periyodik imha* defined. 5/1: the retention-and-destruction-policy duty attaches to controllers obliged to register with VERBİS; 5/3: without it the deletion duty remains. 7/3: every deletion/destruction/anonymisation operation is recorded and the records kept "en az üç yıl". 11/1–2: first periodic destruction, interval ≤ 6 months; 11/3: no policy duty → within three months; 11/4: Board may shorten. | Rationale for the monthly purge and closure record (proposal `2026-10-13-saklama-sureleri-ve-guven.md`); nothing printed | `verified 2026-10-13` — kvkk.gov.tr/Icerik/5441 (model-summarised fetch; sentences returned verbatim) |
| VERBİS exemption — Board decisions 2025/1572 (04.09.2025; RG 01.10.2025/33034) and 2025/2393 (25.12.2025) | Exempt: < 50 employees **and** balance sheet < 100 million TL, main activity not special-category data; for controllers keeping no balance-sheet books only the employee criterion applies. | Rationale: Yönetmelik 11/3 (three months) is the operator's branch; nothing printed | `secondary-sourced 2026-10-13` — erdem-erdem.av.tr summary, consistent search extracts; decision text not read |
| KVKK Board principle decision 2026/347 (18.02.2026; RG 24.03.2026/33203) | Aydınlatma and açık rıza must be separate texts and steps; "okudum ve kabul ediyorum" / "okudum ve onaylıyorum" in an aydınlatma context is unlawful; "okudum ve anladım" is the appropriate statement; "aydınlatma metinleri sözleşme niteliği taşımamaktadır". | **Live defect**: `auth.signup.privacyConsentLabel`, `validation.privacyRequired`, `privacy.dataCategories.i7`, `retention.r1Value`, `privacy.controller.p2` (log 2026-10-13 second run) | `verified 2026-10-13 (substance)` — Lexpera and hukukihaber.net via model-summarised fetches, agreeing; kvkk.gov.tr text not read |
| Aydınlatma Tebliği art. 5/1-(f) | Where processing rests on explicit consent, aydınlatma and consent are carried out separately. | Supporting (d); nothing printed | `secondary-sourced 2026-10-13` — search extracts only |
| Mesafeli Sözleşmeler Yönetmeliği art. 20/1 | "Satıcı veya sağlayıcı … cayma hakkı, bilgilendirme, teslimat ve diğer hususlardaki yükümlülüklerine dair her bir işleme ilişkin bilgi ve belgeyi üç yıl boyunca saklamak zorundadır." (amended RG 23.08.2022/31932) | Basis for the recommended three-year period for payment/consent rows; nothing printed | `verified 2026-10-13` — Lexpera consolidated text (model-summarised fetch, sentence returned verbatim). Whether the operator (not LS as MoR) is the "satıcı/sağlayıcı" is a lawyer question |
| TBK 146 | "Kanunda aksine bir hüküm bulunmadıkça, her alacak on yıllık zamanaşımına tabidir." | Option C for payment rows (not recommended); nothing printed | `verified 2026-10-13` — av-saimincekas.com verbatim |
| 6502 SK art. 16 | Provider's liability for a defective service: two years from performance unless a longer period is set. | Option B for payment rows; nothing printed | `secondary-sourced 2026-10-13` — law-firm pages, substance only |
| VUK 253; TTK 82 | VUK: books and documents kept five years from the year following their year. TTK: merchants keep books and documents ten years. | Rationale that these do **not** set the period for `contract_payments` (LS is MoR and invoice issuer); nothing printed | `secondary-sourced 2026-10-13` — substance only |
| KVKK 10 | Duty to inform — requires the controller's identity, including an address. 10/1: (a) identity of the controller and any representative, (b) purpose of processing, (c) **to whom and for what purpose the data may be transferred** ("aktarılabileceği" — recipient groups, stated as a possibility). | **Launch blocker.** `legal.entity.address` is still empty; `legal.entity.legalName` is deliberately empty because no company is registered yet. Also the basis for keeping a conditional payment-provider row in `legal.privacy.articles.processors` (log 2026-09-30). | `verified 2026-09-30` — items (a)–(c) only, wording quoted on kvkk.gov.tr "Aydınlatma Yükümlülüğü" page and consistent reproductions; the "including an address" reading (Aydınlatma Tebliği) is still repo-asserted |

## Third-party terms relied on

Not legislation, but the site's legal copy makes statements about them, so they are
tracked with the same discipline: a statement about the provider is written only on a
row checked in that run, and the row goes stale when the provider updates the document.

| Document | What the copy relies on | Used by | Status |
| --- | --- | --- | --- |
| Paddle Buyer Terms (`paddle.com/legal/buyer-terms`; also served at `/legal/checkout-buyer-terms`), last updated 31 March 2026 | Paddle is the "authorised reseller" — the buyer purchases from Paddle; accepted by completing a transaction; selling entity by buyer location: Paddle.com Inc. (US), Paddle.com (Canada) Ltd. (Canada), Paddle.com Market Limited (rest of world); charges include applicable taxes; confirmation e-mailed. **The immediate-supply consent clause (s. 15) covers EU/EEA and UK consumers only — Turkey is not mentioned.** | `legal.terms.articles.plans.p6`, `legal.refunds.articles.scope.p2`, `legal.privacy.articles.processors.r5*` | `verified 2026-09-30` — WebFetch (summarising fetch; quotes as returned) |
| Paddle Refund Policy (`paddle.com/legal/refund-policy`), last updated 31 March 2026 | s. 2.3 Turkey/Israel: 14-day statutory withdrawal right for "some digital content and service contracts"; the "express consent to waive" exception is under s. 2.2 (EU/EEA/CH/UK) only; request via the receipt's support link or paddle.net "Request refund"; refund to the same payment method where possible, within 14 days of approval; otherwise non-refundable unless required by law, plus discretionary refunds. | `legal.refunds.articles.{deliveredDocuments,request}.*` | `verified 2026-09-30` — WebFetch, three reads agreeing |
| Paddle Privacy Notice (`paddle.com/legal/privacy`), updated 16 March 2026 | The Paddle entities are controllers of buyer data; collect billing address, payment method and card details, e-mail, IP/device data. | `legal.privacy.articles.processors.{p1,r5Value}`, `transfers.p2` | `verified 2026-09-30` — WebFetch |
| Paddle help centre — tax handling and domain review | As merchant of record Paddle calculates, charges and remits sales tax/VAT and issues compliant invoices. Domain review requires Terms, Refund Policy and Privacy Policy in navigation and the legal name in the Terms; **no stated content requirement for the refund policy**. | `legal.terms.articles.plans.p6`, `parties.p1` | `verified 2026-09-30` — WebFetch |
| Whether Paddle's checkout collects an express immediate-supply consent from a **Turkish** consumer | — | Nothing may rely on it. `deliveredDocuments.p2` is worded to be true either way. | **not verified** |
| Supabase Auth soft delete (`supabase/auth`, `internal/models/user.go`, master) | `SoftDeleteUser`: email/phone → `sha256(id + value)` obfuscation, `encrypted_password` → null, tokens cleared, `deleted_at` set, **every key of `raw_user_meta_data` and `raw_app_meta_data` set to null**, `Logout`. `SoftDeleteUserIdentities`: `identity_data` keys nulled, `provider_id` obfuscated. | Closure runbook (R1: consent timestamps must be copied before soft delete; R4: hashed e-mail is a pseudonym), proposal `2026-10-13-saklama-sureleri-ve-guven.md` | `read 2026-10-13` — WebFetch of the raw source (model-summarised) |
| Vercel default function region | `iad1` (Washington, D.C.) for new projects unless set in project settings or `vercel.json` | Badge 1 narrowed (data processed outside the EU) | `search extract 2026-10-13`; this project's actual region not established (no `regions` in repo) |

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

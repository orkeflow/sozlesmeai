# Resignation letter

Records the employee's resignation, the last working day and the handover.

> This file is GENERATED — do not edit by hand. To refresh: `npm run export:templates`
> Source: `src/lib/contracts/templates/resignation.ts`
> `resignation` · `resignation` · v1 · Human resources

## Information to be filled in

| Field | Label | Type | Group | Required | Default |
| --- | --- | --- | --- | --- | --- |
| `employeeName` | Full name | text | Parties | yes | — |
| `employeeId` | ID number | text | Parties | yes | — |
| `employerName` | Employer legal name | text | Parties | yes | — |
| `position` | Role or position | text | Subject | yes | — |
| `resignationDate` | Notice date | date | Term and dates | yes | — |
| `lastWorkingDay` | Last working day | date | Term and dates | yes | — |
| `handoverNotes` | Handover notes | textarea | Additional details | no | — |
| `specialTerms` | Additional notes | textarea | Additional details | no | — |

## Letter text

### 1. Parties

Employee: [Full name]
ID No: [ID number]

Employer: [Employer legal name]

### 2. Resignation Statement

I wish to resign of my own accord from the position of [Role or position] that I hold at [Employer legal name]. I am submitting this notice on [Notice date].

This decision has been taken of my own free will.

**Proposed change**

> I wish to resign of my own accord from the position of [Role or position] that I hold at [Employer legal name]. I am submitting this notice on [Notice date].

**Rationale** — The only change is the removal of "This decision has been taken of my own free will." The sentence gains the employee who fills in the document nothing, and costs them something: if it is later argued that the resignation was given under pressure, that sentence in a signed document becomes direct evidence against them. The first sentence already says "of my own accord"; the second only repeats the statement and increases the burden of proof.

Since the party completing this first-person document is the employee, a product putting a sentence that works against its own user into the text by default is not defensible. A user who wants it can add it under "Additional notes".

A second warning follows from this. If the employee has just cause under Labour Act art. 24 — unpaid wages or overtime, social security premiums underreported, conduct by the employer or a colleague that has become intolerable — resigning without stating that reason forfeits their severance pay. This template produces only a resignation without cause; where there is just cause, `Hazır Dilekçeler/taslak-hakli-nedenle-fesih.tr.md` should be used instead. A step on the form asking about this distinction is recommended.

### 3. Last Working Day

My last working day is [Last working day]. Until that date I shall fulfil the obligations arising from applicable employment law and from my employment agreement.

**Proposed change**

> My last working day is [Last working day]. That date has been set taking into account the notice period provided for my length of service by Labour Act art. 17.
>
> Until that date I shall fulfil the obligations arising from applicable employment law and from my employment agreement.

**Rationale** — Failing to observe the notice period makes a resigning employee liable for payment in lieu of notice, and the current text has neither a sentence nor a field about it. The period depends on length of service: two weeks up to six months, four weeks from six months to one and a half years, six weeks from one and a half to three years, and eight weeks beyond three years.

Two improvements go together. Adding `employmentStartDate` (optional, date) would let the form work out the minimum notice period for the employee's service and show a floor for the last working day. Independently, a check that `lastWorkingDay` cannot fall before `resignationDate` should be added — today the two dates can contradict each other freely and the document can come out internally inconsistent. The AI interview path already has a `notice_period` field.

### 4. Handover

_If **Handover notes** is left empty, this article does not appear in the document._

The work, files and company property assigned to me that are to be handed over by my last working day are as follows:

[Handover notes]

The handover will be made in writing to the person nominated by the Employer.

### 5. Entitlements

I request that salary accrued as at my last working day, unused annual leave and any other amounts owed to me be paid in accordance with applicable law. This notice does not mean that I waive any statutory rights that have arisen or may arise.

**Proposed change**

> I request that salary accrued as at my last working day, pay for unused annual leave and any other amounts owed to me be paid in accordance with applicable law.
>
> This notice does not mean that I waive any statutory rights that have arisen or may arise; it is neither a release nor a settlement agreement.

**Rationale** — The article already carries the most valuable sentence in this document and should be kept. The only addition is the clarification at the end of the second paragraph: in practice resignation letters are sometimes pressed into service as releases, and stating plainly what the document is not closes that argument before it starts.

### 6. Confidentiality

I confirm that I shall not share with third parties, including after the end of the employment, any trade secrets or customer information learned during my employment.

**Proposed change**

> I confirm that I shall not share with third parties, including after the end of the employment, any trade secrets or customer information learned during my employment. This statement does not widen the scope of the confidentiality obligation in my employment agreement and creates no new obligation.

**Rationale** — Two changes are proposed. First, the article should become optional: a unilateral letter carries an unconditional and open-ended confidentiality undertaking that benefits only the employer. Where the employment agreement already contains a confidentiality clause the article is a repetition; where it does not, it becomes a new burden the employee takes on unilaterally while leaving. New field: `includeConfidentiality` (select), with the article bound to it through `omitWhenEmpty`.

Second, if the article stays, the closing sentence should be added: saying that the statement does not widen the existing obligation stops the signing of the letter from creating a duty the contract never imposed.

### 7. Additional Notes

_If **Additional notes** is left empty, this article does not appear in the document._

[Additional notes]

### 8. Counterparts and Delivery

This letter has been drawn up in two counterparts. One counterpart has been delivered to the employer; the other, signed and date-stamped as received, remains with me.

---

_This file shows the text of a draft agreement; it is not legal advice and not a guarantee of validity. Proposed changes are draft text and need confirmation by a lawyer._

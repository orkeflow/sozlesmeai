# Employment agreement

Defines position, salary, working hours and leave for an open-ended employment relationship.

> This file is GENERATED — do not edit by hand. To refresh: `npm run export:templates`
> Source: `src/lib/contracts/templates/employment.ts`
> `employment` · `employment` · v1 · Employment

## Information to be filled in

| Field | Label | Type | Group | Required | Default |
| --- | --- | --- | --- | --- | --- |
| `employerName` | Employer legal name | text | Parties | yes | — |
| `employerTaxNo` | Employer tax number | text | Parties | yes | — |
| `employeeName` | Employee full name | text | Parties | yes | — |
| `employeeId` | Employee ID number | text | Parties | yes | — |
| `position` | Position | text | Subject | yes | — |
| `workMode` | Work mode (options: on-site, hybrid, remote) | select | Subject | yes | `onsite` |
| `workplaceAddress` | Workplace address | textarea | Subject | yes | — |
| `salaryAmount` | Monthly gross salary (TRY) | number | Fees and payment | yes | — |
| `startDate` | Start date | date | Term and dates | yes | — |
| `weeklyHours` | Weekly working hours | number | Term and dates | yes | `45` |
| `annualLeaveDays` | Annual leave (days) | number | Term and dates | no | — |
| `specialTerms` | Special terms | textarea | Additional details | no | — |

## Agreement text

### 1. Parties

Employer: [Employer legal name]
Tax No: [Employer tax number]

Employee: [Employee full name]
ID No: [Employee ID number]

### 2. Role and Position

The Employee shall work for the Employer in the position of [Position]. The Employee shall carry out the duties of that position in line with the Employer's instructions and the rules in force at the workplace.

### 3. Commencement

The employment begins on [Start date]. The agreement is for an indefinite term. During the statutory probation period either party may terminate without observing a notice period.

**Proposed change**

> The employment begins on [Start date]. The agreement is [Type of term].
>
> The parties have agreed a probation period of [Probation period (months)] months. During the probation period either party may terminate the agreement without observing a notice period and without compensation; the Employee's wages and other entitlements for days actually worked are reserved.

**Rationale** — The current sentence — "During the statutory probation period either party may terminate without observing a notice period" — is factually wrong. Labour Act art. 15 provides no probation period that runs by itself. A probation period exists only if the parties agree one, and it may not exceed two months (extendable to four by collective agreement). The template also has no field for it, so the article cannot be correct under any circumstances: it suggests to both sides a freedom to terminate that does not exist.

Two new fields are needed: `probationMonths` (optional, number, max 2) and `employmentDuration` (required, select: indefinite / fixed term). The probation paragraph must not reach the document when `probationMonths` is empty — it belongs in its own `omitWhenEmpty` article. The term type matters too: the two cases where writing is mandatory (art. 8/2 for one year or longer, art. 11 for fixed term) are exactly what the on-screen form warning is about, yet the template can produce neither. The AI interview path already requires `employment_duration`.

### 4. Remuneration

The Employee is paid a gross monthly salary of TRY [Monthly gross salary (TRY)]. The salary is transferred to the Employee's bank account each month after statutory deductions.

**Proposed change**

> The Employee is paid a gross monthly salary of TRY [Monthly gross salary (TRY)]. The salary may not fall below the statutory minimum wage in force.
>
> After statutory deductions the salary is transferred to the Employee's bank account no later than day [Salary payment day] of the following month.

**Rationale** — Two additions. The minimum-wage sentence is a reminder rather than a safeguard: the field accepts any number and nothing warns when a figure below the minimum wage is entered — a check on the form is recommended as well. The payment day is absent from the document entirely; Labour Act art. 32 requires wages to be paid at least monthly, and an unrecorded payment day is one of the first things disputed in wage claims. New field: `salaryPaymentDay` (optional, number).

### 5. Working Hours

Weekly working time is [Weekly working hours] hours. The distribution of working time across the week is set by the Employer within the limits of applicable employment law. Overtime is compensated by pay or time off as required by law.

**Proposed change**

> Weekly working time is [Weekly working hours] hours. The distribution of working time across the week is set by the Employer within the limits of applicable employment law.
>
> The Employee consents to overtime where the nature of the work or the requirements of the workplace make it necessary. Overtime may not exceed two hundred and seventy hours per year. Overtime is compensated by the premium pay required by law or, at the Employee's request, by time off in lieu.

**Rationale** — Labour Act art. 41 requires the employee's written consent to overtime; in practice that consent is placed in the contract or an annex, and the current article skips it, saying only that overtime is compensated as the law requires. The annual ceiling of two hundred and seventy hours is also in art. 41. One limit is worth knowing: although consent given in the contract is accepted at the outset, practice requires written consent to be renewed each year — this article records the first consent, it does not remove that obligation.

### 6. Place of Work

Work mode: [Work mode].

Workplace address: [Workplace address]

Where the nature of the work requires it, the Employer may change the Employee's place of work to the extent permitted by employment law.

**Proposed change**

> Work mode: [Work mode].
>
> Workplace address: [Workplace address]
>
> Where the work or the workplace requires it, the Employer may assign the Employee to its other workplaces within the same province. If a material change to working conditions is intended, the Employer notifies the Employee in writing; unless the Employee accepts it in writing within six working days, the change does not bind the Employee.

**Rationale** — The current sentence — "the Employer may change the Employee's place of work to the extent permitted by employment law" — is not a workable reservation of the right to vary under Labour Act art. 22: it gives the Employer no definite power and the Employee no protection. Writing the limit of the transfer power explicitly (same province) makes the reservation usable, and putting the six-working-day rule of art. 22 in the document lets the employee see their own right. The article as proposed is neutral; in its current form it gives neither side anything to rely on.

### 7. Annual Leave

The Employee is entitled to paid annual leave as provided by applicable law. In addition to the statutory minimum, the parties have agreed on [Annual leave (days)] days of leave per year. The timing of leave is agreed between the parties according to operational needs.

**Proposed change**

> The Employee is entitled to paid annual leave as provided by applicable law.
>
> The parties have agreed that the annual paid leave entitlement is [Annual leave (days)] days in total. This period may not fall below the statutory minimum for the Employee's length of service; if it does, the statutory period applies.
>
> The timing of leave is agreed between the parties according to operational needs.

**Rationale** — The current sentence reads "[i]n addition to the statutory minimum, the parties have agreed on {{annualLeaveDays}} days of leave per year". A user will almost certainly enter their total leave entitlement (say 14), and the document then promises 14 days on top of the statutory minimum — an outcome nobody intended. The proposal leaves one reading: the number entered is the total and cannot go below the statutory floor.

The field should also become required with a default of 14 (the statutory minimum under Labour Act art. 53 for one to five years of service). Because it is optional today, leaving it empty prints "… [Annual leave (days)] days" as an em dash in the document, with no warning.

### 8. Confidentiality

The Employee shall not disclose to third parties any trade secrets, customer information or data concerning the Employer's business processes learned during the employment. This obligation survives the end of the employment.

### 9. Termination

Either party may terminate this agreement by observing the notice periods set out in applicable employment law. The right of immediate termination for just cause is reserved.

### 10. Special Terms

_If **Special terms** is left empty, this article does not appear in the document._

[Special terms]

### 11. Final Provisions

This agreement has been drawn up in two counterparts and read and signed by the parties. A signed counterpart is delivered to the employee. Turkish law and the labour legislation in force apply to disputes arising from this agreement.

---

_This file shows the text of a draft agreement; it is not legal advice and not a guarantee of validity. Proposed changes are draft text and need confirmation by a lawyer._

# Lease agreement

A lease covering the parties, rent, term and payment terms for a home or business premises.

> This file is GENERATED — do not edit by hand. To refresh: `npm run export:templates`
> Source: `src/lib/contracts/templates/rental.ts`
> `rental` · `rental` · v1 · Lease

## Information to be filled in

| Field | Label | Type | Group | Required | Default |
| --- | --- | --- | --- | --- | --- |
| `landlordName` | Landlord name or company | text | Parties | yes | — |
| `landlordId` | Landlord ID or tax number | text | Parties | yes | — |
| `tenantName` | Tenant name or company | text | Parties | yes | — |
| `tenantId` | Tenant ID or tax number | text | Parties | yes | — |
| `propertyAddress` | Address of the leased property | textarea | Subject | yes | — |
| `rentAmount` | Monthly rent (TRY) | number | Fees and payment | yes | — |
| `depositAmount` | Deposit (TRY) | number | Fees and payment | no | — |
| `paymentDay` | Payment day of month | number | Fees and payment | yes | — |
| `paymentMethod` | Payment method (options: bank transfer, cash) | select | Fees and payment | yes | `bank` |
| `startDate` | Lease start date | date | Term and dates | yes | — |
| `durationMonths` | Term (months) | number | Term and dates | yes | `12` |
| `specialTerms` | Special terms | textarea | Additional details | no | — |

## Agreement text

### 1. Parties

Landlord: [Landlord name or company]
ID / Tax No: [Landlord ID or tax number]

Tenant: [Tenant name or company]
ID / Tax No: [Tenant ID or tax number]

### 2. Subject of the Agreement

The subject of this agreement is the lease by the Landlord to the Tenant of the property identified below.

Address of the property: [Address of the leased property]

The Tenant shall not use the property for any purpose other than the one set out in this agreement.

**Proposed change**

> The subject of this agreement is the lease by the Landlord to the Tenant of the property identified below.
>
> Address of the property: [Address of the leased property]
> Type of property: [Type of property]
> Permitted use: [Permitted use]
>
> The Tenant shall not use the property for any purpose other than the permitted use stated above.

**Rationale** — The current article refers to "the purpose set out in this agreement", but no field records that purpose — the document points at a term it never states, so the article cannot be applied. Two new fields are needed: `usagePurpose` (required, text) and `propertyType` (required, select: residential / roofed workplace / other). The type is not cosmetic: the mandatory regime of TBK art. 339 and following applies to residential and roofed-workplace leases, while other leases fall under the general provisions — so this distinction decides whether the `term` and `deposit` articles below are correct. The AI interview path already requires the same fact as `property_type`.

### 3. Rent

The monthly rent is agreed at TRY [Monthly rent (TRY)]. The rent may not be changed during the term without the written agreement of both parties.

**Proposed change**

> The monthly rent is agreed at TRY [Monthly rent (TRY)]. The rent may not be changed during the term without the written agreement of both parties. Any increase for renewed terms is governed by the "Rent increase" article below.

**Rationale** — The only change is the cross-reference to the new increase article. The current sentence says the rent will not change during the term, while the `term` article extends the agreement by one year — and nothing in between says what the rent becomes in the extended year.

### 4. Deposit

_If **Deposit (TRY)** is left empty, this article does not appear in the document._

Upon signing this agreement the Tenant shall pay the Landlord a deposit of TRY [Deposit (TRY)]. The deposit is returned to the Tenant after the agreement ends and the property is handed back, less any damages and unpaid amounts.

**Proposed change**

> Upon signing this agreement the Tenant provides security of TRY [Deposit (TRY)]. The security may not exceed three months' rent.
>
> The security is not paid to the Landlord in cash. The Tenant deposits the amount in a time savings account at a bank, to be withdrawn only with the Landlord's consent, and evidences the opening of that account to the Landlord. The bank may release the security only with the consent of both parties, on a final enforcement proceeding, or on a final court decision.
>
> If, within three months of the end of the lease, the Landlord has not notified the bank in writing that it has brought a claim relating to the lease or started enforcement or bankruptcy proceedings against the Tenant, the bank is obliged to return the security at the Tenant's request.

**Rationale** — The current article has the security paid directly to the Landlord; TBK art. 342/2 requires the opposite — the money goes into a time savings account that cannot be drawn without the landlord's consent. The three-month ceiling in art. 342/1 appears neither in the text nor on the `depositAmount` field, so a user entering six months' rent gets no warning. The third paragraph is the tenant-side release rule of art. 342/3 and the most practically useful sentence of the article. A `depositAmount ≤ 3 × rentAmount` check on the form is also recommended. This article assumes a residential or roofed-workplace lease — the property-type field proposed for `subject` makes that assumption visible. Confirmation by a lawyer is needed.

### 5. Term

The lease begins on [Lease start date] and runs for [Term (months)] months. Unless either party gives written notice at least thirty days before the end of the term, the agreement is extended by one year on the same terms.

**Proposed change**

> The lease begins on [Lease start date] and runs for [Term (months)] months.
>
> Unless the Tenant gives written notice at least fifteen days before the end of the term, the agreement is extended by one year on the same terms, and it is extended again in the same way each year.
>
> The Landlord may not end the agreement by relying on the expiry of the term. The Landlord's right to end the agreement without giving a reason arises only at the end of the ten-year extension period, and then only on written notice given at least three months before the end of each following extension year. The Landlord's rights of termination and eviction on the grounds listed in the law are reserved.

**Rationale** — The current sentence is wrong in two directions. First, it says "either party": in a residential or roofed-workplace lease the landlord cannot end the agreement by relying on the expiry of the term (TBK art. 347/1), so the text reads as granting an exit that does not exist. Second, it sets the notice period at thirty days: the law gives the tenant a minimum of fifteen days, and since art. 347 is mandatory a term placing a heavier notice burden on the tenant does not bind them. The last paragraph keeps the post-ten-year exception and the statutory eviction grounds visible, so the landlord is not misled either. Confirmation by a lawyer is needed.

### 6. Payment

The rent is paid to the Landlord by [Payment method] on day [Payment day of month] of each month. If payment is late, the Landlord reserves the right to claim default interest.

**Proposed change**

> The rent is paid on day [Payment day of month] of each month into the Landlord's bank account stated below.
>
> Bank / IBAN: [Landlord IBAN]
>
> If payment is late, the Landlord reserves the right to claim default interest. The parties have agreed no penalty clause, and no acceleration of future rent, for late payment of the rent.

**Rationale** — Two changes. First, the payment method: tax legislation requires residential and workplace rent to be paid through a bank or the postal service, and payment in cash does not meet that requirement — the `cash` option on `paymentMethod` leads users into that position without telling them. If the option stays, the form needs a note; an IBAN field (`landlordIban`) is needed in any case, because the article refers to an account that no field records. Second, the closing sentence: the current text already behaves correctly by not including a penalty clause or an acceleration clause (TBK art. 346 makes both void), and saying so explicitly stops either from being copied in out of habit from off-the-shelf leases. Confirmation by an accountant is recommended.

### 7. Obligations of the Parties

The Tenant shall use the property with care and shall remedy any damage caused by their own fault. The Landlord shall hand over the property fit for the agreed use and keep it in that condition for the term.

The Tenant may not make permanent alterations, transfer the property to a third party or sublet it without the Landlord's written consent.

### 8. Dues and Utilities

Utility subscriptions such as electricity, water, gas and internet, together with usage-based service charges, are borne by the Tenant. Mandatory expenses relating to the main structure and property tax are borne by the Landlord.

### 9. Termination

Either party may terminate this agreement if the other breaches its obligations and fails to remedy the breach within a reasonable period given to it. On termination the Tenant shall vacate the property and hand it back in the condition in which it was received.

### 10. Special Terms

_If **Special terms** is left empty, this article does not appear in the document._

[Special terms]

### 11. Final Provisions

This agreement has been drawn up in two counterparts, read and signed by the parties, and one counterpart has been delivered to each party. Turkish law applies to disputes arising from this agreement.

## Articles proposed for addition

### `increase`

**Proposed change**

> For renewed lease terms the rent is increased by no more than the rate of change in the consumer price index over the preceding lease year, measured on twelve-month averages. Even if the parties have agreed on a higher increase, that agreement has no effect as to the part exceeding this rate.
>
> For leases longer than five years, or renewed after five years, the rent is determined by the court if the parties cannot agree.

**Rationale** — A new article (`increase`). The increase rate is the single most disputed term in Turkish leases and the document currently says nothing about it. TBK art. 344 is mandatory, so silence does not make anything void — the cap applies anyway — but recording what the parties most often argue about is exactly what the agreement is for. The second paragraph is art. 344/3. The article belongs between `rent` and `deposit`, with the `increase` key added to `contract_types.section_keys`.

---

_This file shows the text of a draft agreement; it is not legal advice and not a guarantee of validity. Proposed changes are draft text and need confirmation by a lawyer._

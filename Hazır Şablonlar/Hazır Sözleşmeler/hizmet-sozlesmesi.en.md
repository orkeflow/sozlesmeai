# Service agreement

Covers the scope of a service, its fee, the payment schedule and each party's responsibility.

> This file is GENERATED — do not edit by hand. To refresh: `npm run export:templates`
> Source: `src/lib/contracts/templates/service.ts`
> `service` · `service` · v1 · Services

## Information to be filled in

| Field | Label | Type | Group | Required | Default |
| --- | --- | --- | --- | --- | --- |
| `providerName` | Service provider name | text | Parties | yes | — |
| `providerId` | Provider ID or tax number | text | Parties | yes | — |
| `clientName` | Client name | text | Parties | yes | — |
| `clientId` | Client ID or tax number | text | Parties | yes | — |
| `serviceScope` | Scope of services | textarea | Subject | yes | — |
| `feeAmount` | Service fee (TRY) | number | Fees and payment | yes | — |
| `paymentSchedule` | Payment schedule (options: monthly, milestone-based, on delivery) | select | Fees and payment | yes | `monthly` |
| `startDate` | Start date | date | Term and dates | yes | — |
| `endDate` | End date | date | Term and dates | no | — |

## Agreement text

### 1. Parties

Service Provider: [Service provider name]
ID / Tax No: [Provider ID or tax number]

Client: [Client name]
ID / Tax No: [Client ID or tax number]

### 2. Scope of Services

The Service Provider undertakes to provide the Client with the services described below.

[Scope of services]

Requests falling outside this scope are charged separately, subject to the written agreement of both parties.

### 3. Fees and Payment

The service fee is agreed at TRY [Service fee (TRY)]. Payment schedule: [Payment schedule].

For amounts unpaid within fifteen days of the invoice date, the Service Provider reserves the right to claim default interest and to suspend the services.

**Proposed change**

> The service fee is TRY [Service fee (TRY)], that amount being [VAT treatment]. Payment schedule: [Payment schedule].
>
> The Service Provider issues the document required by law for the fee it has earned (an invoice or a self-employment receipt) and delivers it to the Client. The Client pays the amount shown on that document, applying any deductions it is required by law to make.
>
> For amounts unpaid within fifteen days of the issue of that document, the Service Provider reserves the right to claim default interest and to suspend the services.

**Rationale** — Three gaps close. First, VAT: the current text says only "TRY {{feeAmount}}" and never states whether the amount includes or excludes VAT — the most common payment dispute in service agreements, and one field fixes it. New field: `vatIncluded` (required, select: VAT included / VAT excluded). Second, invoicing: the current article ties a deadline to "the invoice date" while nothing creates an obligation to issue an invoice — the period hangs on a document that does not exist. Third, deductions: where the provider is an individual, withholding applies, and gross/net ambiguity surfaces at the moment of payment; saying that deductions will be made prevents it. Confirmation by an accountant is recommended.

### 4. Term

This agreement begins on [Start date] and ends on [End date]. The term may be extended by written agreement of the parties.

**Proposed change**

> This agreement begins on [Start date] and is of indefinite duration; it remains in force until either party ends it under the termination provisions below. Its terms may be varied by written agreement of the parties.

**Rationale** — The current article says the agreement "begins on {{startDate}} and ends on {{endDate}}", but `endDate` is optional — left empty, the document reads "ends on —", with no warning. Making the field required is not the right fix: an open-ended service agreement is a legitimate thing, and a mandatory end date pushes users into inventing one.

The fix is to split the article. `term` above always reaches the document; where an end date is given, the `term_end` article below is added. The template format already supports this through `omitWhenEmpty` — it simply has not been used here.

### 5. Termination

Either party may terminate this agreement on thirty days' written notice. Services rendered up to the termination date are payable to the Service Provider. No notice period applies where the other party breaches its obligations and fails to remedy the breach within a reasonable period given to it.

### 6. Liability

The Service Provider shall perform the services with professional care. The Client shall provide the information, documents and access needed to perform the services in good time; the Service Provider is not responsible for delays caused by their absence.

Unless the law provides otherwise, each party's liability under this agreement is limited to the total fees paid under it.

**Proposed change**

> The Service Provider shall perform the services with professional care. The Client shall provide the information, documents and access needed to perform the services in good time; the Service Provider is not responsible for delays caused by their absence.
>
> Each party's liability under this agreement is limited to the total fees paid under it. That limitation does not apply in cases of intent or gross negligence, or to liabilities that may not be limited by law.

**Rationale** — The current article is built correctly: writing the liability cap subject to "unless the law provides otherwise" keeps it clear of TBK art. 115, which makes void any advance agreement excluding liability for intent or gross negligence. The proposal only makes that reservation visible — telling the reader what the exception is makes the article both valid and intelligible. This is a change in clarity, not in substance.

### 7. Final Provisions

This agreement has been drawn up in two counterparts, read and signed by the parties, and one counterpart has been delivered to each party. Turkish law applies to disputes arising from this agreement.

## Articles proposed for addition

### `independence`

**Proposed change**

> No employment relationship is created between the parties. The Service Provider performs the work independently, using its own organisation, tools and working arrangements; it follows the Client's instructions only as to the subject matter of the services and the conditions of delivery.
>
> The Service Provider is responsible for its own tax and social security obligations. As regards any persons the Service Provider engages to perform the work, the Service Provider is the employer.

**Rationale** — A new article (`independence`), and the template's most important gap. The name and the content pull against each other: under TBK art. 393 a "hizmet sözleşmesi" is an employment contract, whereas the relationship this template builds is an independent-contractor or agency one. A document paying a fixed monthly amount to an individual provider whose working pattern is set by the client is open to a later claim of a disguised employment relationship.

The limit of the article should be understood clearly: these sentences are not decisive on their own — a court examines the facts, and if subordination exists in practice the relationship is an employment contract whatever the agreement is called. The article does not remove the risk; it records what the parties intended. It belongs between `parties` and `scope`, with the `independence` key added to `contract_types.section_keys`.

### `term_end`

**Proposed change**

> This agreement ends automatically on [End date]. The term may be extended by written agreement of the parties.

**Rationale** — A new article (`term_end`), with `omitWhenEmpty: endDate`. It is the second half of `term`: it reaches the document when an end date is entered and disappears when it is not, leaving the agreement open-ended. The `term_end` key must be added to `contract_types.section_keys`.

### `intellectual_property`

**Proposed change**

> The economic rights of adaptation, reproduction, distribution, performance and communication to the public in works created under this agreement are transferred to the Client, without limitation in time or territory, upon payment of the service fee in full.
>
> The Service Provider's moral rights as author are reserved.
>
> Rights in the tools, libraries and methods the Service Provider owned before the services and uses in performing them remain with the Service Provider; the Client is granted the right to use them to the extent necessary to use the delivered work.

**Rationale** — A new article (`intellectual_property`), and the template's second large gap. Rights in the delivered work are not addressed at all; FSEK art. 52 requires agreements on economic rights to be in writing and each transferred right to be listed separately, so without this article the client does not acquire the economic rights in the work it paid for. The typical subjects of this template — design, software, copy — are protected works, so the gap is not theoretical.

Three points deserve attention: listing the rights individually is an express requirement of art. 52, and a blanket "all rights are transferred" is not accepted as sufficient; moral rights cannot be transferred under FSEK arts. 14–17, which is why they are reserved; and keeping the provider's pre-existing tools outside the transfer stops the provider from being unable to carry out later work. Tying the transfer to payment in full protects the provider. Confirmation by a lawyer is needed.

### `confidentiality`

**Proposed change**

> During the term and after it ends, neither party shall share with third parties the trade secrets, customer information or data concerning business processes it has learned from the other. This obligation does not apply to disclosures required by law; the party making such a disclosure informs the other as soon as reasonably possible.

**Rationale** — A new article (`confidentiality`). The AI interview path has a `confidentiality` field for the `service` type and the template has none. In a service relationship that reaches customer data and business processes this is a standard omission. The article is drafted as mutual, because information flows both ways here. The carve-out for legally required disclosure follows the same logic as the `exceptions` article of the NDA template.

---

_This file shows the text of a draft agreement; it is not legal advice and not a guarantee of validity. Proposed changes are draft text and need confirmation by a lawyer._

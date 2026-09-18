# Non-disclosure agreement — proposed revisions

This file is an INPUT, written by hand. `npm run export:templates` places these
sections under the matching article.

## confidential_information
### Proposal
Confidential information means any non-public information the Disclosing Party shares with the Receiving Party in written, oral or electronic form. The confidential information under this agreement is in particular:

[Scope of confidential information]

The absence of a confidentiality marking does not place information outside the scope of this agreement.

Where the confidential information contains personal data, each party separately performs its obligations under Law no. 6698 on the Protection of Personal Data. This agreement does not by itself constitute a legal basis for processing or transferring personal data.

### Rationale
Two changes. First, the scope field becomes required: `confidentialScope` is optional today, while the AI interview path requires the same fact as `confidential_scope`. Left empty it prints "Scope: —" into the document and leaves the most-disputed point of an NDA blank. Second, the data-protection sentence: where the confidential information is a customer list or employee data, an NDA alone is not a sufficient legal basis for processing. The sentence is a statement of limits rather than an undertaking — it says what the agreement does not do, so it creates no false comfort.

## remedies
### Proposal
In the event of a breach, the Disclosing Party may require the breach to stop and claim compensation for the loss suffered.

If the Receiving Party breaches its confidentiality obligations under this agreement, it shall pay the Disclosing Party a contractual penalty of TRY [Penalty amount (TRY)]. Payment of the penalty does not remove the Disclosing Party's right to claim any loss exceeding that amount.

This agreement does not establish any further commercial relationship between the parties and grants no licence or right of use to either of them.

### Rationale
Proving the amount of loss caused by a breach of confidence is very hard in practice, so an NDA carrying no contractual penalty is largely symbolic — this is the template's biggest practical gap. New field: `penaltyAmount` (optional, number); the second paragraph must not reach the document when it is empty, so it belongs in its own `omitWhenEmpty` article — a user who wants no penalty should not be forced into one.

One limit matters when choosing the figure: under TBK art. 182/3 a judge reduces a penalty found excessive. That reduction cannot be claimed by a merchant debtor (TTK art. 22) — so where the counterparty is not a merchant, a very high figure buys no protection and only invites reduction. Confirmation by a lawyer is needed.

## return_destruction
### Proposal
On the end of this agreement, or at the Disclosing Party's written request, the Receiving Party shall within fifteen days return or destroy the confidential information and every document, copy and record containing it, and shall confirm any destruction in writing.

Records the Receiving Party is required by law to retain fall outside this article; while retained, they remain subject to the confidentiality provisions of this agreement.

### Rationale
A new article (`return_destruction`). What happens to the documents carrying the confidential information when the relationship ends is a standard NDA term and is missing entirely: the term article keeps the obligation alive, but nothing says what becomes of the materials. The second paragraph is practically necessary — an article promising to destroy records that must be retained by law would commit a party to something it cannot perform. The article belongs between `exceptions` and `remedies`, with the `return_destruction` key added to `contract_types.section_keys`.

## term
### Proposal
This agreement takes effect on [Effective date]. The duty of confidentiality continues for [Confidentiality period (years)] years from the date the information was shared, and the end of any commercial relationship between the parties does not shorten that period.

Information qualifying as a trade secret remains protected under the applicable legislation irrespective of that period.

### Rationale
The only addition is the closing paragraph. The article is already built correctly by running the period from the date of disclosure; but stating a fixed number of years can suggest that protection ends with it for information that remains a trade secret. The added sentence says the agreement does not cut short the protection the law gives.

## mutual
### Proposal
This agreement is mutual. Each party is the Disclosing Party as regards the information it shares and the Receiving Party as regards the information it receives, and the obligations under this agreement apply equally to both.

### Rationale
A new, optional article (`mutual`). The template produces a one-way NDA only, while the AI interview path has a `mutual` field and most small-business use is mutual — both sides share information. New field: `mutual` (select: one-way / mutual); the article should reach the document only when "mutual" is chosen. This is cheaper than renaming the party roles: the role lines in `parties` and the signature block stay exactly as they are.

# AI-Powered Contract SaaS - Product Requirements Document

## 1. Product Summary

A SaaS platform where users describe their contract needs in natural language, AI creates professional drafts by asking for missing information, and makes it easy to manage documents as PDFs.

The product focuses on contract creation, editing, PDF generation, and archiving. Electronic signatures, signature tracking, and signed document archiving are out of scope and not planned: the product prepares the contract and produces the PDF, and signing it is left to the user.

**Centered Value Proposition:** “Describe your contract, AI prepares it. Send it to your client as a PDF.”

## 2. Product Goals

- To enable users to quickly access their initial contract draft.
- To reduce the experience of blank templates and complex forms through natural language flow.
- To present the AI ​​draft in a user-controlled, editable format.
- To combine PDF generation and archiving into a single workflow.
- To support a prepaid, pay-as-you-go credit model with no subscription and no monthly renewal, priced in two tiers: contracts drafted with AI and contracts built from ready templates. - To transparently display, at every step, that the charge is taken at PDF generation and what the remaining balance is.

### Definition of Success

The user registers (starting with trial credits), describes their needs, answers AI questions, reviews the draft, generates the PDF, sees the credits that this deducted, and accesses the document.

## 3. MVP Scope

- User account and workspace
- Gathering contract requirements using natural language
- At least three basic contract types
- AI drafting
- AI draft editing
- Manual editing
- Document version history
- Risk and consistency control
- PDF creation and downloading
- Personal or workspace document archive
- Basic sharing or email sending workflow
- Prepaid credits charged per contract at PDF generation, and usage tracking
- Basic admin panel

### Outside of MVP Scope

The four signature items below are not deferred work — signing was removed from the roadmap and the product will not do it. The rest are scope decisions for this release.

- Electronic signature
- Customer signing via secure connection
- Signature status tracking
- Signed document archive
- Advanced customer portal

- Guarantee of legal validity
- Guarantee of automatic compliance with specific country legislation

## 4. Target Users

### Primary

- Freelancers and consultants
- Growing teams, digital agencies and small businesses
- Multi-user operations, sales and legal teams

### Secondary

- Legal Professionals
- Independent professionals working with numerous clients
- SaaS companies wanting to add contract creation functionality to their products

### First Focus Segment

Freelancers and agencies. This segment has a recurring need for contracts and the potential for rapid product validation.

## 5. Main User Flow

1. The user logs into the dashboard.
2. Selects the “Create New Contract” option.
3. Explains their needs in natural language.
4. The AI ​​suggests a contract type.
5. The AI ​​asks for missing information sequentially.
6. The user provides answers.
7. The AI ​​creates a draft.
8. The user edits the draft manually or with natural language commands.
9. The user reviews and approves the changes.
10. The system shows what generating the PDF will cost and the remaining balance.
11. The user initiates the PDF creation process.
12. The PDF is created and the contract's credits are deducted — 10 for a contract drafted with AI, 3 for one built from a ready template (2026-09-15). Further PDFs of the same contract are not charged again.
13. The document and its version are archived.
14. The user downloads or shares the PDF.

## 6. Functional Requirements

### FR-01 - User and Workspace

- Users can register and log in.
- Users can manage their profile and see their credit balance.
- Users can create personal workspaces.
- Workspace admins can invite team members according to their roles.
- Users can only access workspace data for which they are authorized.

### FR-02 - Natural Language Needs Gathering

- Users can describe their needs in free text.
- The system interprets the description within the context of the contract.
- Identifies missing information.
- Asks short and sequential questions.
- Does not ask the same information unnecessarily.

### FR-03 - Contract Type

- The system can suggest a suitable contract type.
- The user can accept or change the suggestion.
- At least three contract types are supported in the initial release.

### FR-04 - AI Draft Generation

- The system generates an editable draft.
- The draft is divided into sections.
- Support is provided for fields such as party, date, payment, delivery, responsibility, and termination.
- Unknown information is not fabricated.
- Missing and ambiguous fields are clearly marked.

### FR-05 - AI Editing

- The user can request changes using natural language commands.
- The system attempts to modify the relevant section.
- Before/after changes are visible.
- The user can accept or undo.
- Each version is saved.

### FR-06 - Manual Editing

- The user can directly modify the text.
- Add, delete, and reorder sections.
- Unsaved changes are reported.

### FR-07 - Risk and Consistency Check

The system should flag the following:

- Inconsistencies in party names
- Date and time discrepancies
- Payment amount and schedule discrepancies
- Undefined terms
- Empty critical fields
- Conflicting clauses

This check is not a legal opinion or guarantee of validity.

### FR-08 - PDF

- Users can create PDFs from approved drafts.
- PDF documents include a title, authors, date, and content.
- File names are consistent.
- PDFs are version-dependent.
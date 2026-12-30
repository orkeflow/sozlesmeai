# AI-Powered Contract SaaS - Design System

## 1. Design Aspect

This product is a professional SaaS platform that manages contract drafting and document management. It does not sign documents; signature features are out of scope and not planned.

### Design Goals

- Reliable and professional appearance
- Seriousness appropriate for legal document products
- Modern interface that doesn't fall into AI clichés
- Using red and black as strong accent colors
- Avoiding excessive gradients, neon, glass effects, and random color usage
- Quickly guiding the user to the contract creation flow
- Presenting dense information calmly and clearly on the dashboard and admin screens

### Appearance to Avoid

- Purple-blue neon “AI” color palette
- Excessive gradients and bright light effects
- Using different colors in each section
- Overly rounded, toy-like cards
- Large robot, brain, magic wand, or abstract AI visuals
- Decorative 3D illustrations that don't support the content
- Use of red on every button or label

## 2. Brand Color Palette

The main color system consists of red, charcoal black, warm white, and neutral gray tones.

### Main Colors

| Token | Hex | Usage |
|---|---|---|
| `brand-red-600` | `#C62828` | Main CTA, active state, important actions |
| `brand-red-700` | `#A61B1B` | Hover, pressed state, dark highlight |
| `brand-red-500` | `#D83A3A` | Secondary highlight, graphic series |
| `brand-ai` | `#DC2626` | The "AI" suffix of the logo only (`BrandLockup`, `export:brand`, OG image) — never a CTA or decoration |
| `ink-950` | `#0D0D0F` | Main black, dark hero, titles |
| `ink-900` | `#151518` | Dark surfaces, admin sidebar |
| `ink-800` | `#222226` | Dark cards and borders |

### Neutral colors

| Token | Hex | Usage |
|---|---|---|
| `paper-50` | `#FAF9F7` | Main open background |
| `paper-100` | `#F3F1EE` | Section background, hover surfaces |
| `stone-200` | `#E5E1DC` | Border, divider |
| `stone-400` | `#AAA49D` | Placeholder, secondary icons |
| `stone-600` | `#6D6862` | Auxiliary text |
| `stone-800` | `#393633` | Main body text |

### Status colors

Status colors should be separated from red; use red only for errors.

| Status | Hex | Usage |
|---|---|---|
| Successful | `#287A55` | Created, completed, active |
| Information | `#35658F` | Information and system messages |
| Warning | `#B7791F` | Missing information, upcoming expiry date |
| Error | `#B42318` | Failed operation, critical alert |
| Successful open surface | `#E8F3ED` | Success badge and alert background |
| Alert open surface | `#FFF4D6` | Alert badge and alert background |
| Error open surface | `#FDEAE8` | Error badge and alert background |

## 3. Color Usage Rate

Overall rate:

- **60%:** Warm white and light neutral surfaces
- **25%:** Black and charcoal tones
- **10%:** Gray text, borders and auxiliary surfaces
- **5%:** Brand red

Red is not a decorative color, it is an indicator of action and importance. Do not confront the user with multiple red CTAs at once.

## 4. Typography

### Proposed Font Approach

- Headings: strong character, modern grotesque sans-serif
- Body text: highly readable neutral sans-serif
- Contract text: a quieter serif suitable for document reading or a highly readable sans-serif
- Numbers and case values: tabular numerals supported font

### Typographic Scale

| Usage | Size | Weight |
|---|---:|---:|
| Landing hero title | 56–72 px | 700 |
| Landing section title | 36–48 px | 700 |
| Dashboard page title | 28–32 px | 700 |
| Card title | 16–18 px | 650 |
| Body text | 15–16 px | 400 |
| Auxiliary text | 13–14 px | 400 |
| Button text | 14–15 px | 600 |
| Contract text | 15–17 px | 400 |

## 5. General UI principles

- The interface should show tangible progress instead of conveying the message "something magical is being done with AI."
- Every AI output should be editable, explainable, and subject to user approval.
- The primary action should be unique and distinct on every screen.
- Border usage should be more dominant than shadow usage.
- Cards should be used to group information; not all content should be placed inside a card.
- Border radius should generally be kept between 8–12 px.
- 16–20 px can be used in large marketing areas; more control should be maintained in the dashboard.
- Shadows should be light: `0 4px 16px rgba(13, 13, 15, 0.08)`.
- Icons should be line-based, simple, and have the same stroke weight.

## 6. Landing page design

### General visual language

The landing page should use a dark black background at the top, and warm white and light neutral sections below. Red should only be used in main actions and strategic highlights.

### Section Structure

#### 6.1 Navbar

- Background: `ink-950`
- Logo: `paper-50`
- Navigation text: `stone-400`
- Hover text: `paper-50`
- Main button: `brand-red-600`
- Main button hover: `brand-red-700`
- Simple menu structure: Product, How it works, Pricing, FAQ

#### 6.2 Hero

- Background: `ink-950`
- Main title: `paper-50`
- Description: `stone-400`
- Highlighted short phrase: `brand-red-500`
- Primary CTA: `brand-red-600` background, `paper-50` text
- Secondary CTA: transparent background, `stone-200` border, `paper-50` Text
- A contract creation panel resembling the actual product screen should be used on the right side. - Instead of an abstract AI visualization, a UI showing questions and answers, document drafts, and progress steps should be used.

#### 6.3 Problem Section

- Background: `paper-50`
- Heading: `ink-950`
- Text: `stone-600`
- Problem Icons: `ink-800`
- Critical Highlight: thin `brand-red-600` line or small label

#### 6.4 Product Flow

Four or five-step horizontal/vertical process:

1. Describe your need
2. Complete any missing information
3. Edit the draft
4. Create the PDF
5. Share with your customer

- Step number: `ink-950`
- Active step: `brand-red-600`
- Completed step: `#287A55`
- Connecting lines: `stone-200`
- Each step should include a short, concrete description.

#### 6.5 Live demo

The page describes the product everywhere and shows it nowhere: the hero panel is a static
mock and the template cards are deliberately not links. This section is where a visitor
produces a real A4 document without an account, on both paths — fill in a ready-made
template, or describe the need and answer a few questions. It sits directly after the
product flow: first the five steps are named, then they can be tried.

- Background: `paper-100`; the workbench inside it is `paper-50` with a `stone-200` border.
  The band below (§6.6) is `paper-50`, so the surfaces alternate and the two sections never
  merge into one block
- Two tabs, not two sections. The AI path is the default. From `lg` up its first screen puts
  a watermarked sample document beside the purpose question, and the sample follows the
  chosen purpose, so the section never opens half empty. The sample is fully filled in: no placeholder and
  no missing-field note. Below `lg` the sample is not rendered
- Layout mirrors the real product screen — interaction on the left (2/5 from `lg` up), the
  A4 document on the right — so the demo teaches the screen the user will actually meet
- **One red in view, and it is the "generate draft" button** inside the AI path (§3). The
  signup call below the workbench is `secondary`; a second red here would make the section
  argue with the hero and with §6.8
- The output carries a brand watermark behind the text. It marks the document as a sample
  and it is the demo's only decorative use of the logo; the paid PDF never carries it
- The section text must state that the output is representative — a written sample, not a
  live model call — and, like every other surface, must claim no legal validity (§1)
- Both lists come from the product itself: templates from the registry, interview fields
  and their order from the field registry (only the demo's question wording is written by hand). Hand-written copies of either would drift, which is the same
  reason §6.6 exists

#### 6.6 Ready templates

There are two ways into a contract, not one: fill in a ready-made template, or describe the
need in your own words. This section names the first one. It sits after the demo (§6.5),
which is where both paths are actually tried; here the full list of templates is what
matters, because this is an entry path, not a feature.

- Background: `paper-50`
- Cards: `paper-100`, card border: `stone-200`
- Icon: `ink-900`, a line icon per template category
- Card title: `ink-950`; card text: `stone-600`. No category label: it repeated the card title
- **No red inside the cards.** The cards are not links — templates live behind signup, and
  five card CTAs would be five competing actions (§3, §5). The section carries one secondary
  action instead.
- The list is rendered from the template registry, never from hand-written names: a template
  added to the product shows up here on its own.
- One plain line below the cards must say that a template is not required — the described-in-
  your-own-words path stays equally valid.

#### 6.7 Features

Features and trust messages in one section (§6.9 merged here, 2026-12-30): both listed version
history and the archive.

- Background: `paper-100`
- Two columns from `lg` up, no card grid
- Left: one `ink-950` panel for editing by request, with a small before/after example. The
  changed line uses the `draft-ai-changed` surface, as in the product
- Right: six plain rows separated by `stone-200` lines, icon `ink-900`, title `ink-950`, text
  `stone-600`: sectioned draft, consistency check, version history, PDF and archive, data
  control, user approval
- No red. No legal guarantee or "completely error-free contract" claim

#### 6.8 Price

Two ways to pay (2026-10-14, owner's brief `Txt.md`): **contract rights** bought in any
quantity, one spent at each contract's first PDF, and **Aylık Sınırsız**, a monthly
subscription. Every contract gets the same features either way; the difference is only how
it is paid for. The subscription card exists only once its price is set
(`PRICE_SUBSCRIPTION_MONTHLY_TRY`); until then the section is the rights card alone,
centred (~24rem). With both, two cards side by side (~48rem, one column below `md`).
Until then the section's description and the note below the cards do not mention the
subscription either (`*RightsOnly` keys; a product that is not sold is not advertised).

- **Rights card.** Surface `paper-50`, border `ink-950`. It shows the unit price in large
  heading type with `data-numeric`, the `/ sözleşme` unit in auxiliary text, and a one-line
  tagline. Below that sits the **quantity picker**: quick buttons 1/5/10/20 (`aria-pressed`
  toggles, ink when selected — never red), a number input (1–100) and a live total line
  ("N hak · toplam X ₺, KDV dahil"). Then the included lines.
- **The rights card's button is the section's single red CTA (§3, §5):** "N sözleşme hakkı
  al" → `/billing?qty=N`. Purchase itself, with its checkbox, happens on `/billing`.
- **Subscription card.** Border `stone-200`, not `ink-950`: it is the second option, not the
  emphasised one. It shows the monthly price, the intro line ("İlk ay X ₺, sonra her ay Y ₺")
  when there is a first-month price, the **fair-use line directly under the price** (never
  as a footnote below the list: "Sınırsız" must not stand without its qualifier — /lawyer
  hak-ve-abonelik R4), then the included lines. Its button is `secondary`.
- **No struck-through "old" price, ever, and no "En avantajlı" / "most popular" badge.** A
  comparative claim is untrue for someone who needs one contract; the card says whom it
  suits instead.
- Prices are always KDV dahil.
- Below the cards, one plain line names the payment provider and links the refund policy;
  under it, a `ghost` "start free" link — drafting stays free.

#### 6.9 Trust Section — merged into §6.7

The number stays reserved so the other §6.x citations do not shift. The FAQ, which now follows
§6.8 directly, uses `paper-100` so it does not merge with the `paper-50` price section.

#### 6.10 Final CTA

- Background: `brand-red-700` or `ink-950`

- Title: `paper-50`

- Description: `#F3D2D0`

- CTA: `paper-50` background, `ink-950` text

## 7. Dashboard design

The signed-in app has no overview screen: it opens on `/contracts/new`. This section defines
the shell every signed-in screen shares.

### 7.1 Common Dashboard Structure

- Sidebar: `paper-100`, `stone-200` border, `stone-800` text
- Sidebar Active Item: `stone-200` surface, `ink-950` text — never red
- Main Content: `paper-50`
- Card Surface: `paper-50`
- Border: `stone-200`
- Header: `ink-950`
- Body: `stone-800`
- Auxiliary Text: `stone-600`
- Primary Action: `brand-red-600`
- Success Status: `#287A55`

Common Menu:

- Create New Contract
- Contracts
- Archive
- Plans and rights
- Settings

Below the menu: the ten most recently updated contracts, one truncated line each, scrolling
with the menu while the user menu stays pinned to the bottom. The section is hidden when the
list is empty or cannot be read.

`/contracts/new` is the first screen after login: one centred question, one bordered input
(12 px radius) with a round `brand-red-600` send button — the only red on the screen —
example rows that fill the input without sending, and ready templates that open in place.

Signature features are out of scope and not planned, so they never appear in the menu. The general rule stands on its own: do not highlight a feature in the main navigation that is not active in the product.

### 7.2 Overview — removed

Removed on 2026-12-30 (owner's decision): the sidebar lists the recent contracts and
`/contracts/new` is the first screen. `/dashboard` redirects there. The number is kept because
code comments cite these sections.

### 7.3 Shared workspace additions — removed

The team and activity cards went with the overview. The records stay in the database, but no
screen shows them.

### 7.4 Reserved

Multi-workspace filters and an API/integration area were specified for a "Business" tier
that no longer exists. If they return, they return as capabilities of a shared workspace,
not of a purchased tier.

### 7.5 Lists and plans

- **Contracts and Archive** share one table (`ContractsTable`). The contract name is the row's
  only link, in `ink-950`. No red in the rows: the red button is "new contract" in the header.
  Archived contracts open from their name too.
- Below `md` the type and date columns move under the name. The table never scrolls sideways.
- **Plans and rights:** from `lg` up the purchase cards are on the left and the balance and
  purchase history on the right (~20rem). On mobile the order is balance, purchase, history.
- The pre-purchase information stays open above the consent checkbox. It is never collapsed.

## 8. Contract creation screen

This screen is the heart of the product.

### Approve is reachable from `draft`

The `draft → review` transition is performed only by the risk check. If "Approve" were
shown only in `review`, the check would become a mandatory step in front of every PDF —
an opus call the user did not ask for, and pure friction for someone who filled in a
template. So approval is available from both `draft` and `review`, and the risk check
stays optional.

The one-primary-action rule still holds, through emphasis rather than availability: in
`draft` the risk check is the red button and approval is secondary; in `review` they
swap.

(Until 2026-09-20 this section described a template-origin screen with no AI surface at
all. That variant is gone with the two-tier price — every contract now has the chat
panel, the risk check and clause suggestions.)

### Action bar

Two groups. Left, the tools, all `ghost`: edit by hand, suggest clauses and, once the draft
stage is over, the consistency check. Right, the decision, with the single red button last:
the check in `draft`, approval in `review`, PDF in `ready`. On mobile the groups stack and
wrap; no button may be cut off by the panel.

When a check, suggestion or fix finishes, the document area scrolls to its result. A check
that finds nothing says so, together with the "not a legal opinion" line, and that message
disappears as soon as the draft changes.

### Left panel: AI chat / information gathering

- Background: `ink-950`
- AI message: `ink-800` surface, `paper-50` text
- User message: `brand-red-700` surface, `paper-50` text
- Question title: `paper-50`
- Missing field warning: `#FFF4D6` surface, `#8A5A00` text

### Right panel: Draft contract

- Background: `paper-100`
- Document surface: `paper-50`
- Title: `ink-950`
- Text: `stone-800`
- Last modified lines by AI: very light red background, e.g., `#FFF1F0`
- Sections approved by the user: very light green highlight, e.g., `#E8F3ED`
- Edit button: outline `ink-800`
- Generate PDF: `brand-red-600`

AI output should never be automatically displayed as “final”. Draft, revision, and user approval statuses should be clearly separated.

## 9. Admin Panel Design

The admin panel should be more robust and operational than the end-user dashboard; however, it should maintain the brand language.

### Admin Colors

- Main background: `#ECEAE7`
- Sidebar: `ink-950`
- Sidebar active element: `brand-red-600`
- Content surface: `paper-50`
- Table header: `paper-100`
- Border: `stone-200`
- Main text: `ink-950`
- Auxiliary text: `stone-600`
- Critical action: `#B42318`
- System success: `#287A55`
- System alert: `#B7791F`

### Admin Sections

- Users
- Workspaces and Teams
- Contract Templates
- AI Usage Statistics
- Document Processing Logs
- System Notifications
- Credits and Usage Management
- Support Requests
- Security and Access Logs

### Admin Special Rules

- Deletions and irreversible actions should be shown with a red outline or a dark error color. - In the admin interface, red should be the color for critical actions, not the normal navigation color. - Tables should use borders and spacing instead of zebra rows. - Role-based authorization messages should be displayed for user data and document content, not open access messages. - Audit log screens should present time, actor, action, and source in separate columns.

## 10. Button and Status System

### Primary Button

- Background: `brand-red-600`
- Text: `paper-50`
- Hover: `brand-red-700`
- Disabled: `#D6A0A0`

### Secondary Button

- Background: transparent
- Border: `stone-400` or `ink-800`

- Text: `ink-900`

- Hover Background: `paper-100`

### Dangerous Button

- Background: `#B42318`
- Text: `paper-50`

- Approval mode required

### Status Badges

- Draft: `paper-100` background, `stone-800` text
- Under Review: `#FFF4D6` background, `#8A5A00` text
- Ready: `#E8F3ED` background, `#21623F` text
- Shared: `#E8EEF5` background, `#2D5478` text
- Error: `#FDEAE8` background, `#9B2118` text

## 11. Responsive Design

### Mobile

- The sidebar becomes a left drawer with the same light surface, menu and recent contracts. - Contract creation screen should switch to a single-column flow. - Draft and AI chat should be separated by a tabbed view. - The price card should stretch to full width. - Admin tables should be converted to card view.

### Tablet

- Dashboard can maintain a two-column structure. - AI panel in contract editor should be collapsible.

### Desktop

- Maximum content width: 1280–1440 px
- AI panel and document panel side-by-side on the contract screen
- Spacious, breathable layout for the landing hero

## 12. Design Quality Checklist

- [ ] Is red only used as an indicator of action and importance?
- [ ] Are purple-blue neon or general AI colors not used?
- [ ] Is there a single main CTA on each screen?
- [ ] Are AI draft and user approval visually separated?
- [ ] Is the contract text easy to read?
- [ ] Is it unmistakable that the charge happens at PDF generation, and only once per contract?
- [ ] Are critical actions securely separated on the admin screen?
- [ ] Do empty states redirect the user to the next step? - [ ] Is the contract creation flow usable on mobile?

## 13. Brief Design Summary

**Color Character:** Charcoal black, warm white, controlled red.

**Visual Character:** Professional, calm, document-focused, trustworthy.

**Purpose of Red:** CTA, active status, critical emphasis.

**Approach to Avoid:** Purple-blue AI gradients, neon glows, AI clichés, and unnecessary decoration.

**Main Product Feel:** The user is not left with a blank page; the system guides them step-by-step to a usable agreement.
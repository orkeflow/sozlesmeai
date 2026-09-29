# Creem — checkout flow, and how the live test was run

The rules live in `CLAUDE.md` → "Payments — Creem, merchant of record". This file holds
the mechanism behind the payment flow and the record of the one live run.

**Since 2026-09-26 payment starts from the contract screen, not from `/settings`**: the
packs are gone, the one product is a contract's PDF, and `PdfCheckoutDialog`
(`src/components/billing/pdf-checkout-dialog.tsx`) opens when `POST /api/contracts/[id]/pdf`
answers 402. `POST /api/credits/checkout` takes `{ contractId, locale }`, gates on admin/editor
of that contract's workspace (the PDF route's own gate) and answers 409 `already_paid` when the
balance or an earlier `pdf:<contract_id>` charge already covers it.

## The shipped path: redirect (since 2026-09-29)

The dialog's `confirm` phase shows the price and `checkout.withdrawalNotice`, and its one
button is a plain same-tab link to Creem's hosted checkout. `createPdfCheckout` sends
`success_url = <getBaseUrl()>/<locale>/contracts/<id>` — the body shape the 2026-09-23 live
run proved. Creem appends `checkout_id` (and `order_id`, `signature`, …) on return; the page
reads it from `searchParams` and passes `returnedFromCheckout`, which starts the dialog in
`confirming` and runs the same PDF poll described below; the query string is then stripped
with `history.replaceState` so a reload does not restart the poll. **`checkout_id` proves
nothing** (the return signature is not verified — see "The webhook is the only thing that moves a balance" below) and
grants nothing: it only means "wait"; the webhook still writes the credit and the PDF route
still decides 402/200.

Switched from the embedded frame on 2026-09-29 because the site had to deploy for Creem's
account review while the exit condition below was still unmet. `@creem_io/react` stays in
`package.json`, unused, so the embedded version (git `5a7cc75`) can return without a
dependency change.

## The embedded version (not shipped) — why no `success_url` was sent there

Omitting it is what makes the modal possible, not an oversight. `@creem_io/embed`'s
`subscribe()` reads `redirectUrl` off the completion message and does
`window.location.href = url` **3 seconds later** — supply a return address and the SDK
navigates the top window out from under the modal and the balance poll. With no address
the timer is never armed.

The old `/settings?checkout_id=…` branch and its `topUp.returned` message key were deleted
with it: nothing can reach them any more. `POST /api/credits/checkout` also stopped reading
`locale`, because its only consumer was that return URL; the frame's language now comes
from `useLocale()` client-side.

## Raw card fields are not on the table and never were

Creem is merchant of record and exposes no card-element API (`POST /v1/checkouts` takes
`product_id`/`customer`/`custom_fields`/`metadata`, no PAN), so the embed is Creem's own
origin in an iframe. `currency.note` and the dialog description (card details never reach this application)
matters *more* now that the form looks like ours, not less.

## `onComplete` grants nothing

Creem's own docs call it UX-only. It sets the phase to `confirming`;
`contract-workspace.tsx` then re-requests the PDF every 2s, eight times — a 402 means "the
webhook has not landed yet", anything else ends the loop, and a 200 downloads the file. If
the window runs out the screen says the payment has not reached us yet, never "credited".
The balance-polling server action the `/settings` version used was deleted with it.

**`CreemCheckoutInline`'s effect deps are `[checkoutUrl, theme, locale]` and `onComplete`
is not among them**, so the mounted frame keeps the first closure it was given — the
handler must stay free of state it reads.

## Withdrawal consent is Creem's

"No refund once the PDF is delivered" (`legal.terms.articles.refunds.p2`) is only sound if the
consumer was told before paying and expressly consented to immediate delivery. **There is no
consent checkbox and no consent table here, on purpose:** Creem is the seller, and its Buyer Terms
(https://www.creem.io/buyer-terms) take the consumer's prior express consent to delivery of digital
content before the 14-day period ends and the acknowledgement that the right of withdrawal is lost;
completing the purchase accepts them, and Creem holds that record. What this codebase adds is the
*prior information* half: `checkout.withdrawalNotice`, one helper-line sentence in the `confirm`
phase of `PdfCheckoutDialog`, linking Creem's Buyer Terms and `/terms#refunds`. It sits **above**
the "continue to payment" button, the last screen before the redirect. (In the embedded version
it must sit above the frame: below it, it hides behind a tall card form and is not read before
paying.) Proof of consent is Creem's record; this app keeps no record of which notice text was
shown.

## CSP

**There is no CSP in this repo today** (`next.config.ts` defines no `headers()`), which is
the only reason the frame loads at all. Adding one means `frame-src https://*.creem.io`;
forgetting it produces a blank modal with no console error the user can act on.

The SDK mounts the frame with `allow="payment *; publickey-credentials-get *"`, which is
what lets wallets, passkeys and 3-D Secure run — a hand-written `<iframe>` replacing the
package cannot drop that attribute.

## Two geometry traps, both found by measuring

1. **One scroll context.** `max-h-[90vh] overflow-y-auto` on `DialogContent` *plus* a fixed
   frame height produced **two nested scrollbars** the moment the viewport fell below
   ~955px. The container is now `overflow-hidden` and the only scrollable thing is the
   iframe's own page.
2. **`max-h` alone starves the frame.** With only a maximum, the container's height is
   content-driven — and an iframe is a replaced element whose cross-origin content height
   is unknowable, so it falls back to its **default 150px** while `flex-1` has no leftover
   space to distribute. Measured: a 150px payment form, i.e. *worse* than the fixed height
   it replaced.

So the dialog takes a **definite** `h-[min(860px,90dvh)]` **in the `paying` phase only**
(860 is `@creem_io/embed`'s own `min(860px,100%)`), the frame wrapper is `min-h-0 flex-1`,
and `height: "100%"` on the SDK div is safe because the package appends the iframe straight
into it with `height:100%` (`embed/dist/index.js`). The other phases deliberately get no
fixed height, or a two-line confirmation would sit in an 860px empty box. Two smaller
notes: `dvh` not `vh` (mobile browser chrome), and `w-[calc(100vw-2rem)] sm:w-full`,
because the primitive's `w-full` on a `fixed` element is 100vw and glued the box to both
edges of a phone.

## Exit condition before this ships

The **`success_url`-free request body has never gone out to Creem**, and 3-D Secure inside
an iframe is unproven here; measuring the geometry (Puppeteer, five viewports) proves
nothing about either. Before deploying:

1. one live test-mode purchase **through this modal, with a 3-D Secure test card**,
2. the webhook forwarded locally (recipe below),
3. a `grant / purchase / ord_…` row in `credit_ledger`.

If 3-D Secure will not render in the frame, the redirect flow is the fallback.

## The live run, 2026-09-23 (test mode)

A `$4.99` test-card purchase ran the whole chain: `POST /v1/checkouts` accepted the body
`createCreditCheckout` builds (200, `checkout_url`, `metadata` echoed intact, and a plain
`http://localhost` `success_url` was *not* rejected); Creem delivered `checkout.completed`
with a `creem-signature` that `verifyWebhookSignature` accepted on the first try; and
`grant_purchased_credits` wrote `grant / 5 / purchase / idempotency_key = ord_…` with a
null actor. Redelivering the same order id returned 200 and left the ledger at one row.

Two things only that run could settle:

- **Where the product id actually sits.** `object.product` is an **object** carrying `id`
  and `object.order.product` is the **same id as a bare string** — both slots populated,
  exactly the union `productRefSchema` was written for, and `productIdOf` resolves it from
  the first.
- **`order.amount` came back `499 USD`**, i.e. the money collected equals the `$4.99`
  label — the one thing the two hand-synced price copies could never prove to each other.

⚠️ **That request body has since changed** (`success_url` is no longer sent), so this run
does not vouch for the current one.

**Still unproven:** `live` mode and real money; the VAT/tax label on Creem's hosted page
(not observed); and `/api/credits/checkout` itself — its session and workspace-admin gates
were never run with a logged-in session, only the provider call underneath, through a probe
sending the identical body.

**One log wart, found and left:** on a duplicate delivery the route still prints
`[credits/webhook] kredi yazıldı`, because `grant_purchased_credits` returns the balance
whether it inserted or short-circuited — an operator counting that line counts purchases
that did not happen.

## The local webhook recipe

```bash
npx @creem_io/cli listen --forward-to http://localhost:3000/api/credits/webhook --events checkout.completed
```

It registers a temporary CLI-mode endpoint, forwards with the real signature header, and
deletes the endpoint on exit — no tunnel. It **prints its own signing secret at startup**,
which is *not* the dashboard's: that value has to replace `CREEM_WEBHOOK_SECRET` in `.env`
for the session (and `next dev` restarted, since Next reads `.env` at boot), then be put
back.

`/v1/products` is **not** a list endpoint — without `product_id` it 400s — so there is no
cheap "is this key valid" call; an invalid key surfaces as 401/403 on the first product
read.


---

_The sections below were moved verbatim from `CLAUDE.md` on 2026-09-29._

## Payments — Creem, merchant of record

**The provider is the seller.** Creem collects the money, issues the payment document and carries the sales-tax/VAT obligation, which is why this integration adds no orders table and no invoice handling — the only question this codebase answers is *"how many credits went into which workspace"*, and `credit_ledger` already answers it.

- **One product: a contract's PDF, $6.49, one-time** (`PDF_PRODUCT` in `src/lib/payments/creem/config.ts`, env `CREEM_PRODUCT_ID_CREDITS_5` — the name survives from the pack era). The 5/15/50/150 packs and the `/settings` top-up were removed on 2026-09-26; payment happens only from the contract screen's PDF button. The product writes 5 credits, which must equal `operation_costs.pdf_generate`, or a payment leaves a balance that cannot buy the PDF. The **price lives in the Creem product, never in the code**. Credits survive as the internal accounting unit — `pdf:<contract_id>` idempotency, refunds, the audit trail. The cost of dropping packs is the fixed fee: $0.40 is ~6% of every sale now (see "Why $6.49").
- **How many credits to write is resolved from Creem's `product_id`, not from our own `metadata`.** Both travel in the signed event, but `metadata` is *our claim*, written when we created the checkout, while `product_id` is the fact of which SKU the money was taken for. `metadata.credits` is sent and used **only as a cross-check** — if the two disagree the **smaller** is written and the discrepancy logged, so a price/id edit in the Creem dashboard cannot pass silently. `units` and any `amount` field are never read.
- **An unmapped product returns 500, not 400.** The money was taken and no credit was written; 400 stops Creem's retries and leaves the customer paying for nothing, while 500 keeps the 5-attempt window open — long enough to add a missing env and redeploy, after which the payment completes itself.
- **The webhook is the only thing that moves a balance.** `POST /api/credits/webhook` verifies `creem-signature` (HMAC-SHA256 hex of the **raw body**, `timingSafeEqual`), parses `checkout.completed` with zod, and calls `grant_purchased_credits`. `POST /api/credits/checkout` only mints a checkout URL and writes nothing. A return-URL signature verifier was written and deleted rather than shipped unused: Creem's scheme depends on the *arrival order* of the query parameters, which cannot be reproduced from Next's `searchParams`, and no page makes a claim that would need protecting.
- **Checkout is Creem's hosted page, reached by redirect (2026-09-29).** `pdf-checkout-dialog.tsx` no longer embeds card fields: it shows the price and the pre-payment withdrawal notice and links to the checkout URL in the same tab; `success_url` is `/<locale>/contracts/<id>`, and the `checkout_id` Creem appends only starts the PDF poll. The embedded iframe version (git `5a7cc75`) is not deployable until the exit condition in `docs/payments-creem.md` is met — read it before bringing that version back.
- **`grant_purchased_credits` is granted to `service_role` and to nothing else.** `admin_add_credits` can afford to be open to `authenticated` because it checks `private.is_platform_admin()` inside; the webhook has **no session at all**, so the grant list is the entire security boundary. This is the second justified `@/lib/supabase/admin` call site, and the `no-restricted-imports` disable in the route carries that reasoning.
- **Idempotency is the Creem order id**, not a fresh UUID — Creem retries a failed delivery 5 times (30s, 5m, 30m, 6h) and every retry carries the same order, so the RPC short-circuits on the duplicate key and returns the balance unchanged. Same discipline as `pdf:<contract_id>`.
- **Response codes are chosen for the retry machine**: 400 on a bad signature or unparseable body (nothing written, no point retrying), 200 on an event type we ignore (a 4xx would make Creem retry five times for nothing), 500 when our own side failed (we *want* the retry — the money was taken and the credit is missing).
- **`CREEM_MODE` defaults to test**; `live` is selected only when written exactly, so a misconfigured environment charges nobody rather than silently charging real cards.
- Ledger `reason` is `purchase`, `entry_type` the existing `grant`, `actor_id` **null** — a system write. Nothing is written to `workspace_activity`: `activity_kind.credits_granted`'s message takes a `{name}`, so an actorless row would render as "— granted credits".
- Legal text moved with the code, as it must: Creem is named as a sub-processor in the Privacy document (`legal.privacy.articles.processors.r5*`) and the Terms fee article gained `plans.p6` (merchant of record, invoicing, refunds through Creem), both locales.
- **Verified live on 2026-09-23, in test mode**: checkout → signed `checkout.completed` → `grant / 5 / purchase / ord_…`, with a redelivery leaving the ledger at one row, and `order.amount` coming back **`499 USD`** — the money collected equals the `$4.99` label, the one thing the two hand-synced price copies could never prove to each other. **Still unproven:** `live` mode and real money, the VAT label on Creem's hosted page, and `/api/credits/checkout`'s own session and workspace-admin gates. That run's full record, the product-id resolution it settled, one log wart it exposed, and the local `@creem_io/cli listen` recipe are in `docs/payments-creem.md`.

# Creem — embedded checkout, and how the live test was run

The rules live in `CLAUDE.md` → "Payments — Creem, merchant of record". This file holds
the mechanism behind the embedded payment form and the record of the one live run.

**Since 2026-09-26 the form opens from the contract screen, not from `/settings`**: the
packs are gone, the one product is a contract's PDF, and `PdfCheckoutDialog`
(`src/components/billing/pdf-checkout-dialog.tsx`) opens when `POST /api/contracts/[id]/pdf`
answers 402. `POST /api/credits/checkout` takes `{ contractId }`, gates on admin/editor of
that contract's workspace (the PDF route's own gate) and answers 409 `already_paid` when the
balance or an earlier `pdf:<contract_id>` charge already covers it.

⚠️ **The embedded form is NOT deployed and must not be.** The exit condition below is the
gate; until it is met, the shipped path is Creem's own redirect flow, one `git revert`
away.

## Why no `success_url` is sent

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

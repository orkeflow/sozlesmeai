# Aylık Sınırsız on the Landing Pricing Section — Launch Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show the "Aylık Sınırsız" subscription as the second card in the landing `#pricing` section, and have it actually be for sale on sozlesmeai.com (owner's choice 2026-10-17: "full launch", not a display-only card).

**Architecture:** The card already exists (`src/components/landing/pricing-section.tsx:63-107`) and is drawn when `subscriptionPriced()` is true. That function is gated by a single code flag, `SUBSCRIPTION_LAUNCH_READY` in `src/lib/billing/price.ts:50`. Flipping it also switches FAQ, About, `/llms.txt`, JSON-LD and the PDF confirm copy from their `*RightsOnly` variants. So this plan is a launch sequence: (1) a build-time guard so the flag can never ship without the env that makes the card's CTA work; (2) seller address and phone, which the subscription contract legally needs; (3) the flag flip and its E2E proof on a branch; (4) the test-mode payment run; (5) live env on Production, deploy, verify, docs.

**Tech Stack:** Next.js 16.3.4, next-intl, Playwright (`tests/e2e/`), `node --test` (Node 25 runs `.ts` imports natively, as `scripts/check-payments.test.mjs` already does), Lemon Squeezy, Vercel CLI (manual deploy).

**Spec:** No separate spec. The binding sources are the owner's request (2026-10-17), `CLAUDE.md` "Billing model" and "Payments — Lemon Squeezy", `docs/billing.md` (go-live checklist), and `docs/open-items.md` item 2 ("Subscription launch readiness").

## Global Constraints

- Prices come only from `src/lib/billing/price.ts` (`PRICE_SUBSCRIPTION_MONTHLY_TRY = 999`, `PRICE_SUBSCRIPTION_FIRST_MONTH_TRY = 599`). No figure in messages or legal pages.
- No struck-through "old" price, no "En avantajlı", no "kredi"/"kontör", no "indirim"/"paket"/"hediye" in the pricing section. Prices are shown KDV dahil only.
- Exactly one red action in `#pricing` (the rights card's buy link). The subscription CTA stays `variant="secondary"`.
- A copy edit to one `*RightsOnly` variant is an edit to its pair. This plan changes no copy; it only flips which variant renders.
- Never fabricate keys, IDs, an address or a phone number. Ask the owner.
- Seller identity is filled only in `legal.entity.*` (`messages/tr.json`). Legal edits go through `/lawyer`.
- `vercel` commands need the `NODE_OPTIONS` hostname shim. Read `docs/deploy-vercel.md` before running any. Env values are `sensitive`: overwrite them, never read them back.
- Every Vercel env change, deploy, panel change and payment is done only on the owner's explicit yes, step by step.
- Test-mode and live objects differ in Lemon Squeezy. Production gets live values.
- E2E stays anonymous (no logged-in spec). Dev server on **3100**.

## Review Focus

1. **Flag on, subscription env missing on Production.** The card would render (it reads only the code flag), but `/billing` would not sell it (`lemonSqueezySubscriptionConfigured()` would be false), so "Aboneliği incele" dead-ends. Expected: the build refuses. Pinned in Task 1.
2. **First-month price set, discount code missing.** The card would promise "İlk ay 599 ₺", but checkout would charge 999. Expected: the build refuses. Pinned in Task 1.
3. **A second red button appears once the card renders.** Expected: still exactly one red action. Pinned in Task 3 (the existing one-red test now runs with the card present).
4. **Subscription live while seller address and phone are empty.** The `subscription-started` email and Terms contact block would lack mandatory content (Abonelik Yön. 6/1-a). Expected: the Terms contact block shows both rows. Pinned in Task 3.
5. **Subscription mentioned in only some of the places it belongs.** Expected: once the card shows, the FAQ, `/llms.txt` and JSON-LD all mention the subscription. Pinned in Task 3.

---

## File Structure

| File | Change | Responsibility |
| --- | --- | --- |
| `src/lib/payments/lemonsqueezy/env-check.ts` | Modify | Add the launch-readiness consistency rule (pure; takes flags as an argument, no imports) |
| `next.config.ts` | Modify | Pass `subscriptionPriced()` and first-month presence into `assertLemonSqueezyEnv` |
| `scripts/env-check.test.mjs` | Create | `node --test` unit tests for the new rule |
| `messages/tr.json` | Modify | `legal.entity.address`, `legal.entity.phone` (owner's values) |
| `src/lib/billing/price.ts` | Modify | `SUBSCRIPTION_LAUNCH_READY = true` |
| `tests/e2e/pricing.spec.ts` | Modify | Assertions for the "card present" branch |
| `docs/billing.md`, `docs/open-items.md`, `CLAUDE.md`, memory | Modify | Record the launch; drop the "stays false" rule |

---

### Task 1: Build-time guard — launch flag requires the subscription env

**Files:**
- Modify: `src/lib/payments/lemonsqueezy/env-check.ts:49-86`
- Modify: `next.config.ts:3-9`
- Create: `scripts/env-check.test.mjs`

**Interfaces:**
- Consumes: `subscriptionPriced(): boolean` and `PRICE_SUBSCRIPTION_FIRST_MONTH_TRY: number | null` from `src/lib/billing/price.ts`.
- Produces:
  ```ts
  export type SubscriptionLaunch = { launchReady: boolean; firstMonthPriced: boolean };
  export function lemonSqueezyEnvProblems(
    env?: Record<string, string | undefined>,
    launch?: SubscriptionLaunch, // default { launchReady: false, firstMonthPriced: false }
  ): string[];
  export function assertLemonSqueezyEnv(env?: Record<string, string | undefined>, launch?: SubscriptionLaunch): void;
  ```

The rule: when `launchReady` is true **and the base four are set**, the subscription variant must be set, and if `firstMonthPriced` is true the discount code must be set too. When the base four are all unset (local dev without keys), nothing changes: the app runs with "payment unavailable", the same state the rights card is in today. `env-check.ts` stays import-free: `next.config.ts` passes the flags in. The error message names variables only, never values.

- [ ] **Step 1: Write the failing test**

Create `scripts/env-check.test.mjs`:

```js
import assert from "node:assert/strict";
import test from "node:test";

import { lemonSqueezyEnvProblems } from "../src/lib/payments/lemonsqueezy/env-check.ts";

const BASE = {
  LEMONSQUEEZY_API_KEY: "key",
  LEMONSQUEEZY_STORE_ID: "1",
  LEMONSQUEEZY_VARIANT_ID: "10",
  LEMONSQUEEZY_WEBHOOK_SECRET: "secret",
};
const SUB = { LEMONSQUEEZY_SUBSCRIPTION_VARIANT_ID: "20", LEMONSQUEEZY_FIRST_MONTH_DISCOUNT_CODE: "CODE" };
const READY = { launchReady: true, firstMonthPriced: true };

test("launch ready with full env is consistent", () => {
  assert.deepEqual(lemonSqueezyEnvProblems({ ...BASE, ...SUB }, READY), []);
});

test("launch ready without any payment env is allowed (dev without keys)", () => {
  assert.deepEqual(lemonSqueezyEnvProblems({}, READY), []);
});

test("launch ready with base env but no subscription variant is refused", () => {
  const problems = lemonSqueezyEnvProblems(BASE, READY);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /LEMONSQUEEZY_SUBSCRIPTION_VARIANT_ID/);
});

test("launch ready with a first-month price but no discount code is refused", () => {
  const env = { ...BASE, LEMONSQUEEZY_SUBSCRIPTION_VARIANT_ID: "20" };
  const problems = lemonSqueezyEnvProblems(env, READY);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /LEMONSQUEEZY_FIRST_MONTH_DISCOUNT_CODE/);
});

test("launch ready without a first-month price needs no discount code", () => {
  const env = { ...BASE, LEMONSQUEEZY_SUBSCRIPTION_VARIANT_ID: "20" };
  assert.deepEqual(lemonSqueezyEnvProblems(env, { launchReady: true, firstMonthPriced: false }), []);
});

test("not launch ready: rights-only env stays valid (today's state)", () => {
  assert.deepEqual(lemonSqueezyEnvProblems(BASE), []);
});

test("problems never contain a value", () => {
  const problems = lemonSqueezyEnvProblems({ ...BASE, LEMONSQUEEZY_API_KEY: "sk_do_not_print" }, READY);
  assert.ok(problems.every((p) => !p.includes("sk_do_not_print")));
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test scripts/env-check.test.mjs`
Expected: FAIL. "launch ready with base env but no subscription variant is refused" and "…no discount code is refused" fail because `problems.length` is 0. The other five pass.

- [ ] **Step 3: Implement the rule**

In `src/lib/payments/lemonsqueezy/env-check.ts`, above `lemonSqueezyEnvProblems`, add:

```ts
/**
 * Aylık Sınırsız açılış kapısı (2026-10-17). `price.ts`ten gelir; bu modül
 * import'suz kalsın diye `next.config.ts` geçirir. Bayrak açıkken temel dört
 * tanımlıysa abonelik varyantı (ve ilk ay fiyatı varsa indirim kodu) da
 * tanımlı olmalı — yoksa landing kartı görünür ama /billing satmaz.
 */
export type SubscriptionLaunch = { launchReady: boolean; firstMonthPriced: boolean };

const NOT_LAUNCHED: SubscriptionLaunch = { launchReady: false, firstMonthPriced: false };
```

Change the signature and add the rule just before the `NUMERIC_VARS` loop:

```ts
export function lemonSqueezyEnvProblems(
  env: Record<string, string | undefined> = process.env,
  launch: SubscriptionLaunch = NOT_LAUNCHED,
): string[] {
```

```ts
  if (launch.launchReady && !baseNone) {
    if (!subscriptionVariant) {
      problems.push("SUBSCRIPTION_LAUNCH_READY açık ama LEMONSQUEEZY_SUBSCRIPTION_VARIANT_ID tanımlı değil");
    } else if (launch.firstMonthPriced && !read("LEMONSQUEEZY_FIRST_MONTH_DISCOUNT_CODE")) {
      problems.push("İlk ay fiyatı var ama LEMONSQUEEZY_FIRST_MONTH_DISCOUNT_CODE tanımlı değil");
    }
  }
```

And `assertLemonSqueezyEnv`:

```ts
export function assertLemonSqueezyEnv(
  env: Record<string, string | undefined> = process.env,
  launch: SubscriptionLaunch = NOT_LAUNCHED,
): void {
  const problems = lemonSqueezyEnvProblems(env, launch);
```

In `next.config.ts`, replace lines 3 and 9:

```ts
import { PRICE_SUBSCRIPTION_FIRST_MONTH_TRY, subscriptionPriced } from "./src/lib/billing/price";
import { assertLemonSqueezyEnv } from "./src/lib/payments/lemonsqueezy/env-check";
```

```ts
assertLemonSqueezyEnv(process.env, {
  launchReady: subscriptionPriced(),
  firstMonthPriced: PRICE_SUBSCRIPTION_FIRST_MONTH_TRY !== null,
});
```

Extend the comment above the call with one line: `// Abonelik bayrağı açıkken varyant (ve ilk ay kodu) da zorunlu (2026-10-17).`

`price.ts` has no `server-only` and no imports, so it loads in config context. Confirm in Step 4 with a real build.

- [ ] **Step 4: Run tests and build**

Run: `node --test scripts/env-check.test.mjs scripts/check-payments.test.mjs`
Expected: all pass (7 + 9).

Run: `npm run build`
Expected: success (the flag is still false, so the rule is inactive).

- [ ] **Step 5: Commit**

```bash
git add src/lib/payments/lemonsqueezy/env-check.ts next.config.ts scripts/env-check.test.mjs
git commit -m "fix(payments): refuse a subscription launch build without its Lemon env"
```

---

### Task 2: Seller address and telephone

**Blocked on the owner.** `docs/open-items.md` says the owner withdrew their home address on 2026-09-29 and wants a correspondence address they are willing to publish (for example a virtual office). Do not reuse the address in git history (`63bc6b1`) and do not invent one.

**Files:**
- Modify: `messages/tr.json` (`legal.entity.address`, `legal.entity.phone`, around lines 560 and 572)

**Interfaces:**
- Produces: non-empty `legal.entity.address` and `legal.entity.phone`. Task 3's E2E reads the `Adres` / `Telefon` rows on `/tr/terms`, and the `subscription-started` email reads `SELLER_PHONE` (`src/lib/email/templates.ts:157`).

- [ ] **Step 1: Ask the owner** for the exact address and telephone to publish. Stop until both are given.

- [ ] **Step 2: Fill the two keys** in `messages/tr.json`:

```json
      "address": "<owner-supplied address, verbatim>",
```
```json
      "phone": "<owner-supplied telephone, verbatim>"
```

- [ ] **Step 3: `/lawyer` read.** Invoke the `lawyer` skill with: "legal.entity.address ve phone dolduruldu; Privacy/Terms/KVKK m.10 künyesi ve abonelik sözleşmesinin zorunlu içeriği (Abonelik Yön. 6/1-a) için yeterli mi, `legal.effectiveDate` taşınmalı mı?" Apply only what it returns as required. If it moves `legal.effectiveDate`, move it to the deploy day.

- [ ] **Step 4: Verify**

Run: `npm run check:i18n`
Expected: pass.

Run `npm run dev`, open `http://localhost:3000/tr/terms`, and check that both the opening identity block and the closing contact block show "Adres", and that the closing block also shows "Telefon".

- [ ] **Step 5: Commit**

```bash
git add messages/tr.json
git commit -m "feat(legal): publish seller address and telephone"
```

---

### Task 3: Flip the flag and prove the landing card (branch only)

Do this on a branch so a deploy of `main` for an unrelated reason cannot publish the card early. Production has no `LEMONSQUEEZY_*` values today, so Task 1's guard does not fire there: a deploy would show the card with a dead CTA.

**Files:**
- Modify: `src/lib/billing/price.ts:49-50`
- Modify: `tests/e2e/pricing.spec.ts:133-141`

**Interfaces:**
- Consumes: Task 1's guard (a build with the flag on and incomplete env fails); Task 2's filled entity keys.
- Produces: `subscriptionPriced() === true`, a branch `feat/subscription-launch` that Task 4 and Task 5 deploy.

- [ ] **Step 1: Branch**

```bash
git switch -c feat/subscription-launch
```

- [ ] **Step 2: Write the "card present" assertions**

In `tests/e2e/pricing.spec.ts`, replace the tail of the last test (from `if (PRICE_SUBSCRIPTION_MONTHLY_TRY === null)` to the end of the test) with:

```ts
    if (PRICE_SUBSCRIPTION_MONTHLY_TRY === null) throw new Error("Açık aboneliğin fiyatı eksik");
    await expect(heading).toBeVisible();
    const cardText = await heading.locator("..").innerText();
    expect(cardText).toContain(`${formatTry(PRICE_SUBSCRIPTION_MONTHLY_TRY)} ₺`);
    expect(cardText).toContain("/ ay, KDV dahil");
    // "Sınırsız" adının yanında adil kullanım satırı (/lawyer R4).
    expect(cardText).toContain("“Sınırsız”, PDF'i açılabilecek sözleşme sayısı içindir.");
    if (PRICE_SUBSCRIPTION_FIRST_MONTH_TRY !== null) {
      expect(cardText).toContain(
        `İlk ay ${formatTry(PRICE_SUBSCRIPTION_FIRST_MONTH_TRY)} ₺, sonra her ay ${formatTry(PRICE_SUBSCRIPTION_MONTHLY_TRY)} ₺ (KDV dahil).`,
      );
    }
    await expect(pricing.getByRole("link", { name: "Aboneliği incele" })).toHaveAttribute(
      "href",
      "/tr/billing#subscription",
    );

    // Kart görünüyorsa abonelik her yerde anılır: SSS, /llms.txt, JSON-LD.
    const faq = (await page.locator("#faq").textContent()) ?? "";
    expect(faq).toContain("aylık aboneliğin varsa");
    const llms = await (await page.request.get("/llms.txt")).text();
    expect(llms).toContain("adetli sözleşme hakkı ve aylık abonelik");
    const schemas = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(schemas.some((schema) => schema.includes('"category":"Subscription"'))).toBe(true);

    // Abonelik sözleşmesinin zorunlu içeriği: satıcı adresi ve telefonu (Abonelik Yön. 6/1-a).
    await page.goto("/tr/terms");
    const terms = await page.locator("main").innerText();
    expect(terms).toContain("Adres");
    expect(terms).toContain("Telefon");
```

Add `PRICE_SUBSCRIPTION_FIRST_MONTH_TRY` to the import list at the top of the file.

Before relying on the JSON-LD string, confirm the shape: `grep -n "Subscription" src/components/seo/structured-data.tsx`. If the serialized key differs from `"category":"Subscription"`, use the exact string it emits in **both** this assertion and the existing negative one.

- [ ] **Step 3: Run with the flag still off — the old branch must still pass**

Run: `npx playwright test tests/e2e/pricing.spec.ts`
Expected: 4/4 pass (the `!subscriptionPriced()` branch returns early).

- [ ] **Step 4: Flip the flag**

`src/lib/billing/price.ts`:

```ts
/** Açıldı 2026-10-17 (sahibin kararı: tam açılış); docs/billing.md "Subscription launch". */
export const SUBSCRIPTION_LAUNCH_READY: boolean = true;
```

Update the `PRICE_SUBSCRIPTION_*` doc comment's sentence "Panel kurulumu tamamlanana kadar SUBSCRIPTION_LAUNCH_READY kapalı kalır." to "SUBSCRIPTION_LAUNCH_READY 2026-10-17'de açıldı."

Also update the `pricing-section.tsx` header comment (lines 23-24 and 36-37) so it no longer reads as if the card is still waiting: "Abonelik kartı `subscriptionPriced` ile çizilir (açık: 2026-10-17)." Change comments only.

- [ ] **Step 5: Prove the guard fires on bad env, then passes on good env**

`.env.local` holds the live subscription variant and code (`docs/billing.md` 2026-10-17). Comment out `LEMONSQUEEZY_SUBSCRIPTION_VARIANT_ID` in `.env.local` and run `npm run build`.
Expected: the build fails with `SUBSCRIPTION_LAUNCH_READY açık ama LEMONSQUEEZY_SUBSCRIPTION_VARIANT_ID tanımlı değil`.

Restore the line, then run `npm run build`.
Expected: success.

- [ ] **Step 6: Run the gates**

Run: `npm run lint && npm run check:i18n && npx playwright test tests/e2e/pricing.spec.ts`
Expected: all pass. The pricing spec now runs the "card present" branch, and "yasak ifadeler yok, tek kırmızı eylem" runs with both cards on screen.

Run: `npm run test:e2e`
Expected: 70/70.

Look at `http://localhost:3100/tr#pricing` at 375 px and at desktop width. Then walk design.md §12 for the section: two equal-height cards at `md:`, stacked on mobile, one red button.

- [ ] **Step 7: Commit (branch)**

```bash
git add src/lib/billing/price.ts src/components/landing/pricing-section.tsx tests/e2e/pricing.spec.ts
git commit -m "feat(billing): open Aylık Sınırsız on the landing pricing section"
```

---

### Task 4: Lemon Squeezy test-mode run (owner-run, recorded)

**Owner update — 2026-10-18:** purchases must start on Planlar ve haklar (`/billing`), never inside the contract's PDF area. The inline form and contract checkout endpoint are removed. Test scenario 1 below follows the revised flow; previously issued checkout links and webhooks remain supported.

This is not code. It is `docs/billing.md` go-live checklist item 3 plus the open questions in `docs/open-items.md` item 3. The previous run (2026-10-10) put test-mode values on Vercel Production for the run and removed them right after. Ask the owner to confirm that method or name another before touching anything. Because the run needs the flag on, the card is publicly visible during that window.

**Files:**
- Modify: `docs/billing.md` (new subsection "Test-mode run — <date>")

**Interfaces:**
- Consumes: branch `feat/subscription-launch`; owner-supplied **test-mode** API key, store, rights variant, subscription variant, first-month code and webhook secret (separate objects from the live ones).
- Produces: a recorded pass/fail for each scenario. Task 5 starts only if every one passes.

- [ ] **Step 1: Get the owner's yes and the six test-mode values.** Set them on Production per `docs/deploy-vercel.md` (`env rm` + `env add`, with the `NODE_OPTIONS` shim). Point the test-mode webhook at `https://sozlesmeai.com/api/lemonsqueezy/webhook` with the same events as live webhook `141909`.

- [ ] **Step 2: Deploy the branch** with `vercel deploy --prod` (shim; read `docs/deploy-vercel.md` first). The build must pass Task 1's guard.

- [ ] **Step 3: Run the five scenarios** and write down order IDs and timestamps for each:
  1. Buy 5 rights from Planlar ve haklar (`/billing`); confirm all 5 are in the pool on return. Open a ready contract, request its PDF, and explicitly spend 1 right; the PDF opens and 4 rights remain.
  2. Spend one right on a second contract.
  3. Do a partial refund, then a full refund (the partial only logs; the full one revokes).
  4. Subscribe from the landing card ("Aboneliği incele" → `/billing#subscription`) with the first-month code. Checkout shows 599 ₺ KDV dahil. `subscription-started` arrives with the seller address and phone in the body. A first PDF opens with no right spent.
  5. Cancel in-app. Check `cancelled` → `expired` → 402 on a new contract, and that the contract unlocked in scenario 4 stays unlocked.

  Also record: whether `order-items.price` is the unit price or the line total at quantity > 1 (if it is the line total, open a follow-up to divide by quantity in `fetchOrderItem` before going live); the pay-button label for a Turkish buyer; where the receipt's support link goes (`/lawyer` R13-c); and the charged amount versus 299/599 (the kuruş drift).

- [ ] **Step 4: Remove the test-mode values from Production** (`vercel env rm`) and redeploy `main` so Production goes back to "payment unavailable" with no card. Verify with `npm run check:seo` and by checking `https://sozlesmeai.com/tr#pricing` shows one card.

- [ ] **Step 5: Record and commit** (on the branch):

```bash
git add docs/billing.md
git commit -m "docs(payments): record subscription test-mode run"
```

If any scenario failed, stop. Debug with superpowers:systematic-debugging and do not start Task 5.

---

### Task 5: Live switch, verification, docs

**Files:**
- Modify: `docs/billing.md`, `docs/open-items.md`, `CLAUDE.md` ("Billing model" bullet on `SUBSCRIPTION_LAUNCH_READY`; "Open items" launch blockers), memory `rights-subscription-model.md`

**Interfaces:**
- Consumes: Task 4 all-pass; owner-supplied **live** values (`.env.local` already holds live store `488234`, rights variant `2239893`, subscription variant `2256167`, code `ILKAY599`; the API key and webhook secret come from the owner or `.env.local`, never printed).

- [ ] **Step 1: Owner's yes, then set the six live values on Production** (`LEMONSQUEEZY_API_KEY`, `LEMONSQUEEZY_STORE_ID`, `LEMONSQUEEZY_VARIANT_ID`, `LEMONSQUEEZY_WEBHOOK_SECRET`, `LEMONSQUEEZY_SUBSCRIPTION_VARIANT_ID`, `LEMONSQUEEZY_FIRST_MONTH_DISCOUNT_CODE`) using `env rm` + `env add` per `docs/deploy-vercel.md`.

- [ ] **Step 2: Pre-flight against live objects**

Run: `npm run check:payments`
Expected: exit 0 (store TRY, rights variant = 299, subscription variant monthly 999 and the only published variant, `ILKAY599` `duration: once` limited to `2256167` giving 599, webhook events present).

- [ ] **Step 3: Merge and deploy**

```bash
git switch main
git merge --ff-only feat/subscription-launch
```

Then `vercel deploy --prod` (shim). Expected: the build passes the guard. If it fails with a `SUBSCRIPTION_LAUNCH_READY açık ama …` message, a Production value is missing: fix the env, do not touch the flag.

- [ ] **Step 4: Verify live**

Run: `npm run check:seo`
Expected: pass.

Run: `E2E_BASE_URL=https://sozlesmeai.com npm run test:e2e`
Expected: 70/70, with the pricing spec on its "card present" branch.

Manual, logged in on `https://sozlesmeai.com/tr/billing#subscription`: the subscription section shows 999 ₺ / ay and the first-month line. No live payment unless the owner asks for one.

- [ ] **Step 5: Update the rules and docs**
  - `CLAUDE.md` "Billing model": replace "`SUBSCRIPTION_LAUNCH_READY` stays false until panel setup, test payments and seller details are complete (`docs/open-items.md`)" with "`SUBSCRIPTION_LAUNCH_READY` opened 2026-10-17 (owner's decision); a build with it on refuses partial subscription env (`env-check.ts`)". Keep the `*RightsOnly` sentence, because the pairs still exist for a future close.
  - `CLAUDE.md` "Open items": drop "Lemon Squeezy live-mode keys/product/webhook are not on Production", and drop the address blocker if Task 2 closed it.
  - `docs/billing.md`: add "### Subscription launch — 2026-10-17" with the deployment id, check results and E2E count, and tick checklist items 3, 4 and 6.
  - `docs/open-items.md`: close items 1–4 under "Rights + Aylık Sınırsız", and the `legal.entity.address` item if it is filled.
  - Memory `rights-subscription-model.md` and `no-payment-provider.md`: payments live; subscription launched 2026-10-17.

- [ ] **Step 6: Commit**

```bash
git add CLAUDE.md docs/billing.md docs/open-items.md
git commit -m "docs(billing): record Aylık Sınırsız launch"
```

Push only on the owner's yes.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";

import { PRICE_PDF_TRY, PRICE_SUBSCRIPTION_MONTHLY_TRY, PRICE_SUBSCRIPTION_FIRST_MONTH_TRY } from "../src/lib/billing/price.ts";

const root = fileURLToPath(new URL("../", import.meta.url));

function probe(overrides = {}, env = {}) {
  const product = { type: "products", id: "2", attributes: { store_id: 1, status: "published" } };
  const subscription = {
    type: "variants", id: "20", attributes: {
      name: "Default", status: "pending", price: PRICE_SUBSCRIPTION_MONTHLY_TRY * 100,
      is_subscription: true, interval: "month", interval_count: 1, has_free_trial: false,
    },
  };
  const discount = {
    type: "discounts", id: "3", attributes: {
      name: "İlk ay fiyatı", code: "FIRSTMONTH", status: "published", duration: "once",
      amount: (PRICE_SUBSCRIPTION_MONTHLY_TRY - PRICE_SUBSCRIPTION_FIRST_MONTH_TRY) * 100,
      amount_type: "fixed", is_limited_to_products: true,
    },
  };
  const routes = {
    "/stores/1": { data: { attributes: { name: "Fixture", currency: "TRY" } } },
    "/variants/10?include=product": {
      data: { attributes: { name: "Default", price: PRICE_PDF_TRY * 100, is_subscription: false } },
      included: [{ type: "products", attributes: { name: "Rights", store_id: 1, status: "published" } }],
    },
    "/variants/20?include=product": { data: subscription, included: [product] },
    "/variants?filter[product_id]=2": { data: [subscription] },
    "/discounts?filter[store_id]=1": { data: [discount] },
    "/discounts/3?include=variants": { data: {
      ...discount, relationships: { variants: { data: [{ type: "variants", id: "20" }] } },
    } },
    "/webhooks?filter[store_id]=1": { data: [{ attributes: {
      url: "https://example.com/api/lemonsqueezy/webhook",
      events: ["order_created", "order_refunded", "subscription_created", "subscription_updated",
        "subscription_cancelled", "subscription_resumed", "subscription_expired", "subscription_paused",
        "subscription_unpaused", "subscription_payment_refunded"],
    } }] },
    ...overrides,
  };
  // No env files or network calls: an unexpected URL fails the child process.
  const preload = `
    process.loadEnvFile = () => {};
    const routes = ${JSON.stringify(routes)};
    globalThis.fetch = async (url, options) => {
      if (options.method && options.method !== 'GET') throw new Error('Only GET is allowed');
      const path = String(url).replace('https://api.lemonsqueezy.com/v1', '');
      if (!(path in routes)) throw new Error('Unexpected API request: ' + path);
      return Response.json(routes[path]);
    };
  `;
  const result = spawnSync(process.execPath, ["--import", `data:text/javascript,${encodeURIComponent(preload)}`, "scripts/check-payments.mjs"], {
    cwd: root, encoding: "utf8", env: {
      ...process.env, LEMONSQUEEZY_API_KEY: "fixture", LEMONSQUEEZY_STORE_ID: "1",
      LEMONSQUEEZY_VARIANT_ID: "10", LEMONSQUEEZY_WEBHOOK_SECRET: "fixture",
      LEMONSQUEEZY_SUBSCRIPTION_VARIANT_ID: "20", LEMONSQUEEZY_FIRST_MONTH_DISCOUNT_CODE: "FIRSTMONTH",
      ...env,
    },
  });
  if (result.error) throw result.error;
  return { status: result.status, output: result.stdout + result.stderr };
}

test("accepts a published product with its single pending default variant and correct first-month amount", () => {
  const result = probe();
  assert.equal(result.status, 0, result.output);
});

test("rejects an unpublished subscription product", () => {
  const result = probe({ "/variants/20?include=product": {
    data: { attributes: { price: PRICE_SUBSCRIPTION_MONTHLY_TRY * 100, is_subscription: true, interval: "month", interval_count: 1 } },
    included: [{ type: "products", id: "2", attributes: { store_id: 1, status: "draft" } }],
  } });
  assert.equal(result.status, 1);
  assert.match(result.output, /abonelik ürünü durumu "draft"/);
});

for (const [name, attributes, message] of [
  ["wrong first-month amount", { amount: 1, amount_type: "fixed" }, /ilk ay fiyatını .* yapmıyor/],
  ["recurring discount", { duration: "forever" }, /yalnızca ilk ödeme/],
  ["draft discount", { status: "draft" }, /indirim kodu durumu "draft"/],
  ["store-wide discount", { is_limited_to_products: false }, /indirim kodu tüm ürünlere açık/],
]) {
  test(`rejects ${name}`, () => {
    const result = probe({ "/discounts?filter[store_id]=1": { data: [{ id: "3", attributes: {
      name: "İlk ay fiyatı", code: "FIRSTMONTH", status: "published", duration: "once",
      amount: (PRICE_SUBSCRIPTION_MONTHLY_TRY - PRICE_SUBSCRIPTION_FIRST_MONTH_TRY) * 100,
      amount_type: "fixed", is_limited_to_products: true, ...attributes,
    } }] } });
    assert.equal(result.status, 1);
    assert.match(result.output, message);
  });
}

test("rejects a code attached to the rights variant", () => {
  const result = probe({ "/discounts/3?include=variants": { data: {
    relationships: { variants: { data: [{ id: "10", type: "variants" }] } },
  } } });
  assert.equal(result.status, 1);
  assert.match(result.output, /yalnızca abonelik varyantı/);
});

test("rejects a missing code when the first-month price is set", () => {
  const result = probe({}, { LEMONSQUEEZY_FIRST_MONTH_DISCOUNT_CODE: "" });
  assert.equal(result.status, 1);
  assert.match(result.output, /ilk ay fiyatı ve indirim kodu birlikte/);
});

test("rejects a second purchasable subscription variant", () => {
  const result = probe({ "/variants?filter[product_id]=2": { data: [
    { id: "20", attributes: { status: "published" } },
    { id: "21", attributes: { status: "published" } },
  ] } });
  assert.equal(result.status, 1);
  assert.match(result.output, /yalnızca yapılandırılmış varyant satılabilir olmalı/);
});

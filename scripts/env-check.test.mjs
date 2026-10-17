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

test("launch ready on a Vercel production build without any payment env is refused", () => {
  const problems = lemonSqueezyEnvProblems({ VERCEL_ENV: "production" }, READY);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /LEMONSQUEEZY_SUBSCRIPTION_VARIANT_ID/);
});

test("launch ready on a Vercel preview build without payment env is allowed", () => {
  assert.deepEqual(lemonSqueezyEnvProblems({ VERCEL_ENV: "preview" }, READY), []);
});

test("not launch ready: a production build without payment env stays valid (today's state)", () => {
  assert.deepEqual(lemonSqueezyEnvProblems({ VERCEL_ENV: "production" }), []);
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

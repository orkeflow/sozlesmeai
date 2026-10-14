#!/usr/bin/env node
/**
 * npm run check:payments — Lemon Squeezy kurulum sondası.
 *
 * YALNIZCA GET. Checkout oluşturmaz, para hareketi yaratmaz; uygulamaya ve
 * veritabanına dokunmaz. Anahtar değeri basılmaz.
 *
 *   1. Dört LEMONSQUEEZY_* değişkeni tanımlı mı?
 *   2. Mağaza var mı, para birimi TRY mi?
 *   3. Varyant o mağazanın ürününe mi ait, fiyatı PRICE_PDF_TRY ile birebir
 *      aynı mı (Lemon Squeezy fiyatı en küçük birimle verir: 299 TRY = 29900)?
 *   3b. Paket varyantları (LEMONSQUEEZY_VARIANT_STARTER / _PRO) tanımlıysa
 *      her biri için aynı kontrol, fiyat `DOCUMENT_PACKS`teki priceTry ile.
 *   4. `/api/lemonsqueezy/webhook`a giden, `order_created` ve `order_refunded`
 *      olaylarını dinleyen bir webhook kayıtlı mı?
 *
 * "Vergi dahil" ayarı mağaza düzeyinde ve API'den okunamıyor — panelden bak.
 * Test modu anahtarı yalnızca test nesnelerini görür; canlı için canlı anahtar.
 */

import { readFileSync } from "node:fs";

// `.env.local` önce: loadEnvFile var olan değişkeni ezmez, yani yerel değer kazanır.
for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    // dosya yoksa geç
  }
}

const read = (name) => process.env[name]?.trim() ?? "";
const apiKey = read("LEMONSQUEEZY_API_KEY");
const storeId = read("LEMONSQUEEZY_STORE_ID");
const variantId = read("LEMONSQUEEZY_VARIANT_ID");
const webhookSecret = read("LEMONSQUEEZY_WEBHOOK_SECRET");

const priceSource = readFileSync(new URL("../src/lib/billing/price.ts", import.meta.url), "utf8");
const priceMatch = priceSource.match(/export const PRICE_PDF_TRY = (\d+);/);
if (!priceMatch) fail("src/lib/billing/price.ts içinde PRICE_PDF_TRY okunamadı.");
const expectedPrice = Number(priceMatch[1]);
// DOCUMENT_PACKS: { code: "starter", documents: 5, priceTry: 1270 } satırları.
const packPrices = Object.fromEntries(
  [...priceSource.matchAll(/code: "(starter|pro)", documents: \d+, priceTry: (\d+)/g)].map((m) => [m[1], Number(m[2])]),
);
if (!packPrices.starter || !packPrices.pro) fail("src/lib/billing/price.ts içinde DOCUMENT_PACKS okunamadı.");
const packVariants = {
  starter: read("LEMONSQUEEZY_VARIANT_STARTER"),
  pro: read("LEMONSQUEEZY_VARIANT_PRO"),
};

console.log("Lemon Squeezy kurulum sondası");
console.log(`  api key        : ${apiKey ? `(${apiKey.length} karakter)` : "(boş)"}`);
console.log(`  store id       : ${storeId || "(boş)"}`);
console.log(`  variant id     : ${variantId || "(boş)"}`);
console.log(`  webhook secret : ${webhookSecret ? "(tanımlı)" : "(boş)"}`);
console.log(`  PRICE_PDF_TRY  : ${expectedPrice}`);
console.log(`  paket starter  : ${packVariants.starter || "(boş)"} → ${packPrices.starter} TRY`);
console.log(`  paket pro      : ${packVariants.pro || "(boş)"} → ${packPrices.pro} TRY`);
console.log("");

const missing = [
  ["LEMONSQUEEZY_API_KEY", apiKey],
  ["LEMONSQUEEZY_STORE_ID", storeId],
  ["LEMONSQUEEZY_VARIANT_ID", variantId],
  ["LEMONSQUEEZY_WEBHOOK_SECRET", webhookSecret],
].filter(([, value]) => !value);
if (missing.length) fail(`tanımlı değil: ${missing.map(([name]) => name).join(", ")} (bkz. .env.example)`);

const problems = [];

const store = await get(`/stores/${storeId}`);
const storeAttrs = store.data.attributes;
console.log(`Mağaza  : ${storeAttrs.name}  para birimi=${storeAttrs.currency}`);
if (storeAttrs.currency !== "TRY") problems.push(`mağaza para birimi ${storeAttrs.currency}, TRY olmalı`);
// Ödeme sayfası bu alan adında açılır (API'nin döndüğü checkout adresleri).
console.log(`Alan adı: ${storeAttrs.url}`);

await checkVariant("tek belge", variantId, expectedPrice);
if (Boolean(packVariants.starter) !== Boolean(packVariants.pro)) {
  problems.push("paket varyantlarından yalnızca biri tanımlı (LEMONSQUEEZY_VARIANT_STARTER / _PRO ikisi ya da hiçbiri)");
}
for (const code of ["starter", "pro"]) {
  if (packVariants[code]) await checkVariant(`paket ${code}`, packVariants[code], packPrices[code]);
}
if (!packVariants.starter && !packVariants.pro) console.log("Paketler: varyant tanımlı değil — paket satın alma kapalı.");

async function checkVariant(label, id, priceTry) {
  const variant = await get(`/variants/${id}?include=product`);
  const v = variant.data.attributes;
  const product = variant.included?.find((item) => item.type === "products");
  console.log(
    `Varyant (${label}): ${v.name}  fiyat=${v.price}  durum=${v.status}  abonelik=${v.is_subscription}  test_mode=${v.test_mode}`,
  );
  if (product) console.log(`  Ürün: ${product.attributes.name}  durum=${product.attributes.status}`);
  if (product && String(product.attributes.store_id) !== storeId) {
    problems.push(`${label}: varyantın ürünü başka bir mağazada (store_id=${product.attributes.store_id})`);
  }
  if (v.price !== priceTry * 100) {
    problems.push(`${label}: varyant fiyatı ${v.price} (en küçük birim), ${priceTry * 100} olmalı (= ${priceTry} TRY)`);
  }
  if (v.is_subscription) problems.push(`${label}: varyant abonelik; tek seferlik ödeme olmalı`);
  if (product && product.attributes.status !== "published") {
    problems.push(`${label}: ürün durumu "${product.attributes.status}", published olmalı`);
  }
}

const hooks = await get(`/webhooks?filter[store_id]=${storeId}`);
console.log("");
console.log("Webhook'lar");
for (const hook of hooks.data) {
  const a = hook.attributes;
  console.log(`  ${a.url}  olaylar=${a.events.join(",")}  test_mode=${a.test_mode}`);
}
if (hooks.data.length === 0) console.log("  (yok)");
const ours = hooks.data.filter((hook) => /\/api\/lemonsqueezy\/webhook\/?$/.test(hook.attributes.url));
const complete = ours.find(
  (hook) => hook.attributes.events.includes("order_created") && hook.attributes.events.includes("order_refunded"),
);
if (!ours.length) problems.push("…/api/lemonsqueezy/webhook adresine giden webhook yok");
else if (!complete) problems.push("webhook order_created ve order_refunded olaylarının ikisini birden dinlemiyor");

console.log("");
if (problems.length) fail(`\n- ${problems.join("\n- ")}`);
console.log(`TAMAM — mağaza TRY, varyant fiyatları price.ts ile aynı, webhook kayıtlı. "Vergi dahil" ayarını panelden doğrula.`);

async function get(path) {
  const res = await fetch(`https://api.lemonsqueezy.com/v1${path}`, {
    headers: { authorization: `Bearer ${apiKey}`, accept: "application/vnd.api+json" },
  });
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  if (res.status === 401) fail(`GET ${path.split("?")[0]} 401 — API anahtarı geçersiz.`);
  if (res.status === 404) {
    fail(`GET ${path.split("?")[0]} 404 — kimlik yok ya da anahtarın modu (test/canlı) farklı.`);
  }
  if (!res.ok) fail(`GET ${path.split("?")[0]} ${res.status}: ${JSON.stringify(body?.errors ?? body).slice(0, 300)}`);
  return body;
}

function fail(message) {
  console.error(`HATA: ${message}`);
  process.exit(1);
}

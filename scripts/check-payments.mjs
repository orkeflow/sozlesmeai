#!/usr/bin/env node
/**
 * npm run check:payments — Lemon Squeezy kurulum sondası.
 *
 * YALNIZCA GET. Checkout oluşturmaz, para hareketi yaratmaz; uygulamaya ve
 * veritabanına dokunmaz. Anahtar değeri basılmaz.
 *
 *   1. Dört LEMONSQUEEZY_* değişkeni tanımlı mı?
 *   2. Mağaza var mı, para birimi TRY mi?
 *   3. Hak varyantı o mağazanın ürününe mi ait, tek seferlik mi, fiyatı
 *      PRICE_PDF_TRY ile birebir aynı mı (Lemon Squeezy fiyatı en küçük
 *      birimle verir: 299 TRY = 29900)? Adetle satılır (checkout'ta
 *      `variant_quantities`); adet ayarı API'den okunamıyor — test siparişinde bak.
 *   4. (İsteğe bağlı) Abonelik varyantı tanımlıysa: abonelik mi, aylık mı,
 *      fiyatı PRICE_SUBSCRIPTION_MONTHLY_TRY ile aynı mı, ürününde TEK
 *      yayımlanmış varyant mı (portalda plan değiştirilemesin — webhook başka
 *      varyantın abonelik olaylarını yok sayar, yerel durum donardı)?
 *      ilk ay fiyatı varsa: kod mağazada var mı, tutarı ilk ay fiyatını veriyor mu,
 *      `duration: once` mı, etkin mi,
 *      YALNIZCA abonelik varyantına sınırlı mı (yoksa hak ödeme sayfasında da
 *      girilebilir; webhook indirimli hak siparişine hak açmaz ama para alınmış
 *      olur — güvenlik incelemesi 2026-10-15)?
 *   5. `/api/lemonsqueezy/webhook`a giden webhook gereken olayların hepsini
 *      dinliyor mu (abonelik tanımlıysa `subscription_*` olayları da)?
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
const subscriptionVariantId = read("LEMONSQUEEZY_SUBSCRIPTION_VARIANT_ID");
const discountCode = read("LEMONSQUEEZY_FIRST_MONTH_DISCOUNT_CODE");

const priceSource = readFileSync(new URL("../src/lib/billing/price.ts", import.meta.url), "utf8");
const priceMatch = priceSource.match(/export const PRICE_PDF_TRY = (\d+);/);
if (!priceMatch) fail("src/lib/billing/price.ts içinde PRICE_PDF_TRY okunamadı.");
const expectedPrice = Number(priceMatch[1]);
const monthlyMatch = priceSource.match(/export const PRICE_SUBSCRIPTION_MONTHLY_TRY: number \| null = (\d+|null);/);
if (!monthlyMatch) fail("src/lib/billing/price.ts içinde PRICE_SUBSCRIPTION_MONTHLY_TRY okunamadı.");
const expectedMonthly = monthlyMatch[1] === "null" ? null : Number(monthlyMatch[1]);
const firstMonthMatch = priceSource.match(/export const PRICE_SUBSCRIPTION_FIRST_MONTH_TRY: number \| null = (\d+|null);/);
if (!firstMonthMatch) fail("src/lib/billing/price.ts içinde PRICE_SUBSCRIPTION_FIRST_MONTH_TRY okunamadı.");
const expectedFirstMonth = firstMonthMatch[1] === "null" ? null : Number(firstMonthMatch[1]);

console.log("Lemon Squeezy kurulum sondası");
console.log(`  api key        : ${apiKey ? `(${apiKey.length} karakter)` : "(boş)"}`);
console.log(`  store id       : ${storeId || "(boş)"}`);
console.log(`  variant id     : ${variantId || "(boş)"}`);
console.log(`  webhook secret : ${webhookSecret ? "(tanımlı)" : "(boş)"}`);
console.log(`  PRICE_PDF_TRY  : ${expectedPrice}`);
console.log(`  abonelik varyantı : ${subscriptionVariantId || "(boş — abonelik satılmaz)"}`);
console.log(`  ilk ay kodu       : ${discountCode ? "(tanımlı)" : "(boş)"}`);
console.log(`  PRICE_SUBSCRIPTION_MONTHLY_TRY : ${expectedMonthly ?? "null"}`);
console.log(`  PRICE_SUBSCRIPTION_FIRST_MONTH_TRY : ${expectedFirstMonth ?? "null"}`);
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

const variant = await get(`/variants/${variantId}?include=product`);
const v = variant.data.attributes;
const product = variant.included?.find((item) => item.type === "products");
console.log(
  `Varyant : ${v.name}  fiyat=${v.price}  durum=${v.status}  abonelik=${v.is_subscription}  test_mode=${v.test_mode}`,
);
if (product) console.log(`Ürün    : ${product.attributes.name}  durum=${product.attributes.status}`);
if (product && String(product.attributes.store_id) !== storeId) {
  problems.push(`varyantın ürünü başka bir mağazada (store_id=${product.attributes.store_id})`);
}
if (v.price !== expectedPrice * 100) {
  problems.push(`varyant fiyatı ${v.price} (en küçük birim), ${expectedPrice * 100} olmalı (= ${expectedPrice} TRY)`);
}
if (v.is_subscription) problems.push("hak varyantı abonelik; tek seferlik ödeme olmalı");
if (product && product.attributes.status !== "published") problems.push(`ürün durumu "${product.attributes.status}", published olmalı`);

if (subscriptionVariantId) {
  const sub = await get(`/variants/${subscriptionVariantId}?include=product`);
  const s = sub.data.attributes;
  const subProduct = sub.included?.find((item) => item.type === "products");
  console.log(
    `Abonelik: ${s.name}  fiyat=${s.price}  aralık=${s.interval_count} ${s.interval}  durum=${s.status}  test_mode=${s.test_mode}`,
  );
  if (!s.is_subscription) problems.push("abonelik varyantı tek seferlik; abonelik olmalı");
  if (s.interval !== "month" || s.interval_count !== 1) problems.push(`abonelik aralığı ${s.interval_count} ${s.interval}, aylık (1 month) olmalı`);
  if (s.has_free_trial) problems.push("abonelik varyantında ücretsiz deneme açık; ilk ay indirimi indirim koduyla yapılır");
  if (subProduct && String(subProduct.attributes.store_id) !== storeId) {
    problems.push(`abonelik varyantının ürünü başka bir mağazada (store_id=${subProduct.attributes.store_id})`);
  }
  if (subProduct) {
    if (subProduct.attributes.status !== "published") {
      problems.push(`abonelik ürünü durumu "${subProduct.attributes.status}", published olmalı`);
    }
    const siblings = await get(`/variants?filter[product_id]=${subProduct.id}`);
    // Tek varsayılan varyantın durumu "pending" olur; ürün yayımlanınca satılabilir.
    // https://docs.lemonsqueezy.com/api/variants/the-variant-object
    const available = siblings.data.filter((item) =>
      item.attributes.status === "published" || (siblings.data.length === 1 && item.attributes.status === "pending"),
    );
    if (available.length !== 1 || String(available[0]?.id) !== subscriptionVariantId) {
      problems.push(
        "abonelik ürününde yalnızca yapılandırılmış varyant satılabilir olmalı (portalda plan değişikliği yerel durumu dondurur)",
      );
    }
  }
  if (expectedMonthly === null) problems.push("abonelik varyantı tanımlı ama PRICE_SUBSCRIPTION_MONTHLY_TRY null");
  else if (s.price !== expectedMonthly * 100) {
    problems.push(`abonelik fiyatı ${s.price} (en küçük birim), ${expectedMonthly * 100} olmalı (= ${expectedMonthly} TRY)`);
  }
  if ((expectedFirstMonth === null) !== (discountCode === "")) {
    problems.push("ilk ay fiyatı ve indirim kodu birlikte tanımlı ya da ikisi de boş olmalı");
  }
  if (discountCode) {
    const discounts = await get(`/discounts?filter[store_id]=${storeId}`);
    const d = discounts.data.find((item) => item.attributes.code === discountCode);
    if (!d) problems.push("ilk ay indirim kodu mağazada yok");
    else {
      const a = d.attributes;
      console.log(`İndirim : ${a.name}  ${a.amount}${a.amount_type === "percent" ? "%" : ""}  süre=${a.duration}  durum=${a.status}`);
      if (a.duration !== "once") problems.push(`indirim kodunun süresi "${a.duration}", "once" olmalı (yalnızca ilk ödeme)`);
      if (a.status !== "published") problems.push(`indirim kodu durumu "${a.status}", published olmalı`);
      if (expectedMonthly !== null && expectedFirstMonth !== null) {
        const monthlyKurus = expectedMonthly * 100;
        const firstMonthKurus = a.amount_type === "fixed"
          ? monthlyKurus - a.amount
          : a.amount_type === "percent"
            ? monthlyKurus - Math.round(monthlyKurus * a.amount / 100)
            : NaN;
        if (firstMonthKurus !== expectedFirstMonth * 100) {
          problems.push(`indirim kodu ilk ay fiyatını ${expectedFirstMonth} TRY yapmıyor (hesaplanan kuruş: ${firstMonthKurus})`);
        }
      }
      if (a.is_limited_to_products !== true) {
        problems.push("indirim kodu tüm ürünlere açık; yalnızca abonelik varyantına sınırlanmalı (Limit to specific products)");
      } else {
        // İlişkinin ayrı uç noktası 403 dönebiliyor; belgelenmiş include aynı
        // ilişki kimliklerini /discounts/:id yanıtında verir.
        const limited = await get(`/discounts/${d.id}?include=variants`);
        const ids = limited.data.relationships?.variants?.data?.map((item) => String(item.id)) ?? [];
        if (ids.length !== 1 || ids[0] !== subscriptionVariantId) {
          problems.push(`indirim kodunun varyantları [${ids.join(", ")}], yalnızca abonelik varyantı (${subscriptionVariantId}) olmalı`);
        }
      }
    }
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
const requiredEvents = ["order_created", "order_refunded"];
if (subscriptionVariantId) {
  requiredEvents.push(
    "subscription_created",
    "subscription_updated",
    "subscription_cancelled",
    "subscription_resumed",
    "subscription_expired",
    "subscription_paused",
    "subscription_unpaused",
    "subscription_payment_refunded",
  );
}
const complete = ours.find((hook) => requiredEvents.every((event) => hook.attributes.events.includes(event)));
if (!ours.length) problems.push("…/api/lemonsqueezy/webhook adresine giden webhook yok");
else if (!complete) problems.push(`webhook şu olayların hepsini dinlemiyor: ${requiredEvents.join(", ")}`);

console.log("");
if (problems.length) fail(`\n- ${problems.join("\n- ")}`);
console.log(
  `TAMAM — mağaza TRY, hak varyantı ${expectedPrice} TRY${subscriptionVariantId ? `, abonelik ${expectedMonthly} TRY/ay` : ""}, webhook kayıtlı. "Vergi dahil" ayarını panelden doğrula.`,
);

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

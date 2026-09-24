/**
 * Creem ödeme kurulumu bu makinede/hesapta ayakta mı?
 *
 * NEDEN BU SCRIPT VAR: `check-pdf.mjs` ile birebir aynı gerekçe. Kredi satın
 * alma yolunun UYGULAMAYA ait yarısı (oturum, workspace rolü, defter, RLS) ile
 * ORTAMA/HESABA ait yarısı (anahtar geçerli mi, dört ürün Creem'de gerçekten
 * duruyor mu, fiyatları ekrandaki etiketlerle aynı mı) ayrı iki arıza sınıfı.
 * Route'un döndüğü 503 `unavailable` ikisini birbirinden ayırmıyor; bu script
 * uygulamaya, veritabanına, oturuma ve krediye hiç dokunmadan cevap veriyor.
 *
 * ÖLÇTÜĞÜ ASIL ŞEY FİYAT SENKRONU. CLAUDE.md'de yazılı olan "fiyat elle senkron
 * iki yerde yaşıyor" — Creem panelindeki ürün ve `messages/*.json` — bugüne
 * kadar hiçbir otomatik kontrolü olmayan tek yerdi. Ürünün fiyatını değiştirip
 * mesaj dosyasını unutmak, kullanıcıya bir tutar gösterip başka bir tutar
 * tahsil etmek demek; bunu söyleyen ilk şey burası.
 *
 * `src/lib/payments/creem/config.ts` İÇE AKTARILAMIYOR: TypeScript, `@/` alias'ı
 * ve `server-only` düz Node'da çözülmüyor (aynı kısıt `check-pdf.mjs` ve
 * `create-admin.mjs`te de yazılı). Bu yüzden base URL'ler ve paket tablosu
 * burada ELLE aynı tutuluyor — config.ts değişirse burası da değişmeli.
 *
 * HİÇBİR ŞEY YAZMAZ, yalnızca GET. Ürün oluşturmak ya da webhook kaydetmek
 * bilerek dışarıda: bir sonda, ölçtüğü ortamı değiştirmemeli.
 *
 * Kullanım:
 *   npm run check:creem
 */
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

try {
  process.loadEnvFile();
} catch {
  fail(".env okunamadı. Proje kökünde .env dosyası olmalı (bkz. .env.example).");
}

/** config.ts'teki iki sabitle AYNI olmak zorunda. */
const TEST_BASE_URL = "https://test-api.creem.io/v1";
const LIVE_BASE_URL = "https://api.creem.io/v1";

/** config.ts → CREDIT_PACKS ile AYNI olmak zorunda: hangi env kaç kredi yazar. */
const CREDIT_PACKS = [
  { id: "p5", credits: 5, env: "CREEM_PRODUCT_ID_CREDITS_5" },
  { id: "p15", credits: 15, env: "CREEM_PRODUCT_ID_CREDITS_15" },
  { id: "p50", credits: 50, env: "CREEM_PRODUCT_ID_CREDITS_50" },
  { id: "p150", credits: 150, env: "CREEM_PRODUCT_ID_CREDITS_150" },
];

const isLive = process.env.CREEM_MODE?.trim() === "live";
const baseUrl = isLive ? LIVE_BASE_URL : TEST_BASE_URL;
const apiKey = process.env.CREEM_API_KEY?.trim() ?? "";
const webhookSecret = process.env.CREEM_WEBHOOK_SECRET?.trim() ?? "";

console.log("Creem kurulum sondası");
console.log(
  `  mod       : ${isLive ? "LIVE — GERÇEK PARA" : "test"} (CREEM_MODE=${process.env.CREEM_MODE ?? ""})`,
);
console.log(`  base url  : ${baseUrl}`);
console.log(`  api key   : ${mask(apiKey)}`);
console.log(`  webhook   : ${mask(webhookSecret)}`);
console.log("");

if (!apiKey) fail("CREEM_API_KEY tanımlı değil. Creem panelinde Developers > API Keys.");

let problems = 0;

/* 1) Dört paket: ürün var mı, fiyatı ekrandaki etiketle aynı mı?
      AYRI BİR KİMLİK DOĞRULAMA ÇAĞRISI YOK. `/v1/products` bir liste uç noktası
      DEĞİL — `product_id` olmadan 400 veriyor ("product_id should not be empty",
      2026-09-23'te canlı gözlendi), yani "anahtar geçerli mi" sorusunu soran ucuz
      bir çağrı mevcut değil. Anahtarın reddi zaten ilk ürün okumasında 401/403
      olarak çıkıyor ve `fetchProduct` orada durduruyor. */
const labels = readPriceLabels();

console.log("Paketler");

for (const pack of CREDIT_PACKS) {
  const productId = process.env[pack.env]?.trim() ?? "";
  const label = labels[pack.id];
  const expectedCents = label === undefined ? null : centsFromLabel(label);

  if (!productId) {
    console.log(`  ${pack.id.padEnd(4)} ! ${pack.env} boş — bu paket checkout'ta 503 verir.`);
    problems += 1;
    continue;
  }

  const product = await fetchProduct(productId);
  if (product === null) {
    console.log(`  ${pack.id.padEnd(4)} ! ${productId} bu hesapta bulunamadı.`);
    problems += 1;
    continue;
  }

  const price = typeof product.price === "number" ? product.price : null;
  const currency = product.currency ?? "?";
  const shown = price === null ? "?" : `${(price / 100).toFixed(2)} ${currency}`;
  console.log(
    `  ${pack.id.padEnd(4)} ${productId}  ${shown}  ${product.billing_type ?? "?"}  ` +
      `${product.status ?? "?"}  mode=${product.mode ?? "?"}  "${product.name ?? ""}"`,
  );

  /* Fiyat karşılaştırması TAHMİN ETMEZ, yalnızca ayrışmayı söyler: kredi adedi
     koddan (config.ts), fiyat Creem'den geliyor ve ikisini birbirine bağlayan
     tek şey mesaj dosyasındaki etiket. */
  if (expectedCents === null) {
    console.log(`         ! messages/tr.json'daki etiket okunamadı (${label ?? "yok"}).`);
    problems += 1;
  } else if (price !== expectedCents) {
    console.log(
      `         ! FİYAT AYRIŞIYOR — ekranda ${label} (${expectedCents} cent), ` +
        `Creem'de ${price === null ? "?" : price} cent.`,
    );
    problems += 1;
  }
  if (currency !== "USD") {
    console.log(`         ! para birimi ${currency} — etiketler dolar yazıyor (messages/*.json).`);
    problems += 1;
  }
  if (typeof product.billing_type === "string" && product.billing_type.startsWith("recurring")) {
    console.log("         ! ürün ABONELİK — kredi akışı tek seferlik satın alma bekliyor.");
    problems += 1;
  }
  if (!isLive && product.mode === "prod") {
    console.log("         ! canlı ürün test modunda kullanılıyor.");
    problems += 1;
  }
}

/* 2) Webhook sırrı KULLANILABİLİR bir HMAC anahtarı mı?
      DİKKAT: sırrın DOĞRU olduğunu kanıtlamaz — onu yalnızca Creem'den gelen
      gerçek bir teslimat kanıtlar. Burada ölçülen tek şey, imza kodunun bu
      sırla çalıştığı ve sırrın boş olmadığı. */
console.log("");
if (!webhookSecret) {
  console.log("! CREEM_WEBHOOK_SECRET tanımlı değil — webhook 503 döner, bakiye ASLA artmaz.");
  problems += 1;
} else {
  const sample = JSON.stringify({ id: "evt_probe", eventType: "checkout.completed" });
  const signature = createHmac("sha256", webhookSecret).update(sample, "utf8").digest("hex");
  if (signature.length === 64) {
    console.log("+ imza üretimi çalışıyor (HMAC-SHA256, 64 hane hex).");
    console.log("  Sırrın DOĞRU olduğunu KANITLAMAZ; onu yalnızca gerçek bir teslimat kanıtlar.");
  } else {
    console.log("! imza üretilemedi.");
    problems += 1;
  }
}

console.log("");
if (problems > 0) {
  console.log(`SORUNLU — ${problems} bulgu. Yukarıdaki "!" satırlarına bak.`);
  process.exit(1);
}
console.log("TAMAM — anahtar, dört ürün ve fiyat senkronu yerinde.");

/* --- yardımcılar --- */

/** Ürün okuma: belge yol parametresi diyor, bazı sürümler sorgu parametresi de
 *  kabul ediyor. İkisi de denenir; ayrım burada kalsın, çağıranda değil. */
async function fetchProduct(productId) {
  const byPath = await call(`/products/${encodeURIComponent(productId)}`);
  if (byPath.res.ok && byPath.body?.id) return byPath.body;
  rejectIfUnauthorized(byPath);

  const byQuery = await call(`/products?product_id=${encodeURIComponent(productId)}`);
  rejectIfUnauthorized(byQuery);
  if (byQuery.res.ok) {
    if (byQuery.body?.id) return byQuery.body;
    const items = byQuery.body?.items ?? byQuery.body?.data;
    if (Array.isArray(items) && items.length > 0) return items[0];
  }
  return null;
}

/** Anahtarın reddi "ürün yok"tan ayrı bir arıza: hemen ve adıyla durdurulur,
 *  yoksa dört satırlık "bulunamadı" listesi yanlış yere baktırır. */
function rejectIfUnauthorized({ res, body }) {
  if (res.status !== 401 && res.status !== 403) return;
  fail(
    `Anahtar reddedildi (HTTP ${res.status}). ${describe(body)}\n` +
      "  Test anahtarı test-api.creem.io'ya, live anahtarı api.creem.io'ya gider;" +
      " CREEM_MODE ile anahtarın modu uyuşmak zorunda.",
  );
}

async function call(path) {
  const res = await fetch(`${baseUrl}${path}`, {
    headers: { "x-api-key": apiKey },
    cache: "no-store",
  });
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { res, body };
}

/** Etiketler mesaj dosyasında; fiyatın KODDA bulunmaması kasıtlı (config.ts). */
function readPriceLabels() {
  const file = join(root, "messages", "tr.json");
  let messages;
  try {
    messages = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    fail(`messages/tr.json okunamadı: ${error.message}`);
  }
  const packs = messages?.dashboard?.credits?.topUp?.packs ?? {};
  const out = {};
  for (const pack of CREDIT_PACKS) out[pack.id] = packs?.[pack.id]?.price;
  return out;
}

/** "$4.99" -> 499. Biçim tanınmazsa null döner; uydurmaz. */
function centsFromLabel(label) {
  if (typeof label !== "string") return null;
  const match = label.replace(/\s/g, "").match(/\$([\d.,]+)/);
  if (!match) return null;
  const amount = Number(match[1].replace(/,/g, ""));
  if (!Number.isFinite(amount)) return null;
  return Math.round(amount * 100);
}

function mask(value) {
  if (!value) return "(boş)";
  return `${value.slice(0, 6)}… (${value.length} karakter)`;
}

function describe(body) {
  if (!body) return "";
  return typeof body === "string" ? body.slice(0, 300) : JSON.stringify(body).slice(0, 300);
}

function fail(message) {
  console.error(`HATA: ${message}`);
  process.exit(1);
}

#!/usr/bin/env node
/**
 * npm run check:email — Resend kurulum sondası (check:creem'in kardeşi).
 *
 * YALNIZCA GET. Hiç e-posta göndermez: bir sonda, ölçtüğü şeyi değiştirmemeli.
 * Uygulamaya, veritabanına ve krediye dokunmaz.
 *
 *   1. RESEND_API_KEY ve EMAIL_FROM tanımlı mı?
 *   2. EMAIL_FROM'daki alan adı Resend hesabında var mı ve `verified` mı?
 *      (Doğrulanmamış alan adından gönderim Resend'de reddedilir.)
 *
 * Anahtar "Sending access" türündeyse `GET /domains` 401/403 döner — o durumda
 * alan adı durumu buradan okunamaz; betik bunu adıyla söyler.
 */

try {
  process.loadEnvFile();
} catch {
  fail(".env okunamadı. Proje kökünde .env dosyası olmalı (bkz. .env.example).");
}

const apiKey = process.env.RESEND_API_KEY?.trim() ?? "";
const from = process.env.EMAIL_FROM?.trim() ?? "";

console.log("Resend kurulum sondası");
console.log(`  api key : ${apiKey ? `${apiKey.slice(0, 5)}… (${apiKey.length} karakter)` : "(boş)"}`);
console.log(`  from    : ${from || "(boş)"}`);
console.log("");

if (!apiKey) fail("RESEND_API_KEY tanımlı değil. Resend → API Keys.");
if (!from) fail('EMAIL_FROM tanımlı değil. Ör: EMAIL_FROM="SözleşmeAI <bildirim@sozlesmeai.com>"');

const fromDomain = from.match(/@([^>\s]+)>?\s*$/)?.[1]?.toLowerCase();
if (!fromDomain) fail(`EMAIL_FROM'dan alan adı okunamadı: ${from}`);

const res = await fetch("https://api.resend.com/domains", {
  headers: { authorization: `Bearer ${apiKey}` },
});
let body = null;
try {
  body = await res.json();
} catch {
  body = null;
}

if (res.status === 401 || res.status === 403) {
  console.log(`! GET /domains ${res.status} — anahtar geçersiz ya da yalnızca "Sending access" yetkili.`);
  console.log("  Alan adı durumunu Resend panelinden (Domains) kontrol et; gönderim yine de çalışabilir.");
  process.exit(1);
}
if (!res.ok) fail(`GET /domains ${res.status}: ${JSON.stringify(body).slice(0, 300)}`);

const domains = Array.isArray(body?.data) ? body.data : [];
console.log("Alan adları");
for (const d of domains) console.log(`  ${d.name}  status=${d.status}  region=${d.region ?? "?"}`);
if (domains.length === 0) console.log("  (yok)");
console.log("");

const match = domains.find((d) => String(d.name).toLowerCase() === fromDomain);
if (!match) fail(`${fromDomain} Resend hesabında yok. Resend → Domains → Add domain.`);
if (match.status !== "verified") {
  fail(`${fromDomain} durumu "${match.status}" — DNS kayıtları (SPF/DKIM/MX) henüz doğrulanmadı.`);
}

console.log(`TAMAM — ${fromDomain} doğrulanmış, EMAIL_FROM o alan adında.`);

function fail(message) {
  console.error(`HATA: ${message}`);
  process.exit(1);
}

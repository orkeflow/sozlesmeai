#!/usr/bin/env node
/**
 * npm run check:email — Gmail API kurulum sondası (2026-12-11, Resend'in yerine).
 *
 * Varsayılan olarak HİÇ e-posta göndermez: bir sonda, ölçtüğü şeyi değiştirmemeli.
 * Uygulamaya, veritabanına ve ödemelere dokunmaz.
 *
 *   1. EMAIL_FROM, GOOGLE_OAUTH_CLIENT_ID / _SECRET / _REFRESH_TOKEN tanımlı mı?
 *   2. Yenileme token'ı bir `gmail.send` erişim token'ına çevrilebiliyor mu?
 *      (`invalid_grant` = izin geri alınmış ya da token düşmüş:
 *      `node scripts/google-oauth-token.mjs` ile yeniden alınır.)
 *   3. DNS: MX Google'da mı, SPF `_spf.google.com`'u kapsıyor mu, Google DKIM
 *      (`google._domainkey`) yayında mı, TEK bir `_dmarc` kaydı var mı?
 *
 *   npm run check:email -- --send-test <adres>   # YALNIZCA açıkça istenirse tek deneme postası
 *
 * Çıkış: 0 hepsi tamam, 1 eksik/hatalı.
 */
import { Resolver } from "node:dns/promises";

const TOKEN_URL = "https://oauth2.googleapis.com/token";

// Herkese açık DNS ölçülür: yerel çözümleyici (ör. 127.0.0.1) önbellekli ya da kapalı olabilir.
const resolver = new Resolver();
resolver.setServers(["8.8.8.8", "1.1.1.1"]);

try {
  process.loadEnvFile();
} catch {
  fail(".env okunamadı. Proje kökünde .env dosyası olmalı (bkz. .env.example).");
}

const from = process.env.EMAIL_FROM?.trim() ?? "";
const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID?.trim() ?? "";
const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET?.trim() ?? "";
const refreshToken = process.env.GOOGLE_OAUTH_REFRESH_TOKEN?.trim() ?? "";
const sendTestIndex = process.argv.indexOf("--send-test");
const sendTestTo = sendTestIndex > -1 ? process.argv[sendTestIndex + 1] : null;

console.log("Gmail API kurulum sondası");
console.log(`  from             : ${from || "(boş)"}`);
console.log(`  oauth istemcisi  : ${clientId ? `${clientId.slice(0, 12)}…` : "(boş)"}`);
console.log(`  istemci sırrı    : ${clientSecret ? "var" : "(boş)"}`);
console.log(`  yenileme token'ı : ${refreshToken ? "var" : "(boş)"}`);
console.log("");

if (!from) fail('EMAIL_FROM tanımlı değil. Ör: EMAIL_FROM="SözleşmeAI <destek@sozlesmeai.com>"');
if (!clientId || !clientSecret) {
  fail("GOOGLE_OAUTH_CLIENT_ID / GOOGLE_OAUTH_CLIENT_SECRET tanımlı değil (Google Cloud → Credentials).");
}
if (!refreshToken) fail("GOOGLE_OAUTH_REFRESH_TOKEN yok: node scripts/google-oauth-token.mjs ile al.");

const sender = (from.match(/<([^>]+)>\s*$/)?.[1] ?? from).trim().toLowerCase();
const domain = sender.split("@")[1];
if (!domain) fail(`EMAIL_FROM'dan adres okunamadı: ${from}`);

let problems = 0;
const ok = (line) => console.log(`  ✓ ${line}`);
const bad = (line) => {
  problems++;
  console.log(`  ✗ ${line}`);
};

/* 1) Token */
console.log("Yetki");
let token = null;
try {
  token = await accessToken();
  ok("yenileme token'ı gmail.send erişim token'ına çevrildi");
} catch (error) {
  bad(error.message);
  if (/invalid_grant/.test(error.message)) console.log("    → node scripts/google-oauth-token.mjs ile yeniden izin ver");
}

/* 2) DNS */
console.log("DNS");
const txt = async (name) => (await resolver.resolveTxt(name).catch(() => [])).map((parts) => parts.join(""));
const mx = await resolver.resolveMx(domain).catch(() => []);
if (mx.some((r) => /(^|\.)google\.com$/i.test(r.exchange))) ok(`MX Google'da (${mx.map((r) => r.exchange).join(", ")})`);
else bad(`MX Google'da değil: ${mx.map((r) => r.exchange).join(", ") || "(yok)"}`);

async function spfIncludesGoogle(name, depth = 0) {
  if (depth > 5) return false;
  const spf = (await txt(name)).find((r) => r.startsWith("v=spf1"));
  if (!spf) return false;
  if (/include:_spf\.google\.com\b/.test(spf)) return true;
  for (const [, inc] of spf.matchAll(/include:(\S+)/g)) if (await spfIncludesGoogle(inc, depth + 1)) return true;
  return false;
}
if (await spfIncludesGoogle(domain)) ok("SPF _spf.google.com'u kapsıyor");
else bad("SPF _spf.google.com'u kapsamıyor");

if ((await txt(`google._domainkey.${domain}`)).some((r) => r.startsWith("v=DKIM1"))) ok("Google DKIM (google._domainkey) yayında");
else bad("Google DKIM yok: Workspace yönetici paneli → Gmail → E-postanın kimliğini doğrula");

const dmarc = (await txt(`_dmarc.${domain}`)).filter((r) => r.startsWith("v=DMARC1"));
if (dmarc.length === 1) ok(`tek DMARC kaydı: ${dmarc[0]}`);
else bad(`DMARC kaydı sayısı ${dmarc.length} (tam 1 olmalı)`);

/* 3) İsteğe bağlı deneme postası */
if (sendTestTo) {
  console.log("Deneme postası");
  if (!token) bad("token yok, gönderilmedi");
  else {
    try {
      const id = await sendTest(sendTestTo);
      ok(`${sendTestTo} adresine gönderildi (id ${id}). Gmail'de "Orijinali göster" → SPF/DKIM/DMARC PASS olmalı.`);
    } catch (error) {
      bad(error.message);
    }
  }
}

console.log("");
if (problems) {
  console.error(`✗ ${problems} sorun var.`);
  process.exitCode = 1;
} else {
  console.log("E-posta OK.");
}

/* ── yardımcılar ─────────────────────────────────────────────────────────── */

async function accessToken() {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.access_token) {
    throw new Error(`token alınamadı: ${res.status} ${body.error ?? ""} ${body.error_description ?? ""}`.trim());
  }
  return body.access_token;
}

async function sendTest(to) {
  if (/[\r\n]/.test(to) || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) throw new Error(`geçersiz adres: ${to}`);
  const word = (v) => `=?UTF-8?B?${Buffer.from(v, "utf8").toString("base64")}?=`;
  const body = "Bu, npm run check:email -- --send-test ile gönderilen deneme postasıdır. Türkçe: ğüşıöç ĞÜŞİÖÇ";
  const raw = [
    `From: ${word("SözleşmeAI")} <${sender}>`,
    `To: ${to}`,
    `Subject: ${word("SözleşmeAI e-posta denemesi — ğüşıöç")}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    Buffer.from(body, "utf8").toString("base64"),
  ].join("\r\n");
  const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ raw: Buffer.from(raw).toString("base64url") }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`gönderilemedi: ${res.status} ${json.error?.message ?? ""}`);
  return json.id;
}

function fail(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}

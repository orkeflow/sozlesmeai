#!/usr/bin/env node
/**
 * npm run seed:email-templates — uygulama e-postalarının Resend şablonlarını
 * İLK KEZ oluşturur (docs/email-resend.md "Resend Templates").
 *
 * Kaynak panel, bu betik değil. Betik yalnızca panelde OLMAYAN alias'ları
 * oluşturup yayınlar; var olanı atlar, çünkü panelde yapılmış bir düzenlemeyi
 * ezmek bu düzenin tüm amacını bozardı. Bir şablonu koddan yeniden kurmak
 * istersen önce panelden sil, sonra betiği çalıştır.
 *
 * İçerik: `src/lib/email/layout.ts`'in `renderEmail()`i + tohum metinleri
 * (`scripts/resend-template-seed.json`, 2026-09-29'da messages/*.json'dan
 * alındı; gövde metinleri o gün JSON'dan silindi). ICU argümanları (`{sender}`)
 * Resend değişkenine (`{{{SENDER}}}`) çevrilir. Alias ve değişken listesi
 * `src/lib/email/resend-templates.ts`'ten — uygulamanın gönderdiğiyle aynı liste.
 *
 * Anahtar: RESEND_ADMIN_API_KEY (Full access). Uygulamanın RESEND_API_KEY'i
 * yalnızca gönderim yetkili ve şablon oluşturamaz; admin anahtarı yalnızca
 * .env'de durur, Vercel'e girmez.
 *
 *   npm run seed:email-templates              # eksikleri oluştur + yayınla
 *   npm run seed:email-templates -- --dry-run # yalnızca scratch/resend-templates/*.html yaz
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { renderEmail } from "../src/lib/email/layout.ts";
import { TEMPLATE_LOCALES, TEMPLATE_VARIABLES, templateAlias } from "../src/lib/email/resend-templates.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = "https://sozlesmeai.com";
const DRY_RUN = process.argv.includes("--dry-run");

const seed = JSON.parse(readFileSync(join(ROOT, "scripts/resend-template-seed.json"), "utf8"));

const v = (name) => `{{{${name}}}}`;

/** ICU argümanı → Resend değişkeni. Tanınmayan argüman sessizce kalmasın. */
function icu(text, map) {
  return text.replace(/\{(\w+)\}/g, (_, arg) => {
    if (!(arg in map)) throw new Error(`ICU argümanı eşlenmedi: {${arg}} — "${text}"`);
    return v(map[arg]);
  });
}

/** Her şablon türü için renderEmail() girdisi. Değişken adları resend-templates.ts ile aynı. */
function contentFor(kind, locale) {
  const m = seed[locale];
  const c = m.common;
  switch (kind) {
    case "pdfReady":
      return {
        preheader: m.pdfReady.preheader,
        heading: m.pdfReady.heading,
        paragraphs: [m.pdfReady.p1, m.pdfReady.p2],
        details: [{ label: m.pdfReady.contractLabel, value: v("CONTRACT_TITLE") }],
        cta: { label: m.pdfReady.cta, url: v("CTA_URL"), fallbackHint: c.fallbackHint },
        footer: [c.draftNotice, c.automated],
      };
    case "share":
    case "shareNote": {
      const s = m.share;
      const args = { sender: "SENDER", email: "SENDER_EMAIL" };
      return {
        preheader: icu(s.preheader, args),
        heading: icu(s.heading, args),
        paragraphs: [s.p1, s.p2],
        details: [{ label: s.contractLabel, value: v("CONTRACT_TITLE") }],
        quote: kind === "shareNote" ? { label: icu(s.noteLabel, args), text: v("NOTE") } : undefined,
        cta: { label: s.cta, url: v("CTA_URL"), fallbackHint: c.fallbackHint },
        footer: [icu(s.sentBy, args), c.draftNotice],
      };
    }
    case "contact": {
      const s = m.contact;
      return {
        preheader: icu(s.preheader, { name: "NAME" }),
        heading: s.heading,
        paragraphs: [s.p1],
        details: [
          { label: s.nameLabel, value: v("NAME") },
          { label: s.emailLabel, value: v("VISITOR_EMAIL") },
          { label: s.localeLabel, value: v("VISITOR_LOCALE") },
        ],
        quote: { label: s.messageLabel, text: v("MESSAGE") },
        footer: [s.footer],
      };
    }
    /* Abonelik (2026-10-14, /lawyer hak-ve-abonelik §4.8): başladı e-postası
       abonelik sözleşmesinin kalıcı kopyasıdır — koşullar gövdede yazılı. */
    case "subscriptionStarted": {
      const s = m.subscriptionStarted;
      return {
        preheader: s.preheader,
        heading: s.heading,
        paragraphs: [s.p1, s.p2, s.p3, s.p4, s.p5, s.p6, s.p7],
        details: [
          { label: s.planLabel, value: s.planValue },
          { label: s.startLabel, value: v("START_DATE") },
          { label: s.priceLabel, value: v("PRICE_LINE") },
          { label: s.renewsLabel, value: v("RENEWS_AT") },
          { label: s.sellerLabel, value: v("SELLER") },
          { label: s.addressLabel, value: v("SELLER_ADDRESS") },
          { label: s.phoneLabel, value: v("SELLER_PHONE") },
          { label: s.emailLabel, value: v("SELLER_EMAIL") },
        ],
        cta: { label: s.cta, url: v("CTA_URL"), fallbackHint: c.fallbackHint },
        footer: [icu(s.termsLine, { terms: "TERMS_URL" }), icu(s.refundsLine, { refunds: "REFUNDS_URL" }), c.automated],
      };
    }
    case "subscriptionCancelled":
    case "subscriptionEndedNow": {
      const s = m[kind];
      return {
        preheader: s.preheader,
        heading: s.heading,
        // subscriptionCancelled p3: "hemen sona ersin + kalan gün iadesi" seçeneği —
        // LS portalından yapılan iptal dönem sonunda biter (/lawyer 2026-10-15 R13-b).
        paragraphs: [s.p1, s.p2, s.p3],
        details: [{ label: s.endLabel, value: v("END_DATE") }],
        cta: { label: s.cta, url: v("CTA_URL"), fallbackHint: c.fallbackHint },
        footer: [c.automated],
      };
    }
    default:
      throw new Error(`bilinmeyen şablon türü: ${kind}`);
  }
}

function build(kind, locale) {
  const { html } = renderEmail({ locale, origin: ORIGIN, ...contentFor(kind, locale) });
  // Şablonda geçen her değişken resend-templates.ts'te olmalı ve tersi —
  // yoksa uygulama eksik değişken gönderir ve Resend e-postayı reddeder.
  const used = new Set([...html.matchAll(/\{\{\{(\w+)\}\}\}/g)].map((x) => x[1]));
  const declared = new Set(TEMPLATE_VARIABLES[kind]);
  const diff = [...used].filter((x) => !declared.has(x)).concat([...declared].filter((x) => !used.has(x)));
  if (diff.length) throw new Error(`${kind}/${locale}: değişken uyuşmazlığı: ${diff.join(", ")}`);
  return { html, variables: [...declared] };
}

const jobs = Object.entries(TEMPLATE_LOCALES).flatMap(([kind, locales]) =>
  locales.map((locale) => ({ kind, locale, alias: templateAlias(kind, locale), ...build(kind, locale) })),
);

if (DRY_RUN) {
  const dir = join(ROOT, "scratch/resend-templates");
  mkdirSync(dir, { recursive: true });
  for (const j of jobs) writeFileSync(join(dir, `${j.alias}.html`), j.html);
  console.log(`${jobs.length} şablon yazıldı → scratch/resend-templates/ (Resend'e gönderilmedi)`);
  process.exit(0);
}

try {
  process.loadEnvFile();
} catch {
  // .env yoksa aşağıdaki anahtar kontrolü söyler.
}
const key = process.env.RESEND_ADMIN_API_KEY?.trim();
if (!key) {
  console.error("RESEND_ADMIN_API_KEY tanımlı değil. Resend → API Keys → Full access anahtar oluştur, .env'ye ekle.");
  process.exit(1);
}

async function api(method, path, body) {
  const res = await fetch(`https://api.resend.com${path}`, {
    method,
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, ok: res.ok, json, text };
}

let failed = 0;
for (const j of jobs) {
  const existing = await api("GET", `/templates/${j.alias}`);
  if (existing.ok) {
    console.log(`  atlandı   ${j.alias}  (panelde var, status=${existing.json?.status ?? "?"})`);
    continue;
  }
  if (existing.status !== 404) {
    console.error(`  HATA      ${j.alias}  GET ${existing.status}: ${existing.text.slice(0, 300)}`);
    failed++;
    continue;
  }

  const created = await api("POST", "/templates", {
    name: j.alias,
    alias: j.alias,
    // Konu her gönderimde payload'dan gelir (değişken taşıyor); bu yalnızca varsayılan.
    subject: "SözleşmeAI",
    html: j.html,
    variables: j.variables.map((name) => ({ key: name, type: "string" })),
  });
  if (!created.ok) {
    console.error(`  HATA      ${j.alias}  POST ${created.status}: ${created.text.slice(0, 300)}`);
    failed++;
    continue;
  }

  const published = await api("POST", `/templates/${j.alias}/publish`);
  if (!published.ok) {
    console.error(`  HATA      ${j.alias}  oluşturuldu ama yayınlanamadı ${published.status}: ${published.text.slice(0, 300)}`);
    failed++;
    continue;
  }
  console.log(`  oluşturuldu + yayınlandı  ${j.alias}`);
}

process.exit(failed ? 1 : 0);

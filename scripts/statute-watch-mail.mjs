#!/usr/bin/env node
/**
 * npm run mail:statutes — haftalık mevzuat kontrolünü çalıştırır ve sonucu postalar.
 *
 * Railway'de her pazartesi 07:30'da (TR) çalışır: `infra/statute-watch/`.
 * Yalnızca HABER VERİR. Bulguyu değerlendirmek `/lawyer watch`, uygulamak
 * sahibin kararıdır (docs/legal/README.md "Legislation watch").
 *
 * HER HAFTA posta gider, temiz haftada da: postanın gelmemesi arıza demektir.
 * Kapsam eksikse ya da rapor okunamazsa konu satırı bunu söyler, "temiz" demez.
 *
 *   npm run mail:statutes -- --dry-run             # göndermez, postayı ekrana basar
 *   npm run mail:statutes -- --since 2026-10-14    # aralık check-statutes'a geçer
 *
 * Env: GOOGLE_OAUTH_CLIENT_ID / _CLIENT_SECRET / _REFRESH_TOKEN, EMAIL_FROM,
 *      STATUTE_WATCH_TO (yoksa EMAIL_FROM adresi). Değerleri hiçbir yere basılmaz.
 *
 * Çıkış: 0 = rapor okundu ve posta gitti; 1 = posta gitmedi ya da rapor okunamadı.
 */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { gmailAccessToken, mailAddress, sendTextMail } from "./gmail-send.mjs";

/** check-statutes `--json` çıktısı → rapor; beklenen şekilde değilse `null`. */
export function parseReport(stdout) {
  try {
    const r = JSON.parse(stdout);
    const lists = [
      r.articles?.changed, r.articles?.unchanged, r.articles?.noSnapshot, r.articles?.parseFail,
      r.articles?.unreachable, r.gazette?.hits, r.gazette?.review, r.gazette?.unreachable,
    ];
    return lists.every(Array.isArray) && [0, 1, 2].includes(r.exit) ? r : null;
  } catch {
    return null;
  }
}

/** Rapor → { subject, text }. `null` rapor arıza postası üretir. */
export function composeMail(report, errorText = "") {
  if (!report) {
    return {
      subject: "Mevzuat izleme: kontrol çalışmadı",
      text: [
        "Bu haftanın mevzuat kontrolü sonuç üretemedi. Mevzuatta değişiklik olup olmadığı bilinmiyor.",
        errorText ? `Hata: ${errorText.trim().slice(0, 1000)}` : "",
        "Elle çalıştırmak için: npm run check:statutes",
      ].filter(Boolean).join("\n\n"),
    };
  }

  const { articles: a, gazette: g, range } = report;
  const gaps = a.unreachable.length + a.parseFail.length + a.noSnapshot.length + g.unreachable.length;
  const nothingRead = a.unchanged.length + a.changed.length === 0;
  const counts = [
    a.changed.length && `${a.changed.length} madde değişti`,
    g.hits.length && `${g.hits.length} eşleşme`,
    g.review.length && `${g.review.length} okunacak karar`,
  ].filter(Boolean).join(", ");
  const incomplete = gaps > 0 || nothingRead || report.exit === 1;
  const subject = incomplete
    ? `Mevzuat izleme: eksik kontrol${counts ? ` (${counts})` : ""}`
    : `Mevzuat izleme: ${counts || "temiz"}`;

  const out = [];
  const section = (title, lines) => {
    if (lines.length) out.push("", title, ...lines);
  };
  if (range) out.push(`Resmî Gazete aralığı: ${range.since} – ${range.until} (${g.issues} sayı okundu)`);
  out.push(`Madde metinleri: ${a.unchanged.length} aynı, ${a.changed.length} değişmiş`);
  if (incomplete) out.push("KAPSAM EKSİK: bazı kaynaklar okunamadı, liste tam değil.");

  section("OKUNAMAYANLAR", [
    ...a.unreachable.map((x) => `- ${x.source}: ${x.reason}\n  ${x.url}`),
    ...a.parseFail.map((x) => `- ${x.source}${x.article ? ` ${x.article}` : ""}: ${x.reason}\n  ${x.url}`),
    ...a.noSnapshot.map((x) => `- ${x.label}: karşılaştırılacak kayıt yok`),
    ...g.unreachable.map((x) => `- Resmî Gazete ${x.date}: ${x.reason}\n  ${x.url}`),
  ]);
  section("DEĞİŞEN MADDELER", a.changed.map((x) => [
    `- ${x.label}`,
    `  Kullanıldığı yer: ${x.usedBy}`,
    `  ${x.url}`,
    ...(x.diff ?? []).slice(0, 20).map((line) => `    ${String(line).slice(0, 400)}`),
  ].join("\n")));
  section("RESMÎ GAZETE EŞLEŞMELERİ", g.hits.map((x) => `- ${x.date}  ${x.title}\n  ${x.url}`));
  section("OKUNACAK KARARLAR", g.review.map((x) => `- ${x.date}  ${x.title}\n  ${x.url}`));

  out.push(
    "",
    counts || incomplete
      ? `Sonraki adım: projede /lawyer watch${range ? ` --since ${range.since}` : ""} çalıştır. Hiçbir metin kendiliğinden değişmez.`
      : "Yapılacak bir şey yok.",
  );
  return { subject, text: out.join("\n") };
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const run = spawnSync(
    process.execPath,
    [fileURLToPath(new URL("check-statutes.mjs", import.meta.url)), "--json", ...args.filter((x) => x !== "--dry-run")],
    { encoding: "utf8", maxBuffer: 32 * 1024 * 1024, timeout: 20 * 60_000 },
  );
  const report = parseReport(run.stdout ?? "");
  const mail = composeMail(report, run.error?.message ?? run.stderr ?? "");

  if (dryRun) {
    console.log(`Konu: ${mail.subject}\n\n${mail.text}`);
  } else {
    try {
      process.loadEnvFile(new URL("../.env", import.meta.url));
    } catch {
      // Railway'de .env yok; değerler ortamdan gelir.
    }
    const need = (name) => {
      const value = process.env[name]?.trim();
      if (!value) throw new Error(`${name} tanımlı değil`);
      return value;
    };
    const from = need("EMAIL_FROM");
    const to = process.env.STATUTE_WATCH_TO?.trim() || mailAddress(from);
    const token = await gmailAccessToken({
      clientId: need("GOOGLE_OAUTH_CLIENT_ID"),
      clientSecret: need("GOOGLE_OAUTH_CLIENT_SECRET"),
      refreshToken: need("GOOGLE_OAUTH_REFRESH_TOKEN"),
    });
    const id = await sendTextMail(token, { from, to, ...mail });
    console.log(`Gönderildi (id ${id}): ${mail.subject}`);
  }
  if (!report) process.exitCode = 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    console.error(`mail:statutes: ${error.message}`);
    process.exitCode = 1;
  });
}

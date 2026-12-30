import assert from "node:assert/strict";
import test from "node:test";

import { buildTextMail, mailAddress } from "./gmail-send.mjs";
import { composeMail, parseReport } from "./statute-watch-mail.mjs";

function report(overrides = {}) {
  return {
    range: { since: "2026-12-21", until: "2026-12-28" },
    articles: { changed: [], unchanged: ["TBK 12"], noSnapshot: [], parseFail: [], unreachable: [], ...overrides.articles },
    gazette: { issues: 8, hits: [], review: [], unreachable: [], ...overrides.gazette },
    exit: overrides.exit ?? 0,
  };
}
const hit = { date: "2026-12-25", title: "6502 Sayılı Kanun Tebliği", url: "https://www.resmigazete.gov.tr/x.htm" };

test("temiz hafta", () => {
  const mail = composeMail(report());
  assert.equal(mail.subject, "Mevzuat izleme: temiz");
  assert.match(mail.text, /Yapılacak bir şey yok/);
});

test("bulgular konu satırında ve bağlantısıyla gövdede", () => {
  const changed = { label: "TBK 344", usedBy: "rental", url: "https://www.mevzuat.gov.tr/x", diff: ["- eski", "+ yeni"] };
  const mail = composeMail(report({ exit: 2, articles: { changed: [changed] }, gazette: { hits: [hit], review: [hit] } }));
  assert.equal(mail.subject, "Mevzuat izleme: 1 madde değişti, 1 eşleşme, 1 okunacak karar");
  assert.match(mail.text, /TBK 344[\s\S]*\+ yeni/);
  assert.ok(mail.text.includes(hit.url));
  assert.match(mail.text, /\/lawyer watch --since 2026-12-21/);
});

test("eksik kapsam hiçbir zaman temiz demez", () => {
  const cases = [
    { exit: 1, gazette: { unreachable: [{ date: "2026-12-22", url: "u", reason: "ENOTFOUND" }] } },
    { exit: 1, articles: { unreachable: [{ source: "tbk", url: "u", reason: "HTTP 403" }] } },
    { exit: 1, articles: { parseFail: [{ source: "tbk", article: "12", url: "u", reason: "yok" }] } },
    { exit: 1, articles: { noSnapshot: [{ label: "TBK 1" }] } },
    { exit: 0, articles: { unchanged: [] } },
  ];
  for (const c of cases) {
    const mail = composeMail(report(c));
    assert.match(mail.subject, /eksik kontrol/);
    assert.doesNotMatch(mail.subject + mail.text, /temiz|Yapılacak bir şey yok/);
  }
});

test("bozuk rapor arıza postası olur", () => {
  for (const bad of ["", "{", "{}", '{"exit":0,"articles":{},"gazette":{}}']) assert.equal(parseReport(bad), null);
  assert.ok(parseReport(JSON.stringify(report())));
  const mail = composeMail(null, "ENOENT watchlist");
  assert.match(mail.subject, /çalışmadı/);
  assert.match(mail.text, /ENOENT watchlist/);
});

test("posta başlıkları", () => {
  assert.equal(mailAddress("SözleşmeAI <destek@example.com>"), "destek@example.com");
  for (const bad of ["a@example.com\r\nBcc: b@example.com", "a@example.com, b@example.com", "yok"]) {
    assert.throws(() => mailAddress(bad));
  }
  const base = { from: "a@example.com", to: "b@example.com", text: "ğüş" };
  assert.throws(() => buildTextMail({ ...base, subject: "x\r\nBcc: c@example.com" }));
  const raw = buildTextMail({ ...base, subject: "Mevzuat izleme: 1 madde değişti, 15 eşleşme, 48 okunacak karar" });
  const words = [...raw.split("MIME-Version")[0].matchAll(/=\?UTF-8\?B\?([^?]+)\?=/g)];
  assert.ok(words.every((w) => w[0].length <= 75));
  assert.match(words.map((w) => Buffer.from(w[1], "base64").toString("utf8")).join(""), /48 okunacak karar$/);
});

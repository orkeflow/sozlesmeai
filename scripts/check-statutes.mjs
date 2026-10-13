#!/usr/bin/env node
/**
 * npm run check:statutes — sözleşmelerin dayandığı mevzuatı izler.
 *
 * NEDEN VAR: şablonlar, uyarı metinleri ve YZ kuralları belirli kanun
 * maddelerine dayanıyor (`docs/legal/statutes.md`). Bir madde değişirse
 * yanlış bir madde metni sessizce yayında kalır — CLAUDE.md "Form requirements
 * & legal layer": yanlış madde, hiç madde olmamasından kötüdür. Bu betik
 * değişikliği BULUR; metni değiştirmez. Değişikliği uygulamak `/lawyer` +
 * sahibin onayıdır (docs/legal/README.md "Legislation watch").
 *
 * İki kontrol, ikisi de YALNIZCA GET:
 *   1. Madde metni: `docs/legal/watchlist.json`'daki her maddenin
 *      mevzuat.gov.tr'deki konsolide metni, `docs/legal/statute-snapshots.json`
 *      ile karşılaştırılır. Fark varsa satır farkı basılır.
 *   2. Resmî Gazete: tarih aralığındaki her sayı (ana + mükerrer) taranır;
 *      izlenen bir kaynağın adını, numarasını ya da anahtar kelimeleri taşıyan
 *      kalemler HIT; başlığı bir şey söylemeyen torba kanun / mahkeme kararı
 *      .htm ise metni açılıp numaralar aranır, .pdf ise REVIEW olarak listelenir.
 *
 * SESSİZ "DEĞİŞİKLİK YOK" ÜRETMEZ: erişilemeyen kaynak UNREACHABLE, bulunamayan
 * madde PARSE_FAIL, anlık görüntüsü olmayan madde NO_SNAPSHOT olarak raporlanır.
 * Bu makinede ve bazı ağlarda .gov.tr DNS'i kararsız; her istek yeniden denenir.
 *
 * Çıkış kodu: 1 = UNREACHABLE / PARSE_FAIL / NO_SNAPSHOT var (kapsam eksik),
 *             2 = değişen madde, HIT ya da REVIEW var (okunmalı),
 *             0 = temiz.
 *
 * Kullanım:
 *   npm run check:statutes                          # son 8 gün + tüm maddeler
 *   npm run check:statutes -- --since 2026-03-23 --until 2026-03-25
 *   npm run check:statutes -- --only tbk,kvkk       # yalnız bu kaynaklar
 *   npm run check:statutes -- --skip-gazette        # yalnız madde metinleri
 *   npm run check:statutes -- --skip-articles       # yalnız Resmî Gazete
 *   npm run check:statutes -- --json                # makine okunur çıktı
 *   npm run check:statutes -- --update-snapshots    # YALNIZCA lawyer doğruladıktan sonra
 *   npm run check:statutes -- --snapshots <yol> --gazette-base <url>   # test için
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { argv } from "node:process";

const args = parseArgs(argv.slice(2));
const root = new URL("../", import.meta.url);
const watchlistPath = args.watchlist ?? new URL("docs/legal/watchlist.json", root);
const snapshotsPath = args.snapshots ?? new URL("docs/legal/statute-snapshots.json", root);
const MEVZUAT_BASE = args["mevzuat-base"] ?? "https://www.mevzuat.gov.tr";
const GAZETTE_BASE = args["gazette-base"] ?? "https://www.resmigazete.gov.tr";
const json = Boolean(args.json);

const watchlist = JSON.parse(readFileSync(watchlistPath, "utf8"));
const only = typeof args.only === "string" ? new Set(args.only.split(",")) : null;
const sources = watchlist.sources.filter((s) => !only || only.has(s.id));
if (only) {
  const unknown = [...only].filter((id) => !watchlist.sources.some((s) => s.id === id));
  if (unknown.length) fatal(`--only: bilinmeyen kaynak: ${unknown.join(", ")}`);
}

const until = args.until ?? todayInIstanbul();
const since = args.since ?? addDays(until, -7);
if (!/^\d{4}-\d{2}-\d{2}$/.test(since) || !/^\d{4}-\d{2}-\d{2}$/.test(until) || since > until) {
  fatal(`geçersiz tarih aralığı: ${since} → ${until} (YYYY-AA-GG)`);
}

const report = {
  checkedAt: new Date().toISOString(),
  range: args["skip-gazette"] ? null : { since, until },
  articles: { changed: [], unchanged: [], noSnapshot: [], parseFail: [], unreachable: [] },
  gazette: { issues: 0, hits: [], review: [], unreachable: [] },
};

let snapshots = { $comment: "", sources: {} };
try {
  snapshots = JSON.parse(readFileSync(snapshotsPath, "utf8"));
} catch {
  // ilk koşu: dosya yok — her madde NO_SNAPSHOT olarak raporlanır
}

/* ------------------------------------------------------------------ */
/* 1. Madde metinleri                                                  */
/* ------------------------------------------------------------------ */

const fetched = {}; // id -> { url, articles: { no: text } } (yalnızca --update-snapshots için)

if (!args["skip-articles"]) {
  for (const source of sources) {
    if (!source.mevzuat || source.articles.length === 0) continue;
    const { tur, no, tertip } = source.mevzuat;
    const url = `${MEVZUAT_BASE}/anasayfa/MevzuatFihristDetayIframe?MevzuatTur=${tur}&MevzuatNo=${no}&MevzuatTertip=${tertip}`;
    const res = await get(url);
    if (!res.ok) {
      report.articles.unreachable.push({ source: source.id, url, reason: res.reason });
      continue;
    }
    const text = htmlToText(new TextDecoder("utf-8").decode(res.body));
    const head = trUpper(text.slice(0, 3000));
    if (!head.includes(trUpper(source.expectTitle))) {
      report.articles.parseFail.push({
        source: source.id,
        url,
        reason: `başlık "${source.expectTitle}" değil (yanlış MevzuatNo/Tertip ya da sayfa yapısı değişti)`,
      });
      continue;
    }
    const articles = splitArticles(text);
    fetched[source.id] = { url, articles: {} };
    for (const no of source.articles) {
      const body = articles.get(no);
      const label = `${source.short} ${no}`;
      if (!body) {
        report.articles.parseFail.push({ source: source.id, article: no, url, reason: `${label} metinde bulunamadı` });
        continue;
      }
      fetched[source.id].articles[no] = body;
      const previous = snapshots.sources?.[source.id]?.articles?.[no];
      if (!previous) {
        report.articles.noSnapshot.push({ source: source.id, article: no, label });
      } else if (previous.sha256 !== sha256(body)) {
        report.articles.changed.push({
          source: source.id,
          article: no,
          label,
          url,
          snapshotFetchedAt: snapshots.sources[source.id].fetchedAt,
          usedBy: source.usedBy,
          diff: lineDiff(previous.text, body),
        });
      } else {
        report.articles.unchanged.push(label);
      }
    }
  }
}

/* ------------------------------------------------------------------ */
/* 2. Resmî Gazete                                                     */
/* ------------------------------------------------------------------ */

if (!args["skip-gazette"]) {
  const g = watchlist.gazette;
  const names = sources.map((s) => ({ id: s.id, needle: trLower(s.name) }));
  const numbers = sources.filter((s) => s.number).map((s) => ({ id: s.id, number: s.number }));
  const keywords = g.keywords.map((k) => ({ id: "keyword", needle: trLower(k) }));
  const ignore = g.ignore.map(trLower);
  const omnibus = g.omnibus.map(trLower);
  const omnibusIgnore = g.omnibusIgnore.map(trLower);

  for (let day = since; day <= until; day = addDays(day, 1)) {
    const [y, m, d] = day.split("-");
    const mainUrl = `${GAZETTE_BASE}/eskiler/${y}/${m}/${y}${m}${d}.htm`;
    const queue = [mainUrl];
    const seen = new Set();
    while (queue.length) {
      const issueUrl = queue.shift();
      if (seen.has(issueUrl)) continue;
      seen.add(issueUrl);
      const res = await get(issueUrl);
      if (!res.ok) {
        report.gazette.unreachable.push({ date: day, url: issueUrl, reason: res.reason });
        continue;
      }
      report.gazette.issues += 1;
      const html = new TextDecoder("windows-1254").decode(res.body);
      // Mükerrer sayılar ana fihristten bağlanır: .../YYYYMMDDM1.htm
      for (const match of html.matchAll(/href="([^"]*\d{8}M\d+\.htm)"/gi)) {
        queue.push(new URL(match[1], issueUrl).href.replace(/^http:/, "https:"));
      }
      for (const item of gazetteItems(html, issueUrl)) {
        const title = trLower(item.title);
        if (ignore.some((x) => title.includes(x))) continue;
        const matched = [
          ...names.filter((n) => title.includes(n.needle)).map((n) => n.id),
          ...numbers.filter((n) => title.includes(`${n.number} sayılı`)).map((n) => n.id),
          ...keywords.filter((k) => title.includes(k.needle)).map((k) => `"${k.needle}"`),
        ];
        const entry = { date: day, issue: issueUrl, title: item.title, url: item.url };
        if (matched.length) {
          report.gazette.hits.push({ ...entry, matched: [...new Set(matched)] });
          continue;
        }
        if (!omnibus.some((x) => title.includes(x)) || omnibusIgnore.some((x) => title.includes(x))) continue;
        if (!/\.htm$/i.test(item.url)) {
          report.gazette.review.push({ ...entry, reason: "başlık konu söylemiyor ve metin PDF; elle okunmalı" });
          continue;
        }
        const body = await get(item.url);
        if (!body.ok) {
          report.gazette.unreachable.push({ date: day, url: item.url, reason: body.reason });
          continue;
        }
        const text = htmlToText(new TextDecoder("windows-1254").decode(body.body));
        const inText = numbers.filter((n) => new RegExp(`\\b${n.number}\\s+sayılı`, "i").test(text)).map((n) => n.id);
        if (inText.length) report.gazette.hits.push({ ...entry, matched: inText, inBody: true });
      }
    }
  }
}

/* ------------------------------------------------------------------ */
/* Çıktı                                                               */
/* ------------------------------------------------------------------ */

const a = report.articles;
const gz = report.gazette;
// --update-snapshots ile anlık görüntüsüz maddeler bu koşuda yazılıyor; eksik sayılmaz.
const missingSnapshots = args["update-snapshots"] ? 0 : a.noSnapshot.length;
const incomplete = a.parseFail.length + a.unreachable.length + missingSnapshots + gz.unreachable.length;
const attention = a.changed.length + gz.hits.length + gz.review.length;
report.exit = incomplete ? 1 : attention ? 2 : 0;

if (args["update-snapshots"]) {
  const next = {
    $comment:
      "Generated by `npm run check:statutes -- --update-snapshots` after a /lawyer verification run. Normalised consolidated text from mevzuat.gov.tr per watched article; do not hand-edit.",
    sources: { ...(snapshots.sources ?? {}) },
  };
  const now = new Date().toISOString().slice(0, 10);
  for (const [id, data] of Object.entries(fetched)) {
    next.sources[id] = {
      url: data.url,
      fetchedAt: now,
      articles: Object.fromEntries(
        Object.entries(data.articles).map(([no, text]) => [no, { sha256: sha256(text), text }]),
      ),
    };
  }
  // İzleme listesinden çıkarılan kaynakları da temizle
  for (const id of Object.keys(next.sources)) {
    if (!watchlist.sources.some((s) => s.id === id)) delete next.sources[id];
  }
  writeFileSync(snapshotsPath, `${JSON.stringify(next, null, 2)}\n`);
  report.snapshotsWritten = Object.keys(fetched);
}

if (json) {
  console.log(JSON.stringify(report, null, 2));
} else {
  printHuman(report);
}
process.exitCode = report.exit;

/* ------------------------------------------------------------------ */
/* Yardımcılar                                                         */
/* ------------------------------------------------------------------ */

function printHuman(r) {
  console.log("Mevzuat izleme");
  if (r.range) console.log(`  Resmî Gazete aralığı: ${r.range.since} → ${r.range.until}`);
  console.log("");
  console.log(
    `Madde metinleri: ${r.articles.unchanged.length} aynı, ${r.articles.changed.length} değişmiş, ` +
      `${r.articles.noSnapshot.length} anlık görüntüsüz, ${r.articles.parseFail.length} ayrıştırılamadı, ` +
      `${r.articles.unreachable.length} kaynak erişilemedi`,
  );
  for (const c of r.articles.changed) {
    console.log(`\n  CHANGED  ${c.label}  (anlık görüntü ${c.snapshotFetchedAt})  ${c.url}`);
    console.log(`           kullanıldığı yer: ${c.usedBy}`);
    for (const line of c.diff) console.log(`           ${line}`);
  }
  for (const n of r.articles.noSnapshot) console.log(`  NO_SNAPSHOT  ${n.label}`);
  for (const p of r.articles.parseFail) console.log(`  PARSE_FAIL  ${p.source}${p.article ? ` ${p.article}` : ""}: ${p.reason}`);
  for (const u of r.articles.unreachable) console.log(`  UNREACHABLE  ${u.source}: ${u.reason}  ${u.url}`);

  if (r.range) {
    console.log(
      `\nResmî Gazete: ${r.gazette.issues} sayı okundu, ${r.gazette.hits.length} HIT, ` +
        `${r.gazette.review.length} REVIEW, ${r.gazette.unreachable.length} erişilemedi`,
    );
    for (const h of r.gazette.hits) {
      console.log(`  HIT     ${h.date}  [${h.matched.join(", ")}]${h.inBody ? " (metinde)" : ""}  ${h.title}`);
      console.log(`          ${h.url}`);
    }
    for (const v of r.gazette.review) {
      console.log(`  REVIEW  ${v.date}  ${v.title}`);
      console.log(`          ${v.url}`);
    }
    for (const u of r.gazette.unreachable) console.log(`  UNREACHABLE  ${u.date}: ${u.reason}  ${u.url}`);
  }

  if (r.snapshotsWritten) console.log(`\nAnlık görüntü yazıldı: ${r.snapshotsWritten.join(", ") || "(hiçbiri)"}`);
  console.log(
    `\nSonuç: ${r.exit === 0 ? "temiz" : r.exit === 2 ? "okunması gereken değişiklik var" : "KAPSAM EKSİK — bazı kaynaklar okunamadı"}`,
  );
}

/** GET, yeniden denemeli. DNS kararsızlığı (ENOTFOUND) burada sık görülür. */
async function get(url, attempts = 4) {
  let reason = "";
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, {
        headers: { "user-agent": "Mozilla/5.0 (compatible; sozlesmeai-statute-watch)" },
        signal: AbortSignal.timeout(60_000),
      });
      if (res.status === 404) return { ok: false, reason: "HTTP 404" };
      if (!res.ok) {
        reason = `HTTP ${res.status}`;
      } else {
        return { ok: true, body: new Uint8Array(await res.arrayBuffer()) };
      }
    } catch (error) {
      reason = error.cause?.code ?? error.name ?? String(error);
    }
    if (i < attempts - 1) await new Promise((resolve) => setTimeout(resolve, 2000 * 2 ** i));
  }
  return { ok: false, reason };
}

/** HTML → paragraf satırları; boşluk normalize edilir ki hash yalnızca metne bağlı olsun. */
function htmlToText(html) {
  return html
    .replace(/<(style|script|head)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/(p|div|tr|h\d|li)>|<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

/**
 * "MADDE 342-" / "Madde 20 –" / "MADDE 12/A -" sınırlarından böler; ayraç
 * tire, uzun tire ya da eksi işareti (U+2212) olabiliyor. Ek ve geçici maddeler de
 * sınırdır (gövde onlarda biter) ama anahtar olmazlar. Bir maddenin gövdesi
 * sonraki maddenin başlık satırını da içerir — bu, değişikliği kaçırmaz,
 * yalnızca komşu başlık değişirse iki maddeyi birden işaretler.
 */
function splitArticles(text) {
  const marker = /(^|\n|\s)((?:EK|GEÇİCİ|Ek|Geçici)\s+)?(?:MADDE|Madde)\s+(\d+(?:\/[A-ZÇĞİÖŞÜ])?)\s*[-–—−]/g;
  const hits = [];
  for (const m of text.matchAll(marker)) {
    hits.push({ index: m.index + m[1].length, no: m[3], plain: !m[2] });
  }
  const map = new Map();
  for (let i = 0; i < hits.length; i++) {
    const h = hits[i];
    if (!h.plain || map.has(h.no)) continue;
    const end = i + 1 < hits.length ? hits[i + 1].index : text.length;
    map.set(h.no, text.slice(h.index, end).trim());
  }
  return map;
}

/** Fihristteki kalemler: `<a href="X">` ile başlayıp bir sonraki bağlantıya kadar süren başlıklar. */
function gazetteItems(html, issueUrl) {
  const body = html.split(/İLÂN\s+BÖLÜMÜ|ILAN\s+BOLUMU/i)[0];
  const marked = body
    .replace(/<(style|script)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<a\s[^>]*href="([^"]*)"[^>]*>/gi, "\u0001$1\u0002");
  const items = [];
  for (const part of marked.split("\u0001").slice(1)) {
    const [href, rest] = part.split("\u0002");
    if (!/\.(htm|pdf)$/i.test(href) || /^file:/i.test(href) || /\d{8}M\d+\.htm$/i.test(href)) continue;
    const title = htmlToText(rest ?? "")
      .replace(/\n/g, " ")
      .replace(/^[–—-]+\s*/, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!title) continue;
    items.push({ url: new URL(href, issueUrl).href.replace(/^http:/, "https:"), title: firstItemTitle(title) });
  }
  return items;
}

/** Bir kalemin metni bölüm başlığıyla ("ANAYASA MAHKEMESİ KARARLARI") devam edebilir; büyük harfli kuyruğu at. */
function firstItemTitle(title) {
  return title.replace(/\s+(?:[A-ZÇĞİÖŞÜÂÎÛ]{2,}\s*)+$/u, "").trim();
}

/** Satır temelli LCS farkı; maddeler kısa olduğu için yeterli. */
function lineDiff(before, after) {
  const a = before.split("\n");
  const b = after.split("\n");
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push(`- ${a[i++]}`);
    } else {
      out.push(`+ ${b[j++]}`);
    }
  }
  while (i < a.length) out.push(`- ${a[i++]}`);
  while (j < b.length) out.push(`+ ${b[j++]}`);
  return out;
}

function sha256(text) {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function trLower(s) {
  return s.toLocaleLowerCase("tr").replace(/\s+/g, " ");
}

function trUpper(s) {
  return s.toLocaleUpperCase("tr").replace(/\s+/g, " ");
}

function todayInIstanbul() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
}

function addDays(isoDate, days) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function parseArgs(list) {
  const out = {};
  for (let i = 0; i < list.length; i++) {
    const key = list[i].replace(/^--/, "");
    const next = list[i + 1];
    if (next !== undefined && !next.startsWith("--")) {
      out[key] = next;
      i++;
    } else {
      out[key] = true;
    }
  }
  return out;
}

function fatal(message) {
  console.error(`check:statutes: ${message}`);
  process.exit(1);
}

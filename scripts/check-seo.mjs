/**
 * Yayındaki sitenin SEO/GEO/AEO altyapısını DIŞARIDAN denetler.
 *
 * NEDEN VAR: bu projede test koşucusu yok ve `npm run build` yalnızca tip
 * güvenliği veriyor. Canonical'ın doğru host'u gösterdiği, `hreflang`in
 * karşılıklı olduğu, `/s/[token]`in gerçekten `noindex` döndüğü gibi şeylerin
 * hiçbiri derlemede görünmez — yalnızca HTTP yanıtına bakarak anlaşılır. Bu
 * dosya `check-i18n`/`check-pdf` ile aynı rolü oynar: uygulamaya, veri
 * tabanına, oturuma ve ödemelere DOKUNMADAN "bu ortam doğru mu" sorusunu
 * cevaplar. YALNIZCA GET yapar.
 *
 * EN KRİTİK İKİ KONTROL:
 *   - canonical host: `NEXT_PUBLIC_SITE_URL` üretimde yanlış kalırsa her sayfa
 *     kendini başka bir alan adı diye ilan eder ve Google asıl alan adını
 *     KOPYA sayar. SEO işinin tamamını sessizce çöpe atan tek ayar budur.
 *   - `noindex`: `/[locale]/s/[token]` sayfasında gerçek sözleşme metni var ve
 *     adres oturum istemiyor.
 *
 * Kullanım:
 *   node scripts/check-seo.mjs                            # https://sozlesmeai.com
 *   node scripts/check-seo.mjs --url http://localhost:3000
 *   node scripts/check-seo.mjs --json                     # makine okunur çıktı
 *
 * `src/lib/seo/alternates.ts` ve `src/app/robots.ts` içindeki listeleri ELLE
 * AYNALAR — `check-pdf.mjs` Chromium bayraklarını nasıl aynalıyorsa öyle: düz
 * Node'dan `@/` takma adı ve `server-only` çözülmüyor.
 *
 * REHBER SLUG'LARI da elle aynalanıyor (`src/components/guides/guides.ts` →
 * `GUIDE_SLUGS`): yeni bir rehber eklenince bu liste de güncellenir.
 */
import { readdirSync } from "node:fs";
import { argv } from "node:process";

const DEFAULT_URL = "https://sozlesmeai.com";

/** `src/components/guides/guides.ts` → `GUIDE_SLUGS` ile elle aynı tutulur. */
const GUIDE_SLUGS = [
  "kira-sozlesmesinde-neler-olmali",
  "belirli-sureli-is-sozlesmesi-ne-zaman-yazili-olmali",
  "gizlilik-sozlesmesi-nda-nedir",
  "serbest-calisan-hizmet-sozlesmesi-nasil-yapilir",
  "arac-satis-sozlesmesi-noterde-mi-yapilmali",
  // 2. parti (2026-09-28)
  "tasinmaz-satis-vaadi-ile-satis-arasindaki-fark",
  "is-sozlesmesinde-deneme-suresi-ne-kadar-olabilir",
  "gizlilik-sozlesmesi-ihlali-cezai-sart-ne-olur",
  "serbest-calisan-sozlesmesinde-fikri-mulkiyet-nasil-devredilir",
  "sozlesmede-eksik-bilgi-bos-alan-ne-olur",
];

/**
 * Blog slug'ları ELLE AYNALANMIYOR: yazılar hafta içi her gün eklendiği için
 * dosya adlarından okunuyor (`src/content/blog/<slug>.json`, dosya adı = slug —
 * `check:blog` bunu zorunlu kılıyor). Not: canlı siteye karşı koşarken yerelde
 * henüz dağıtılmamış bir yazı 404 verir — beklenen bir kırmızı.
 */
const BLOG_SLUGS = readdirSync(new URL("../src/content/blog/", import.meta.url))
  .filter((name) => name.endsWith(".json"))
  .map((name) => name.slice(0, -".json".length));

/** Dizine girmesi BEKLENEN rotalar (locale öneki hariç). */
const INDEXABLE_ROUTES = [
  "",
  "/about",
  "/contact",
  "/terms",
  "/privacy",
  "/acceptable-use",
  "/refunds",
  "/guides",
  ...GUIDE_SLUGS.map((slug) => `/guides/${slug}`),
  "/blog",
  ...BLOG_SLUGS.map((slug) => `/blog/${slug}`),
  // Ticari niyet sayfası (2026-09-28) — `src/lib/seo/alternates.ts`teki
  // `STATIC_ROUTES` ile elle aynı tutulur.
  "/yapay-zeka-ile-sozlesme-hazirlama",
];

/** Dizine GİRMEMESİ gereken, oturum istemeden açılabilen örnek rotalar. */
const NOINDEX_ROUTES = ["/login", "/signup", "/s/gecersiz-token-denemesi"];

const LOCALES = ["tr", "en"];
const DEFAULT_LOCALE = "tr";

/** Arama sonucunda kırpılmadan görünen aralıklar; uçlarda biraz tolerans. */
const TITLE_MIN = 25;
const TITLE_MAX = 65;
const DESC_MIN = 70;
const DESC_MAX = 165;

/** GEO: robots.txt'te adı geçmesi beklenen yapay zekâ tarayıcıları. */
const EXPECTED_AI_CRAWLERS = ["GPTBot", "OAI-SearchBot", "ClaudeBot", "PerplexityBot", "Google-Extended"];

/** Servis edilmesi beklenen varlıklar: yol -> içerik tipi öneki. */
const ASSETS = [
  ["/llms.txt", "text/plain"],
  ["/icon.svg", "image/svg+xml"],
  ["/apple-icon.png", "image/png"],
  [`/${DEFAULT_LOCALE}/opengraph-image`, "image/png"],
];

function arg(name) {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
}

const target = (arg("--url") ?? DEFAULT_URL).replace(/\/+$/, "");
const asJson = argv.includes("--json");
const targetHost = new URL(target).host;

const problems = [];
const notes = [];
const fail = (msg) => problems.push(msg);

async function get(path) {
  const url = path.startsWith("http") ? path : `${target}${path}`;
  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: { "user-agent": "sozlesmeai-check-seo" },
    });
    return {
      ok: res.ok,
      status: res.status,
      url: res.url,
      type: res.headers.get("content-type") ?? "",
      text: await res.text(),
    };
  } catch (error) {
    return { ok: false, status: 0, url, type: "", text: "", error: String(error?.message ?? error) };
  }
}

const one = (html, re) => html.match(re)?.[1]?.trim() ?? null;
const all = (html, re) => [...html.matchAll(re)].map((m) => m[1]);

/* ------------------------------------------------------------- robots.txt */
async function checkRobots() {
  const res = await get("/robots.txt");
  if (!res.ok) return fail(`/robots.txt ${res.status || res.error} döndü (200 bekleniyor)`);

  const sitemapLine = one(res.text, /^Sitemap:\s*(\S+)/im);
  if (!sitemapLine) fail("/robots.txt içinde `Sitemap:` satırı yok");
  else if (new URL(sitemapLine).host !== targetHost) {
    fail(`/robots.txt sitemap satırı başka host'u gösteriyor: ${sitemapLine} (beklenen ${targetHost})`);
  }

  const missing = EXPECTED_AI_CRAWLERS.filter(
    (bot) => !new RegExp(`^User-Agent:\\s*${bot}\\s*$`, "im").test(res.text),
  );
  if (missing.length) {
    fail(`/robots.txt yapay zekâ tarayıcı kuralları eksik: ${missing.join(", ")} — GEO'nun teknik yarısı çalışmaz`);
  }

  // Sözleşme metni taşıyan paylaşım yolu her dil için kapalı olmalı.
  for (const locale of LOCALES) {
    if (!new RegExp(`^Disallow:\\s*/${locale}/s/\\s*$`, "im").test(res.text)) {
      fail(`/robots.txt içinde "Disallow: /${locale}/s/" yok — paylaşılan sözleşmeler taranabilir`);
    }
  }
}

/* ------------------------------------------------------------ sitemap.xml */
async function checkSitemap() {
  const res = await get("/sitemap.xml");
  if (!res.ok) return fail(`/sitemap.xml ${res.status || res.error} döndü (200 bekleniyor)`);

  const locs = all(res.text, /<loc>([^<]+)<\/loc>/g);
  if (!locs.length) return fail("/sitemap.xml içinde hiç <loc> yok");

  const expected = INDEXABLE_ROUTES.flatMap((r) => LOCALES.map((l) => `${target}/${l}${r}`));
  const missing = expected.filter((u) => !locs.includes(u));
  if (missing.length) fail(`/sitemap.xml eksik adres: ${missing.join(", ")}`);

  for (const loc of locs) {
    if (new URL(loc).host !== targetHost) {
      fail(`/sitemap.xml başka host'a işaret ediyor: ${loc} (beklenen ${targetHost})`);
      continue;
    }
    const page = await get(loc);
    if (!page.ok) fail(`/sitemap.xml'deki ${loc} adresi ${page.status || page.error} döndü`);
  }

  if (!/hreflang="x-default"/.test(res.text)) fail("/sitemap.xml içinde x-default hreflang yok");
  notes.push(`sitemap: ${locs.length} adres, hepsi 200`);
}

/* -------------------------------------------------- dizine giren sayfalar */
async function checkIndexablePage(locale, route) {
  const path = `/${locale}${route}`;
  const res = await get(path);
  if (!res.ok) return fail(`${path} ${res.status || res.error} döndü`);

  const html = res.text;

  const title = one(html, /<title>([\s\S]*?)<\/title>/);
  if (!title) fail(`${path}: <title> yok`);
  else if (title.length < TITLE_MIN || title.length > TITLE_MAX) {
    fail(`${path}: <title> ${title.length} karakter (${TITLE_MIN}-${TITLE_MAX} bekleniyor) — "${title}"`);
  }

  const desc = one(html, /<meta name="description" content="([^"]*)"/);
  if (!desc) fail(`${path}: meta description yok`);
  else if (desc.length < DESC_MIN || desc.length > DESC_MAX) {
    fail(`${path}: meta description ${desc.length} karakter (${DESC_MIN}-${DESC_MAX} bekleniyor)`);
  }

  const h1Count = (html.match(/<h1[\s>]/g) ?? []).length;
  if (h1Count !== 1) fail(`${path}: ${h1Count} adet <h1> var (tam 1 bekleniyor)`);

  const canonical = one(html, /<link rel="canonical" href="([^"]+)"/);
  if (!canonical) {
    fail(`${path}: rel=canonical yok`);
  } else if (!/^https?:\/\//.test(canonical)) {
    fail(`${path}: canonical göreli — "${canonical}"`);
  } else if (new URL(canonical).host !== targetHost) {
    fail(
      `${path}: canonical BAŞKA HOST'U gösteriyor — "${canonical}". ` +
        "Üretimde NEXT_PUBLIC_SITE_URL yanlış demektir ve bu alan adı kopya sayılır.",
    );
  } else if (canonical !== `${target}${path}`) {
    fail(`${path}: canonical kendini göstermiyor — "${canonical}"`);
  }

  const alternates = new Map(
    [...html.matchAll(/<link rel="alternate" hrefLang="([^"]+)" href="([^"]+)"/gi)].map((m) => [m[1], m[2]]),
  );
  for (const key of [...LOCALES, "x-default"]) {
    const locForKey = key === "x-default" ? DEFAULT_LOCALE : key;
    const want = `${target}/${locForKey}${route}`;
    if (!alternates.has(key)) fail(`${path}: hreflang="${key}" yok`);
    else if (alternates.get(key) !== want) {
      fail(`${path}: hreflang="${key}" yanlış — "${alternates.get(key)}", beklenen "${want}"`);
    }
  }

  for (const prop of ["og:title", "og:description", "og:image"]) {
    if (!new RegExp(`<meta property="${prop}"`).test(html)) fail(`${path}: ${prop} yok`);
  }

  if (/<meta name="robots" content="[^"]*noindex/.test(html)) {
    fail(`${path}: DİZİNE GİRMESİ GEREKEN sayfa noindex işaretli`);
  }

  const blocks = all(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g);
  if (!blocks.length) fail(`${path}: JSON-LD yok`);
  for (const block of blocks) {
    let parsed;
    try {
      parsed = JSON.parse(block);
    } catch (error) {
      fail(`${path}: JSON-LD ayrıştırılamadı — ${String(error?.message ?? error)}`);
      continue;
    }
    for (const item of Array.isArray(parsed) ? parsed : [parsed]) {
      if (!item["@context"]) fail(`${path}: JSON-LD bloğunda @context yok`);
      if (!item["@type"]) fail(`${path}: JSON-LD bloğunda @type yok`);
    }
  }
}

/* --------------------------------------------------------------- noindex */
async function checkNoindex(route) {
  const path = `/${DEFAULT_LOCALE}${route}`;
  const res = await get(path);
  if (!res.status) return fail(`${path} istenemedi — ${res.error}`);

  if (!/<meta name="robots" content="[^"]*noindex/.test(res.text)) {
    fail(`${path}: noindex YOK (son adres ${res.url}) — oturumsuz açılabilen bu sayfa dizine girebilir`);
  }
}

/* -------------------------------------------------------------- varlıklar */
async function checkAssets() {
  for (const [path, expectedType] of ASSETS) {
    const res = await get(path);
    if (!res.ok) fail(`${path} ${res.status || res.error} döndü (200 bekleniyor)`);
    else if (!res.type.startsWith(expectedType)) {
      fail(`${path} yanlış içerik tipi: ${res.type} (${expectedType} bekleniyor)`);
    }
  }
}

/* -------------------------------------------------------------------- ana */
console.log(`SEO denetimi: ${target}`);

await checkRobots();
await checkSitemap();
for (const route of INDEXABLE_ROUTES) {
  for (const locale of LOCALES) await checkIndexablePage(locale, route);
}
for (const route of NOINDEX_ROUTES) await checkNoindex(route);
await checkAssets();

if (asJson) {
  console.log(JSON.stringify({ target, checkedAt: new Date().toISOString(), problems, notes }, null, 2));
} else if (problems.length) {
  console.error(`\nSEO denetimi ${problems.length} sorun buldu:`);
  for (const p of problems) console.error(`  ✗ ${p}`);
} else {
  console.log(`SEO OK — ${INDEXABLE_ROUTES.length * LOCALES.length} sayfa, robots, sitemap, varlıklar.`);
  for (const n of notes) console.log(`  · ${n}`);
}

if (problems.length) process.exitCode = 1;

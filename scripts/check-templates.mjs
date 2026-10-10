/**
 * Hazır sözleşme şablonlarının yapısal bütünlüğünü denetler.
 *
 * `check-i18n` / `check-pdf` / `check-seo` ailesinin sözleşme METNİ üyesi:
 * düz Node, uygulama yok, DB yok, ağ yok, ödeme yok. `contract-lawyer`
 * ajanının her koşuda İLK çalıştırdığı kapı budur.
 *
 * Denetlediği değişmezler bugüne kadar yalnızca yorum satırlarında yazılıydı:
 * ilk maddenin `parties` olması (imza bloğu oradan türüyor), her şablonun
 * `final_provisions` ile bitmesi, TR ve EN dizilerinin madde-madde paralel
 * kalması, her `{{token}}`ın tanımlı bir alana denk düşmesi. Yorum kapı
 * değildir; bu dosya kapıdır.
 *
 * KAPSAMI DIŞINDA — bilerek: `contract_types.section_keys` karşılaştırması.
 * O liste veritabanında yaşar ve TS'e kopyalanmaz. Betik bunun yerine her
 * şablonun madde anahtarlarını EKRANA BASAR; salt okunur tek bir
 * "select code, section_keys from contract_types" ile gözle karşılaştırılır.
 */
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const TEMPLATE_DIR = join(root, "src", "lib", "contracts", "templates");
const LOCALES = ["tr"];

/** Şablon olmayan modüller — `export-templates.mjs` ile aynı liste. */
const NOT_A_TEMPLATE = new Set(["index.ts", "types.ts", "render.ts", "labels.ts"]);

/** `render.ts` ve `export-templates.mjs` ile aynı yer tutucu biçimi. */
const TOKEN = /\{\{(\w+)\}\}/g;

const FIRST_ARTICLE = "parties";
const LAST_ARTICLE = "final_provisions";

/**
 * Belge metninde ASLA bulunmaması gereken ifadeler.
 *
 * İlk grup hukuki garanti iddiası (design.md §1, PRD FR-07). İkinci grup
 * yetkili mahkeme kaydı: HMK m.17 yetki sözleşmesini yalnızca tacirler ve
 * kamu tüzel kişileri arasında kabul ediyor; iş yargısında (İş Mahkemeleri
 * K. m.6) ve taşınmaza ilişkin davalarda (HMK m.12) yetki kesin. Dört
 * şablonun ikisinde böyle bir kayıt geçersiz ya da yanıltıcı olurdu.
 */
const FORBIDDEN = [
  { pattern: /hatas[ıi]z/i, why: "hukuki garanti iddiası" },
  { pattern: /garantili/i, why: "hukuki garanti iddiası" },
  { pattern: /hukuken ge[çc]erli/i, why: "hukuki garanti iddiası" },
  { pattern: /yasal olarak ge[çc]erli/i, why: "hukuki garanti iddiası" },
  { pattern: /avukat onayl[ıi]/i, why: "hukuki garanti iddiası" },
  { pattern: /error-free/i, why: "hukuki garanti iddiası" },
  { pattern: /guaranteed (?:valid|legal)/i, why: "hukuki garanti iddiası" },
  { pattern: /attorney-approved/i, why: "hukuki garanti iddiası" },
  { pattern: /yetkili mahkeme/i, why: "yetki sözleşmesi — HMK m.17/m.12, İş Mahkemeleri K. m.6" },
  { pattern: /competent court/i, why: "yetki sözleşmesi — HMK m.17/m.12, İş Mahkemeleri K. m.6" },
];

const problems = [];
const fail = (message) => problems.push(message);

// ── Mesajlar ────────────────────────────────────────────────────────────────

/** Şablon `MessageKey`leri `dashboard.templates` altına GÖREdir (types.ts). */
const messages = Object.fromEntries(
  LOCALES.map((locale) => [
    locale,
    JSON.parse(readFileSync(join(root, "messages", `${locale}.json`), "utf8")).dashboard.templates,
  ]),
);

function resolves(locale, path) {
  const value = path
    .split(".")
    .reduce((node, key) => (node == null ? node : node[key]), messages[locale]);
  return typeof value === "string";
}

/** Bir mesaj anahtarını HER İKİ dilde birden arar — eksik EN sessizce gider. */
function requireKey(where, path) {
  for (const locale of LOCALES) {
    if (!resolves(locale, path)) {
      fail(`${where}: mesaj anahtarı yok — ${locale}.json → dashboard.templates.${path}`);
    }
  }
}

// ── Şablonları bul ──────────────────────────────────────────────────────────

/** `export-templates.mjs` ile aynı yapısal test — isim listesi tutulmaz. */
function isTemplate(value) {
  return (
    value != null &&
    typeof value === "object" &&
    typeof value.id === "string" &&
    typeof value.contractTypeCode === "string" &&
    typeof value.content === "object"
  );
}

async function loadTemplates() {
  const found = [];
  for (const file of readdirSync(TEMPLATE_DIR).sort()) {
    if (!file.endsWith(".ts") || NOT_A_TEMPLATE.has(file)) continue;
    const loaded = await import(pathToFileURL(join(TEMPLATE_DIR, file)).href);
    for (const exported of Object.values(loaded)) {
      if (isTemplate(exported)) found.push({ file, template: exported });
    }
  }
  return found;
}

// ── Denetimler ──────────────────────────────────────────────────────────────

function checkFields(template) {
  const where = template.id;
  const seen = new Set();

  for (const field of template.fields) {
    if (seen.has(field.name)) fail(`${where}: alan adı iki kez tanımlı — ${field.name}`);
    seen.add(field.name);

    requireKey(`${where}.${field.name}`, field.labelKey);
    if (field.placeholderKey) requireKey(`${where}.${field.name}`, field.placeholderKey);
    for (const option of field.options ?? []) {
      requireKey(`${where}.${field.name}.${option.value}`, option.labelKey);
    }
    if (field.type === "select" && !field.options?.length) {
      fail(`${where}: select alanının seçeneği yok — ${field.name}`);
    }
    requireKey(`${where}.${field.name}`, `groups.${field.group}`);
  }

  if (template.titleField && !seen.has(template.titleField)) {
    fail(`${where}: titleField tanımlı bir alan değil — ${template.titleField}`);
  }

  return seen;
}

function checkArticles(template, fieldNames) {
  const keysByLocale = {};

  for (const locale of LOCALES) {
    const articles = template.content[locale];
    const where = `${template.id}.${locale}`;

    if (!Array.isArray(articles) || articles.length === 0) {
      fail(`${where}: madde dizisi boş ya da yok`);
      keysByLocale[locale] = [];
      continue;
    }

    const keys = articles.map((article) => article.key);
    keysByLocale[locale] = keys;

    // 1) İmza bloğu `parties` maddesinin "Rol: değer" satırlarından türer.
    if (keys[0] !== FIRST_ARTICLE) {
      fail(`${where}: ilk madde "${FIRST_ARTICLE}" olmalı — "${keys[0]}" bulundu`);
    }
    // 2) Kapanış maddesi: nüsha/teslim kaydı (HMK m.200) ve uygulanacak hukuk.
    if (keys[keys.length - 1] !== LAST_ARTICLE) {
      fail(`${where}: son madde "${LAST_ARTICLE}" olmalı — "${keys[keys.length - 1]}" bulundu`);
    }

    const seen = new Set();
    for (const article of articles) {
      if (seen.has(article.key)) fail(`${where}: madde anahtarı iki kez — ${article.key}`);
      seen.add(article.key);

      requireKey(`${where}.${article.key}`, article.titleKey);

      if (typeof article.body !== "string" || article.body.trim() === "") {
        fail(`${where}.${article.key}: madde metni boş`);
        continue;
      }

      // 3) Her `{{token}}` tanımlı bir alana denk düşmeli — aksi hâlde belgeye
      //    ham `[tokenAdı]` basılır ve kullanıcı bunu hiçbir formdan düzeltemez.
      const bodies = [article.body, article.bodyWhenEmpty?.body].filter((body) => body !== undefined);
      if (article.bodyWhenEmpty && (!fieldNames.has(article.bodyWhenEmpty.field) || !article.bodyWhenEmpty.body?.trim())) {
        fail(`${where}.${article.key}: bodyWhenEmpty alanı tanımsız veya alternatif metni boş`);
      }
      for (const [, name] of bodies.join("\n").matchAll(TOKEN)) {
        if (!fieldNames.has(name)) {
          fail(`${where}.${article.key}: {{${name}}} tanımlı bir alan değil`);
        }
      }

      if (article.omitWhenEmpty && !fieldNames.has(article.omitWhenEmpty)) {
        fail(
          `${where}.${article.key}: omitWhenEmpty tanımlı bir alan değil — ${article.omitWhenEmpty}`,
        );
      }

      for (const { pattern, why } of FORBIDDEN) {
        if (bodies.some((body) => pattern.test(body))) {
          fail(`${where}.${article.key}: yasak ifade (${why}) — /${pattern.source}/`);
        }
      }
    }
  }

  // 4) TR ve EN madde-madde paralel: aynı anahtarlar, aynı sıra.
  const [base, ...rest] = LOCALES;
  for (const other of rest) {
    const a = keysByLocale[base].join(" > ");
    const b = keysByLocale[other].join(" > ");
    if (a !== b) {
      fail(
        `${template.id}: ${base}/${other} madde dizilimi farklı\n` +
          `      ${base}: ${a}\n` +
          `      ${other}: ${b}`,
      );
    }
  }

  return keysByLocale[base];
}

// ── Koşu ────────────────────────────────────────────────────────────────────

const loaded = await loadTemplates();
if (loaded.length === 0) fail("şablon bulunamadı — TEMPLATE_DIR yanlış olabilir");

const ids = new Set();
const sectionKeyReport = [];

for (const { file, template } of loaded) {
  if (ids.has(template.id)) fail(`${file}: şablon id'si iki kez — ${template.id}`);
  ids.add(template.id);

  requireKey(template.id, template.nameKey);
  requireKey(template.id, template.descriptionKey);

  const fieldNames = checkFields(template);
  const articleKeys = checkArticles(template, fieldNames);

  if (template.status === "active") {
    sectionKeyReport.push({ code: template.contractTypeCode, keys: articleKeys });
  }
}

// `contract_types.section_keys` ile gözle karşılaştırmak için — betik DB'ye
// bakmaz, bakmamalı da: bu ailenin hiçbir üyesi bağlantı açmaz.
console.log("Madde anahtarları (contract_types.section_keys ile birebir olmalı):\n");
for (const row of sectionKeyReport) {
  console.log(`  ${row.code.padEnd(12)} ${row.keys.join(", ")}`);
}
console.log("");

if (problems.length === 0) {
  console.log(`şablon kontrolü OK — ${loaded.length} şablon, ${LOCALES.join("/")} paralel.`);
} else {
  console.error(`şablon kontrolü ${problems.length} sorun buldu:\n`);
  for (const problem of problems) console.error(`  ✗ ${problem}`);
  console.error("");
  process.exitCode = 1;
}

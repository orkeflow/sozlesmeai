/**
 * Hazır şablonları okunabilir markdown olarak dışa aktarır.
 *
 * ÇIKTI ÜRETİLİR, ELLE DÜZENLENMEZ. Tek kaynak `src/lib/contracts/templates/`
 * altındaki TS kayıt defteri ve `messages/*.json`; bu script ikisini birleştirip
 * `Hazır Şablonlar/` altına yazar. Amaç, madde metinlerini kod dosyası açmadan
 * okuyabilmek (avukata göndermek, denetlemek) — ama metnin İKİNCİ BİR KOPYASINI
 * elle tutmamak. Şablon metni değişince bu komut yeniden çalıştırılır.
 *
 * REVİZYON ÖNERİLERİ AYRI BİR GİRDİDEN GELİR: `Hazır Şablonlar/_oneriler/<id>.<locale>.md`.
 * Öneriler çıktının içinde tutulsaydı script kendi ürettiği metni geri
 * ayrıştırmak zorunda kalırdı ve ilk bozuk eşleşmede elle yazılmış gerekçeyi
 * silerdi. Şimdi çıktı %100 üretilmiş, girdi %100 elle — ikisi karışmıyor.
 *
 * NEDEN `index.ts` KULLANILMIYOR: o dosya uzantısız belirteçler taşıyor
 * (`./nda`), bu da bundler çözümlemesi — düz Node ESM'de ERR_MODULE_NOT_FOUND
 * verir. Yani `getActiveTemplates()` buradan çağrılamaz; dizin taranıp her
 * şablon dosyası `.ts` uzantısıyla ayrı ayrı import edilir. Aynı sınıf kısıt
 * `scripts/check-pdf.mjs` ve `scripts/create-admin.mjs` başlıklarında da yazılı.
 *
 * Şablon `.ts` dosyalarının düz Node'dan import edilebilmesi, gövdelerinin
 * yalnızca `import type` taşımasına bağlı (Node tip sıyırma bunları siler).
 * Bir şablon dosyasına DEĞER import'u eklenirse bu script kırılır.
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const TEMPLATE_DIR = join(root, "src", "lib", "contracts", "templates");
const OUT_ROOT = join(root, "Hazır Şablonlar");
const CONTRACTS_DIR = join(OUT_ROOT, "Hazır Sözleşmeler");
const PETITIONS_DIR = join(OUT_ROOT, "Hazır Dilekçeler");
const PROPOSALS_DIR = join(OUT_ROOT, "_oneriler");

const LOCALES = ["tr", "en"];

/** Şablon dosyası OLMAYAN modüller — registry, tipler, render yardımcıları. */
const NOT_A_TEMPLATE = new Set(["index.ts", "types.ts", "render.ts", "labels.ts"]);

/**
 * Sözleşme / dilekçe ayrımı VERİDEN türetilir, elle liste tutulmaz.
 * Kapanış maddesi `final_provisions` ise karşılıklı bir sözleşme;
 * `delivery_receipt` ise tek taraflı bir beyan (istifa dilekçesi).
 * Gerekçe CLAUDE.md'de yazılı: "resignation gets a different article,
 * delivery_receipt: it is a unilateral first-person declaration".
 */
const CONTRACT_CLOSING_KEY = "final_provisions";

/** `render.ts`teki TOKEN ile birebir aynı olmalı — aynı gövdeyi ayrıştırıyoruz. */
const TOKEN = /\{\{(\w+)\}\}/g;

/** Türkçe karakterleri dosya adı için ASCII'ye katlar (pdfFileName() ile aynı gerekçe). */
const ASCII_FOLD = { ç: "c", ğ: "g", ı: "i", İ: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };

function slug(value) {
  return value
    .toLowerCase()
    .replace(/[çğıİöşüâîû]/g, (ch) => ASCII_FOLD[ch] ?? ch)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const problems = [];

// ── Mesajlar ────────────────────────────────────────────────────────────────

const messages = Object.fromEntries(
  LOCALES.map((locale) => [
    locale,
    JSON.parse(readFileSync(join(root, "messages", `${locale}.json`), "utf8")).dashboard.templates,
  ]),
);

/**
 * `dashboard.templates` altındaki tam yolu çözer. Bulunamazsa yolun kendisini
 * döndürür ve sorunu kaydeder — sessizce boş bırakmak, eksik çeviriyi çıktıda
 * görünmez yapardı.
 */
function label(locale, path) {
  const value = path.split(".").reduce((node, key) => (node == null ? node : node[key]), messages[locale]);
  if (typeof value !== "string") {
    problems.push(`mesaj anahtarı çözülemedi: ${locale}.json → dashboard.templates.${path}`);
    return path;
  }
  return value;
}

// ── Şablonları bul ──────────────────────────────────────────────────────────

/** Bir export'un şablon olup olmadığı yapısından anlaşılır — isim listesi tutulmaz. */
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

// ── Revizyon önerileri (elle yazılan girdi) ─────────────────────────────────

/**
 * `_oneriler/<id>.<locale>.md` biçimi:
 *
 *   ## <madde anahtarı>
 *   ### Öneri | ### Proposal
 *   ...metin...
 *   ### Gerekçe | ### Rationale
 *   ...not...
 *
 * Dosya yoksa boş harita döner — öneri isteğe bağlı, script onsuz da çalışır.
 */
function loadProposals(templateId, locale) {
  const path = join(PROPOSALS_DIR, `${templateId}.${locale}.md`);
  let raw;
  try {
    raw = readFileSync(path, "utf8");
  } catch {
    return new Map();
  }

  const proposals = new Map();
  let key = null;
  let bucket = null;
  const parts = { proposal: [], rationale: [] };

  const flush = () => {
    if (!key) return;
    proposals.set(key, {
      proposal: parts.proposal.join("\n").trim(),
      rationale: parts.rationale.join("\n").trim(),
    });
    parts.proposal = [];
    parts.rationale = [];
  };

  for (const line of raw.split(/\r?\n/)) {
    const section = /^##\s+(\S+)\s*$/.exec(line);
    if (section) {
      flush();
      key = section[1];
      bucket = null;
      continue;
    }
    const heading = /^###\s+(.+?)\s*$/.exec(line);
    if (heading) {
      const name = heading[1].toLocaleLowerCase("tr");
      if (name.startsWith("öneri") || name.startsWith("proposal")) bucket = "proposal";
      else if (name.startsWith("gerekçe") || name.startsWith("rationale")) bucket = "rationale";
      else {
        problems.push(`${templateId}.${locale}.md → "${heading[1]}" başlığı tanınmadı (Öneri / Gerekçe bekleniyor)`);
        bucket = null;
      }
      continue;
    }
    if (bucket) parts[bucket].push(line);
  }
  flush();

  return proposals;
}

// ── Markdown üretimi ────────────────────────────────────────────────────────

const T = {
  tr: {
    generated: "Bu dosya ÜRETİLİR — elle düzenlemeyin.",
    regen: "Yenilemek için: `npm run export:templates`",
    source: "Kaynak",
    fields: "Doldurulacak bilgiler",
    colField: "Alan",
    colLabel: "Etiket",
    colType: "Tip",
    colGroup: "Grup",
    colRequired: "Zorunlu",
    colDefault: "Varsayılan",
    yes: "evet",
    no: "hayır",
    contractText: "Sözleşme metni",
    petitionText: "Dilekçe metni",
    omit: (field) => `_${field} boş bırakılırsa bu madde belgeye hiç girmez._`,
    proposal: "Önerilen değişiklik",
    rationale: "Gerekçe",
    newArticles: "Eklenmesi önerilen maddeler",
    noteTitle: "Not",
    disclaimer:
      "Bu dosya bir sözleşme taslağının metnini gösterir; hukuki görüş veya geçerlilik garantisi değildir. " +
      "Önerilen değişiklikler taslak metindir ve avukat teyidi gerektirir.",
    optionsLabel: "seçenekler",
  },
  en: {
    generated: "This file is GENERATED — do not edit by hand.",
    regen: "To refresh: `npm run export:templates`",
    source: "Source",
    fields: "Information to be filled in",
    colField: "Field",
    colLabel: "Label",
    colType: "Type",
    colGroup: "Group",
    colRequired: "Required",
    colDefault: "Default",
    yes: "yes",
    no: "no",
    contractText: "Agreement text",
    petitionText: "Letter text",
    omit: (field) => `_If ${field} is left empty, this article does not appear in the document._`,
    proposal: "Proposed change",
    rationale: "Rationale",
    newArticles: "Articles proposed for addition",
    noteTitle: "Note",
    disclaimer:
      "This file shows the text of a draft agreement; it is not legal advice and not a guarantee of validity. " +
      "Proposed changes are draft text and need confirmation by a lawyer.",
    optionsLabel: "options",
  },
};

/** `{{fieldName}}` → `[Etiket]`. Alan tanımlı değilse ham adı yazar — render.ts ile aynı tolerans. */
function fillTokens(body, template, locale) {
  return body.replace(TOKEN, (_match, name) => {
    const field = template.fields.find((candidate) => candidate.name === name);
    return field ? `[${label(locale, field.labelKey)}]` : `[${name}]`;
  });
}

function fieldTable(template, locale) {
  const t = T[locale];
  const rows = template.fields.map((field) => {
    const options = field.options
      ? ` (${t.optionsLabel}: ${field.options.map((option) => label(locale, option.labelKey)).join(", ")})`
      : "";
    return [
      `\`${field.name}\``,
      label(locale, field.labelKey) + options,
      field.type,
      label(locale, `groups.${field.group}`),
      field.required ? t.yes : t.no,
      field.defaultValue ? `\`${field.defaultValue}\`` : "—",
    ].join(" | ");
  });

  return [
    `| ${t.colField} | ${t.colLabel} | ${t.colType} | ${t.colGroup} | ${t.colRequired} | ${t.colDefault} |`,
    "| --- | --- | --- | --- | --- | --- |",
    ...rows.map((row) => `| ${row} |`),
  ].join("\n");
}

function proposalBlock(entry, locale) {
  const t = T[locale];
  const lines = [];
  if (entry.proposal) {
    lines.push(`**${t.proposal}**`, "");
    // Blockquote: önerilen metin, mevcut madde gövdesinden görsel olarak ayrılsın.
    lines.push(...entry.proposal.split("\n").map((line) => (line ? `> ${line}` : ">")));
    lines.push("");
  }
  if (entry.rationale) {
    lines.push(`**${t.rationale}** — ${entry.rationale}`, "");
  }
  return lines;
}

function buildMarkdown({ template, file, locale, isContract, proposals }) {
  const t = T[locale];
  const articles = template.content[locale] ?? template.content.tr;
  const used = new Set();
  const lines = [];

  lines.push(`# ${label(locale, template.nameKey)}`, "");
  lines.push(label(locale, template.descriptionKey), "");
  lines.push(`> ${t.generated} ${t.regen}`);
  lines.push(`> ${t.source}: \`src/lib/contracts/templates/${file}\``);
  lines.push(
    `> \`${template.id}\` · \`${template.contractTypeCode}\` · v${template.version} · ` +
      `${label(locale, `categories.${template.category}`)}`,
  );
  lines.push("");
  lines.push(`## ${t.fields}`, "");
  lines.push(fieldTable(template, locale), "");
  lines.push(`## ${isContract ? t.contractText : t.petitionText}`, "");

  articles.forEach((article, index) => {
    lines.push(`### ${index + 1}. ${label(locale, article.titleKey)}`, "");
    if (article.omitWhenEmpty) {
      const field = template.fields.find((candidate) => candidate.name === article.omitWhenEmpty);
      const name = field ? label(locale, field.labelKey) : article.omitWhenEmpty;
      lines.push(t.omit(`**${name}**`), "");
    }
    lines.push(fillTokens(article.body, template, locale), "");

    const entry = proposals.get(article.key);
    if (entry) {
      used.add(article.key);
      lines.push(...proposalBlock(entry, locale));
    }
  });

  // Mevcut bir maddeye karşılık gelmeyen öneriler = eklenmesi önerilen yeni maddeler.
  const extras = [...proposals.entries()].filter(([key]) => !used.has(key));
  if (extras.length) {
    lines.push(`## ${t.newArticles}`, "");
    for (const [key, entry] of extras) {
      lines.push(`### \`${key}\``, "");
      lines.push(...proposalBlock(entry, locale));
    }
  }

  lines.push("---", "");
  lines.push(`_${t.disclaimer}_`, "");

  return lines.join("\n");
}

// ── README (dizin tablosu) ──────────────────────────────────────────────────

/** Çıktı klasörlerinde duran, bu script'in ÜRETMEDİĞİ dosyalar (elle yazılmış taslaklar). */
function handWrittenFiles(generated) {
  const found = [];
  for (const [folder, dir] of [
    ["Hazır Sözleşmeler", CONTRACTS_DIR],
    ["Hazır Dilekçeler", PETITIONS_DIR],
  ]) {
    for (const file of readdirSync(dir).sort()) {
      if (!file.endsWith(".md")) continue;
      if (generated.has(`${folder}/${file}`)) continue;
      found.push({ folder, file });
    }
  }
  return found;
}

function buildReadme(entries, handWritten) {
  const lines = [];
  lines.push("# Hazır Şablonlar", "");
  lines.push(
    "Ürünün hazır şablonlarının okunabilir hâli. Madde metinleri",
    "`src/lib/contracts/templates/` altındaki TS kayıt defterinden üretilir;",
    "revizyon önerileri `_oneriler/` altında elle yazılır ve üretim sırasında",
    "ilgili maddenin altına yerleştirilir. Böylece metnin ikinci bir kopyası",
    "elle tutulmuyor — şablon değişince bu klasör yeniden üretilir.",
    "",
  );
  lines.push("> Üretilmiş dosyaları elle düzenlemeyin. Yenilemek için: `npm run export:templates`", "");
  lines.push("## Üretilen dosyalar", "");
  lines.push("| Dosya | Şablon | Tür | Kaynak |");
  lines.push("| --- | --- | --- | --- |");
  for (const entry of entries) {
    lines.push(
      `| \`${entry.folder}/${entry.fileName}\` | ${entry.name} | ` +
        `${entry.isContract ? "sözleşme" : "dilekçe"} | \`${entry.source}\` |`,
    );
  }
  lines.push("");

  if (handWritten.length) {
    lines.push("## Elle yazılan taslaklar", "");
    lines.push(
      "Bu belgeler **üründe yoktur**: denetimde önerilen, henüz uygulanmamış",
      "taslaklardır. Üretilmezler; script bunlara dokunmaz.",
      "",
    );
    lines.push("| Dosya | Klasör |");
    lines.push("| --- | --- |");
    for (const entry of handWritten) {
      lines.push(`| \`${entry.file}\` | ${entry.folder} |`);
    }
    lines.push("");
  }

  lines.push("## Revizyon önerisi yazmak", "");
  lines.push("`_oneriler/<şablon id>.<tr|en>.md` dosyasında, madde anahtarı başına:", "");
  lines.push("```markdown", "## deposit", "### Öneri", "Önerilen madde metni...", "", "### Gerekçe", "Kısa hukuki not.", "```", "");
  lines.push(
    "Mevcut bir madde anahtarıyla eşleşmeyen bölümler, çıktıda",
    '"Eklenmesi önerilen maddeler" başlığı altında toplanır.',
    "",
  );
  return lines.join("\n");
}

// ── Çalıştır ────────────────────────────────────────────────────────────────

const templates = await loadTemplates();
const active = templates.filter(({ template }) => template.status === "active");

mkdirSync(CONTRACTS_DIR, { recursive: true });
mkdirSync(PETITIONS_DIR, { recursive: true });
mkdirSync(PROPOSALS_DIR, { recursive: true });

const written = [];
const index = [];

for (const { file, template } of active) {
  const keys = template.content.tr.map((article) => article.key);
  const isContract = keys.includes(CONTRACT_CLOSING_KEY);
  const folder = isContract ? "Hazır Sözleşmeler" : "Hazır Dilekçeler";
  const targetDir = isContract ? CONTRACTS_DIR : PETITIONS_DIR;
  const base = slug(label("tr", template.nameKey));

  for (const locale of LOCALES) {
    const proposals = loadProposals(template.id, locale);
    const articleKeys = new Set(
      (template.content[locale] ?? template.content.tr).map((article) => article.key),
    );
    for (const key of proposals.keys()) {
      if (!articleKeys.has(key)) {
        // Uyarı değil bilgi: yeni madde önerisi kasıtlı olabilir. Sadece
        // yazım hatasını yakalamak için basılıyor.
        console.log(`  · ${template.id}.${locale}: "${key}" mevcut madde değil → yeni madde önerisi sayıldı`);
      }
    }

    const fileName = `${base}.${locale}.md`;
    writeFileSync(
      join(targetDir, fileName),
      buildMarkdown({ template, file, locale, isContract, proposals }),
      "utf8",
    );
    written.push(`${folder}/${fileName}`);
    index.push({
      folder,
      fileName,
      name: label(locale, template.nameKey),
      isContract,
      source: file,
    });
  }
}

writeFileSync(join(OUT_ROOT, "README.md"), buildReadme(index, handWrittenFiles(new Set(written))), "utf8");
written.push("README.md");

if (problems.length === 0) {
  console.log(`Şablon dışa aktarımı OK — ${active.length} şablon, ${written.length} dosya yazıldı.`);
} else {
  console.error(`\nDışa aktarım ${problems.length} sorun buldu:\n`);
  for (const problem of problems) console.error(`  ✗ ${problem}`);
  console.error("");
  process.exitCode = 1;
}

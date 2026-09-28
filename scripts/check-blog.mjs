/**
 * Blog yazılarının (`src/content/blog/*.json`) deterministik kapısı.
 *
 * `check-templates` ailesinin blog üyesi: düz Node, uygulama yok, DB yok, ağ
 * yok. Yazılar hafta içi her gün bir bulut rutiniyle yazılıyor
 * (`.claude/skills/blog-post`) ve bir insan PR'ı okumadan yayına girmiyor —
 * ama okuyan kişinin gözünden kaçabilecek, makinenin kaçırmayacağı her şey
 * burada: yapı, uzunluklar, yasak ifadeler, fiyat rakamı ve özellikle
 * DOĞRULANMAMIŞ KANUN ATFI.
 *
 * ATIF KURALI (docs/legal/statutes.md "The rule that makes this file useful"):
 * yeni metin yalnızca `verified` bir satıra dayanarak madde numarası verebilir.
 * Bu betik (1) metindeki her "TBK m.12" / "HMK art. 200" biçimli atfı bulur,
 * (2) yazının `citations` listesinde olduğunu, (3) listedeki her girdinin
 * statutes.md'de `verified` durumda olduğunu doğrular. Kanun adı taşımayan
 * çıplak bir "m.12" de hata: hangi kanuna atıf yapıldığı okunamıyorsa
 * doğrulanamaz.
 *
 * Başarısız bir kontrol BULGUDUR. Geçmek için kontrolü gevşetmek bu dosyayı
 * anlamsız kılar (check-templates ile aynı ilke).
 *
 * Kullanım: node scripts/check-blog.mjs
 */
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT_DIR = join(root, "src", "content", "blog");
const REGISTRY = join(root, "src", "lib", "blog", "posts.ts");
const GUIDES = join(root, "src", "components", "guides", "guides.ts");
const STATUTES = join(root, "docs", "legal", "statutes.md");
const LOCALES = ["tr", "en"];

/**
 * Uzunluk sınırları. `metaTitle` 52: kök layout'un `%s · SözleşmeAI` şablonu
 * 13 karakter ekliyor ve `check-seo` `<title>`ı en fazla 65 karakter kabul
 * ediyor. `metaDescription` 165: rehberlerin 2026-09-28 düzeltmesiyle aynı sınır.
 */
const META_TITLE = { min: 20, max: 52 };
const META_DESCRIPTION = { min: 90, max: 165 };
const ANSWER_WORDS = { min: 40, max: 60 };
const BODY_WORDS = { min: 600, max: 1600 };
const MIN_SECTIONS = 3;
const MIN_FAQ = 3;

/**
 * Yasak ifadeler. İlk grup `check-templates.mjs`in FORBIDDEN listesiyle aynı
 * aile (hukuki garanti iddiası, design.md §1 / PRD FR-07; yetki kaydı). Ek
 * olarak ürünün İPTAL ettiği iki yetenek (CLAUDE.md "Product principles"):
 * dilekçe ve e-imza — bir blog yazısı bunları ima ederek bile hedefleyemez.
 *
 * "hukuken geçerli" burada YOK, bilerek: "sözlü sözleşme hukuken geçerli mi"
 * gibi bir soru, ürün hakkında garanti değil, okurun sorusudur. Ürünle ilgili
 * garanti dili ayrıca `garanti eder` / `guarantee` kalıplarıyla yakalanıyor.
 */
const FORBIDDEN = [
  { pattern: /hatas[ıi]z/i, why: "hukuki garanti iddiası" },
  { pattern: /garantili/i, why: "hukuki garanti iddiası" },
  { pattern: /garanti (?:eder|ediyor|ederiz|veriyor|veririz)/i, why: "hukuki garanti iddiası" },
  { pattern: /avukat onayl[ıi]/i, why: "hukuki garanti iddiası" },
  { pattern: /error-free/i, why: "hukuki garanti iddiası" },
  { pattern: /\bwe guarantee\b|\bguaranteed\b|\bguarantees (?:that|the|your)\b/i, why: "hukuki garanti iddiası" },
  { pattern: /(?:attorney|lawyer)-approved/i, why: "hukuki garanti iddiası" },
  { pattern: /yetkili mahkeme/i, why: "yetki kaydı — HMK m.17" },
  { pattern: /competent court/i, why: "yetki kaydı — HMK m.17" },
  { pattern: /dilek[çc]e/i, why: "iptal edilmiş yetenek (dilekçe)" },
  { pattern: /\bpetition/i, why: "iptal edilmiş yetenek (dilekçe)" },
  { pattern: /e-imza|elektronik imza|online imza|dijital imza/i, why: "iptal edilmiş yetenek (e-imza)" },
  { pattern: /e-signature|electronic signature|digital signature|sign online/i, why: "iptal edilmiş yetenek (e-imza)" },
];

/** Fiyat rakamı — fiyatın üçüncü kopyası yasak (CLAUDE.md "Billing model"). */
const PRICE = /(?:[$₺€]\s?\d)|(?:\d[\d.,]*\s?(?:TL|USD|EUR|lira|dolar|dollars?)\b)/i;

/**
 * Metindeki kanun kısaltması → statutes.md'deki satır öneki. Sıra önemli:
 * uzun/özel kalıplar önce. "2918" yalnız başına Karayolları Trafik Kanunu'nun
 * sayısı olarak geçiyor ("Karayolları Trafik Kanunu, 2918 m.20/d").
 */
const LAWS = [
  { pattern: /İş Mahkemeleri K(?:anunu|\.)/g, id: "İş Mah. K." },
  { pattern: /İş K(?:anunu|\.)|Labour Act/g, id: "İş K." },
  { pattern: /\b2918\b|Highway Traffic Act/g, id: "2918 SK" },
  { pattern: /\b6502\b/g, id: "6502 SK" },
  { pattern: /\bTBK\b/g, id: "TBK" },
  { pattern: /\bTTK\b/g, id: "TTK" },
  { pattern: /\bHMK\b/g, id: "HMK" },
  { pattern: /\bFSEK\b/g, id: "FSEK" },
  { pattern: /\bKVKK\b/g, id: "KVKK" },
];

/** "m.12", "m. 8/2", "art. 20/d", "maddesi 12" değil — yalnız kısaltmalı biçim. */
const ARTICLE_REF = /\b(?:m|art)\.\s?(\d+(?:\/[0-9a-zçğıöşü-]+)?)/gi;

const problems = [];
const fail = (message) => problems.push(message);

// --- Kaynaklar ------------------------------------------------------------

const registry = readFileSync(REGISTRY, "utf8");
const guideSlugs = new Set(
  [...readFileSync(GUIDES, "utf8").matchAll(/^\s+"([a-z0-9-]+)",\s*$/gm)].map((m) => m[1]),
);

/**
 * `verified` satırların kimlikleri — her tablonun ilk hücresi, son hücresi
 * `verified` ile başlıyorsa. `repo-asserted` ve `superseded` dahil DEĞİL.
 */
const verified = new Set();
for (const line of readFileSync(STATUTES, "utf8").split(/\r?\n/)) {
  if (!line.startsWith("|")) continue;
  const cells = line.split("|").slice(1, -1).map((cell) => cell.trim());
  if (cells.length < 2) continue;
  if (/^`verified \d{4}-\d{2}-\d{2}`/.test(cells.at(-1))) verified.add(cells[0]);
}

function isVerified(id) {
  if (verified.has(id)) return true;
  // "HMK 200/1" → "HMK 200": fıkra atfı, madde satırı doğrulanmışsa geçerli.
  const base = id.replace(/\/[^/\s]+$/, "");
  return base !== id && verified.has(base);
}

// --- Yardımcılar ----------------------------------------------------------

const words = (text) => text.split(/\s+/).filter(Boolean).length;

function allText(content) {
  return [
    content.title,
    content.metaTitle,
    content.metaDescription,
    content.excerpt,
    content.answer,
    ...content.sections.flatMap((s) => [s.heading, ...s.paragraphs, ...(s.bullets ?? [])]),
    ...content.faq.flatMap((q) => [q.question, q.answer]),
  ];
}

function bodyWords(content) {
  return words(
    [
      content.answer,
      ...content.sections.flatMap((s) => [...s.paragraphs, ...(s.bullets ?? [])]),
      ...content.faq.map((q) => q.answer),
    ].join(" "),
  );
}

/** Bir metindeki her madde atfını "TBK 12" biçimli kimliğe çevirir. */
function citationsIn(text, where) {
  const found = [];
  for (const match of text.matchAll(ARTICLE_REF)) {
    const window = text.slice(Math.max(0, match.index - 45), match.index);
    let best = null;
    for (const law of LAWS) {
      for (const hit of window.matchAll(law.pattern)) {
        if (!best || hit.index > best.index) best = { index: hit.index, id: law.id };
      }
    }
    if (!best) {
      fail(`${where}: "${match[0]}" hangi kanuna ait okunamıyor — kanun kısaltmasını hemen önüne yaz`);
      continue;
    }
    found.push(`${best.id} ${match[1]}`);
  }
  return found;
}

// --- Yazılar --------------------------------------------------------------

const files = readdirSync(CONTENT_DIR).filter((name) => name.endsWith(".json"));
if (files.length === 0) fail("src/content/blog/ içinde hiç yazı yok");

const slugs = new Set(files.map((name) => name.slice(0, -".json".length)));

for (const file of files) {
  const where = `src/content/blog/${file}`;
  let post;
  try {
    post = JSON.parse(readFileSync(join(CONTENT_DIR, file), "utf8"));
  } catch (error) {
    fail(`${where}: JSON ayrıştırılamadı — ${error.message}`);
    continue;
  }

  const expectedSlug = file.slice(0, -".json".length);
  if (post.slug !== expectedSlug) fail(`${where}: slug "${post.slug}" dosya adıyla aynı değil`);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug ?? "")) fail(`${where}: slug yalnızca a-z, 0-9 ve tire içerebilir`);

  if (!registry.includes(`@/content/blog/${expectedSlug}.json`)) {
    fail(`${where}: src/lib/blog/posts.ts içinde import edilmemiş (RAW_POSTS'a ekle)`);
  }

  for (const key of ["publishedAt", "updatedAt"]) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(post[key] ?? "")) fail(`${where}: ${key} YYYY-AA-GG değil`);
  }
  if (post.updatedAt < post.publishedAt) fail(`${where}: updatedAt publishedAt'ten önce`);

  for (const guide of post.relatedGuides ?? []) {
    if (!guideSlugs.has(guide)) fail(`${where}: relatedGuides "${guide}" diye bir rehber yok`);
  }
  for (const related of post.relatedPosts ?? []) {
    if (!slugs.has(related)) fail(`${where}: relatedPosts "${related}" diye bir yazı yok`);
    if (related === post.slug) fail(`${where}: relatedPosts kendini gösteriyor`);
  }

  const declared = new Set(post.citations ?? []);
  for (const id of declared) {
    if (!isVerified(id)) {
      fail(`${where}: citations "${id}" docs/legal/statutes.md'de verified değil — madde numarası vermeden yaz ya da önce /lawyer ile doğrulat`);
    }
  }

  const structure = {};
  for (const locale of LOCALES) {
    const content = post.content?.[locale];
    const at = `${where} [${locale}]`;
    if (!content) {
      fail(`${at}: dil bloğu yok`);
      continue;
    }

    structure[locale] = {
      sections: (content.sections ?? []).map((s) => s.id).join(","),
      faq: (content.faq ?? []).map((q) => q.id).join(","),
    };

    const metaTitle = content.metaTitle ?? "";
    if (metaTitle.length < META_TITLE.min || metaTitle.length > META_TITLE.max) {
      fail(`${at}: metaTitle ${metaTitle.length} karakter (${META_TITLE.min}-${META_TITLE.max})`);
    }
    const metaDescription = content.metaDescription ?? "";
    if (metaDescription.length < META_DESCRIPTION.min || metaDescription.length > META_DESCRIPTION.max) {
      fail(`${at}: metaDescription ${metaDescription.length} karakter (${META_DESCRIPTION.min}-${META_DESCRIPTION.max})`);
    }
    const answerWords = words(content.answer ?? "");
    if (answerWords < ANSWER_WORDS.min || answerWords > ANSWER_WORDS.max) {
      fail(`${at}: answer ${answerWords} kelime (${ANSWER_WORDS.min}-${ANSWER_WORDS.max})`);
    }
    if ((content.sections ?? []).length < MIN_SECTIONS) fail(`${at}: en az ${MIN_SECTIONS} bölüm gerekli`);
    if ((content.faq ?? []).length < MIN_FAQ) fail(`${at}: en az ${MIN_FAQ} SSS gerekli`);

    const total = bodyWords(content);
    if (total < BODY_WORDS.min || total > BODY_WORDS.max) {
      fail(`${at}: gövde ${total} kelime (${BODY_WORDS.min}-${BODY_WORDS.max})`);
    }

    const texts = allText(content);
    for (const text of texts) {
      if (typeof text !== "string" || text.trim() === "") {
        fail(`${at}: boş metin alanı`);
        continue;
      }
      for (const { pattern, why } of FORBIDDEN) {
        const hit = text.match(pattern);
        if (hit) fail(`${at}: yasak ifade "${hit[0]}" (${why})`);
      }
      const price = text.match(PRICE);
      if (price) fail(`${at}: fiyat/tutar rakamı "${price[0]}" — fiyat yalnızca /#pricing'de yazar`);
      if (/<[a-z/][^>]*>|\{\{|\]\(/i.test(text)) {
        fail(`${at}: HTML/markdown/şablon işaretlemesi — metin düz yazılır`);
      }
      for (const id of citationsIn(text, at)) {
        if (!declared.has(id) && !declared.has(id.replace(/\/[^/\s]+$/, ""))) {
          fail(`${at}: metindeki atıf "${id}" citations listesinde yok`);
        }
      }
    }
  }

  if (structure.tr && structure.en) {
    if (structure.tr.sections !== structure.en.sections) fail(`${where}: tr/en bölüm id'leri farklı`);
    if (structure.tr.faq !== structure.en.faq) fail(`${where}: tr/en SSS id'leri farklı`);
  }
}

// --- Rapor ----------------------------------------------------------------

if (problems.length > 0) {
  console.error(`check:blog — ${problems.length} sorun:\n`);
  for (const problem of problems) console.error(`  ✗ ${problem}`);
  process.exit(1);
}

console.log(`check:blog — ${files.length} yazı, verified atıf kümesi: ${[...verified].join(", ")}`);
console.log("✓ yapı, uzunluklar, yasak ifadeler, fiyat ve atıflar temiz");

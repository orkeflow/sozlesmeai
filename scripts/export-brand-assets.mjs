/**
 * Marka kilidini (işaret + "SözleşmeAI" + isteğe bağlı slogan) dosya olarak basar.
 *
 * ÇIKTI ÜRETİLİR, ELLE DÜZENLENMEZ. Kaynaklar:
 *   - işaret: `src/components/brand/logo-mark.tsx` içindeki TEK path
 *     (`export-brand-icons.mjs` ile aynı ayrıştırma — elle tutulan ikinci kopya yok)
 *   - yazı: `@fontsource/inter-tight` (sitenin başlık fontu), 700 ad / 500 slogan.
 *     Metin PATH'E ÇEVRİLİR: SVG dosyaları font kurulu olmayan bir makinede,
 *     Figma'da, Illustrator'da ve sosyal medya yükleyicilerinde aynı görünür.
 *
 * Geometri `src/components/brand/brand-lockup.tsx` ile AYNI oranlardan gelir
 * (aşağıdaki LOCKUP sabitleri). Biri değişirse öteki de değişir.
 *
 * Basılanlar (docs/brand-assets.md "export:brand"):
 *   brand/logo/sozlesmeai-logo-{light,dark}.{svg,png}          slogansız kilit
 *   brand/logo/sozlesmeai-logo-tagline-{light,dark}.{svg,png}  sloganlı kilit
 *   brand/logo/sozlesmeai-mark-{ink,paper}.{svg,png}           yalnızca işaret
 *   public/brand/sozlesmeai-logo-light.svg   landing demo filigranı
 *   public/brand/email-logo.png              e-posta başlığı (440×90, opak ink-950)
 *   brand/sozlesmeai-instagram.png           profil görseli (1080², opak)
 *
 * "light" = AÇIK zemin için (koyu mürekkep), "dark" = KOYU zemin için (açık
 * mürekkep). PNG'lerin zemini şeffaftır (e-posta ve Instagram hariç — bkz. alt).
 *
 * Kullanım: npm run export:brand
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import opentype from "opentype.js";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = join(root, "src", "components", "brand", "logo-mark.tsx");
const MESSAGES = join(root, "messages", "tr.json");
const FONT_DIR = join(root, "node_modules", "@fontsource", "inter-tight", "files");
const OUT_DIR = join(root, "brand", "logo");

/** design.md §2 — globals.css ile aynı değerler. */
const COLORS = {
  ink: "#0d0d0f", // ink-950
  paper: "#faf9f7", // paper-50
  ai: "#dc2626", // brand-ai — yalnızca logodaki "AI" eki
  taglineOnLight: "#6d6862", // stone-600
  taglineOnDark: "#aaa49d", // stone-400
};

/**
 * Kilit oranları, wordmark puntosu = 1em. `brand-lockup.tsx` bu değerleri
 * Tailwind sınıfı olarak taşır.
 */
const LOCKUP = {
  nameTracking: -0.02, // em — wordmark harf aralığı
  markHeight: 1.28, // em — slogansız kilitte işaret yüksekliği (≈ cap × 1.76)
  gap: 0.32, // em — işaret ile yazı arası
  taglineSize: 0.36, // em — slogan puntosu
  taglineTracking: 0.05, // slogan puntosunun katı (kaynak lockup'ta ≈ 0.2)
  taglineGap: 0.4, // em — ad taban çizgisi → slogan cap üstü ("ş" çengeli ≈ 0.22em iner)
  taglineMarkGap: 0.36, // em — sloganlı kilitte işaret ile yazı arası
};

/** SVG birimi: 1em = 100. */
const EM = 100;
const PNG_WIDTH = 2400;
const MARK_PNG_WIDTH = 1024;

function fail(message) {
  console.error(`export:brand — ${message}`);
  process.exit(1);
}

const round = (value) => Number(value.toFixed(3));

// --- İşaret ------------------------------------------------------------------

const source = readFileSync(SOURCE, "utf8");
const viewBoxMatch = source.match(/viewBox="([^"]+)"/);
const markPaths = [...source.matchAll(/\sd="([^"]+)"/g)].map((match) => match[1]);
if (!viewBoxMatch) fail(`${relative(root, SOURCE)} içinde viewBox bulunamadı.`);
if (markPaths.length !== 1) {
  fail(`${relative(root, SOURCE)} içinde tam olarak bir <path d="…"> bekleniyordu, ${markPaths.length} bulundu.`);
}
const [vbX, vbY, vbW, vbH] = viewBoxMatch[1].trim().split(/\s+/).map(Number);
if (vbX !== 0 || vbY !== 0 || !(vbW > 0) || !(vbH > 0)) fail(`viewBox beklenmedik: "${viewBoxMatch[1]}"`);
const MARK_D = markPaths[0];

/** İşareti (x, y) sol üst köşesine, `height` yüksekliğinde yerleştirir. */
function markGroup(x, y, height, fill) {
  const scale = height / vbH;
  return `<path transform="translate(${round(x)} ${round(y)}) scale(${round(scale)})" fill="${fill}" d="${MARK_D}"/>`;
}

// --- Yazı --------------------------------------------------------------------

function loadFont(subset, weight) {
  const file = join(FONT_DIR, `inter-tight-${subset}-${weight}-normal.woff`);
  const buffer = readFileSync(file);
  return opentype.parse(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength));
}

/**
 * Fontsource ASCII'yi `latin`e, ş/ğ/ı/İ'yi `latin-ext`e koyuyor; ö/ü/ç
 * `latin`de. Her karakter için glifi gerçekten taşıyan alt küme seçilir.
 */
function fontSet(weight) {
  return [loadFont("latin", weight), loadFont("latin-ext", weight)];
}

function glyphFor(fonts, char) {
  for (const font of fonts) {
    const index = font.charToGlyphIndex(char);
    if (index > 0) return { font, glyph: font.glyphs.get(index) };
  }
  fail(`"${char}" için Inter Tight alt kümelerinde glif yok.`);
}

/**
 * Metni path'e çevirir. Dönüş: path verisi, toplam genişlik, cap yüksekliği.
 * `tracking` em cinsinden (font puntosunun katı); son harften sonra eklenmez.
 */
function layoutText(fonts, text, size, tracking, x, baseline) {
  const chars = [...text];
  let cursor = x;
  const parts = [];
  let previous = null;
  for (const [i, char] of chars.entries()) {
    const { font, glyph } = glyphFor(fonts, char);
    const scale = size / font.unitsPerEm;
    if (previous && previous.font === font) {
      cursor += font.getKerningValue(previous.glyph, glyph) * scale;
    }
    parts.push(glyph.getPath(cursor, baseline, size).toPathData(2));
    cursor += glyph.advanceWidth * scale;
    if (i < chars.length - 1) cursor += tracking * size;
    previous = { font, glyph };
  }
  const capFont = fonts[0];
  const capHeight = (capFont.tables.os2.sCapHeight / capFont.unitsPerEm) * size;
  return { d: parts.join(""), width: cursor - x, capHeight };
}

const nameFonts = fontSet(700);
const taglineFonts = fontSet(500);

const messages = JSON.parse(readFileSync(MESSAGES, "utf8"));
const BRAND = messages.nav?.brand;
const TAGLINE = messages.nav?.brandTagline;
if (!BRAND) fail("messages/tr.json içinde nav.brand yok.");
if (!TAGLINE) fail("messages/tr.json içinde nav.brandTagline yok.");

const ACCENT = "AI";
const hasAccent = BRAND.length > ACCENT.length && BRAND.endsWith(ACCENT);
const BASE = hasAccent ? BRAND.slice(0, -ACCENT.length) : BRAND;

// --- Kilit -------------------------------------------------------------------

/**
 * İki parçayı (ad gövdesi + kırmızı "AI") tek satırda dizer. "AI"
 * parçasına geçerken izleme (tracking) sürer, aynı fonttaki çekirdek (kern)
 * de uygulanır — bileşendeki span bölünmesi gibi.
 */
function layoutName(x, baseline) {
  const size = EM;
  const whole = layoutText(nameFonts, BRAND, size, LOCKUP.nameTracking, x, baseline);
  if (!hasAccent) return { parts: [{ d: whole.d, accent: false }], width: whole.width, capHeight: whole.capHeight };
  const base = layoutText(nameFonts, BASE, size, LOCKUP.nameTracking, x, baseline);
  const last = glyphFor(nameFonts, [...BASE].at(-1));
  const first = glyphFor(nameFonts, ACCENT[0]);
  const kern =
    last.font === first.font ? last.font.getKerningValue(last.glyph, first.glyph) * (size / last.font.unitsPerEm) : 0;
  const accentX = x + base.width + LOCKUP.nameTracking * size + kern;
  const accent = layoutText(nameFonts, ACCENT, size, LOCKUP.nameTracking, accentX, baseline);
  return {
    parts: [
      { d: base.d, accent: false },
      { d: accent.d, accent: true },
    ],
    width: accentX + accent.width - x,
    capHeight: whole.capHeight,
  };
}

/** Bütün yolların gerçek sınır kutusu (descender/aksan dahil) için. */
function bbox(d) {
  // `toPathData` yalnızca M/L/Q/C/Z basar ve hepsi (x, y) çiftidir: tek
  // indisler y. Kontrol noktaları eğriden dışarıda kalabilir — kutu en fazla
  // biraz bol çıkar, asla dar değil.
  const numbers = d.match(/-?\d*\.?\d+(?:e-?\d+)?/gi)?.map(Number) ?? [];
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 1; i < numbers.length; i += 2) {
    minY = Math.min(minY, numbers[i]);
    maxY = Math.max(maxY, numbers[i]);
  }
  return { minY, maxY };
}

function buildLockup({ tagline, ink, taglineInk }) {
  const elements = [];
  let width;
  let top;
  let bottom;

  if (!tagline) {
    // İşaret cap yüksekliğine optik olarak ortalanır.
    const markH = LOCKUP.markHeight * EM;
    const markW = (markH * vbW) / vbH;
    const probe = layoutName(0, 0);
    const baseline = markH / 2 + probe.capHeight / 2;
    const textX = markW + LOCKUP.gap * EM;
    const name = layoutName(textX, baseline);
    elements.push(markGroup(0, 0, markH, ink));
    for (const part of name.parts) {
      elements.push(`<path fill="${part.accent ? COLORS.ai : ink}" d="${part.d}"/>`);
    }
    const textBox = bbox(name.parts.map((p) => p.d).join(""));
    top = Math.min(0, textBox.minY);
    bottom = Math.max(markH, textBox.maxY);
    width = textX + name.width;
  } else {
    // İşaret, ad cap üstünden slogan taban çizgisine uzanır.
    const probe = layoutName(0, 0);
    const taglineSize = LOCKUP.taglineSize * EM;
    const taglineProbe = layoutText(taglineFonts, TAGLINE, taglineSize, LOCKUP.taglineTracking, 0, 0);
    const markH = probe.capHeight + LOCKUP.taglineGap * EM + taglineProbe.capHeight;
    const markW = (markH * vbW) / vbH;
    const textX = markW + LOCKUP.taglineMarkGap * EM;
    const nameBaseline = probe.capHeight;
    const taglineBaseline = markH;
    const name = layoutName(textX, nameBaseline);
    const line = layoutText(taglineFonts, TAGLINE, taglineSize, LOCKUP.taglineTracking, textX, taglineBaseline);
    elements.push(markGroup(0, 0, markH, ink));
    for (const part of name.parts) {
      elements.push(`<path fill="${part.accent ? COLORS.ai : ink}" d="${part.d}"/>`);
    }
    elements.push(`<path fill="${taglineInk}" d="${line.d}"/>`);
    const textBox = bbox(name.parts.map((p) => p.d).join("") + line.d);
    top = Math.min(0, textBox.minY);
    bottom = Math.max(markH, textBox.maxY);
    width = textX + Math.max(name.width, line.width);
    console.log(
      `export:brand — ad genişliği ${round(name.width / EM)}em, slogan ${round(line.width / EM)}em`,
    );
  }

  // Yazının sağ kenarındaki yan boşluğu ve aksan taşmasını kesmemek için 1 birim pay.
  const pad = 1;
  const vb = [-pad, round(top - pad), round(width + 2 * pad), round(bottom - top + 2 * pad)];
  return { viewBox: vb, body: elements.join("\n  ") };
}

function svgDocument({ viewBox, body }, { title, pixelWidth } = {}) {
  const size = pixelWidth
    ? ` width="${pixelWidth}" height="${Math.round((pixelWidth * viewBox[3]) / viewBox[2])}"`
    : "";
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox.join(" ")}"${size}>`,
    title ? `  <title>${title}</title>` : null,
    `  ${body}`,
    `</svg>`,
    "",
  ]
    .filter((line) => line !== null)
    .join("\n");
}

function markOnly(fill) {
  return { viewBox: [0, 0, vbW, vbH], body: `<path fill="${fill}" d="${MARK_D}"/>` };
}

// --- Yaz ---------------------------------------------------------------------

mkdirSync(OUT_DIR, { recursive: true });
const written = [];

async function writeVariant(name, art, pngWidth) {
  const svgPath = join(OUT_DIR, `${name}.svg`);
  writeFileSync(svgPath, svgDocument(art, { title: BRAND }));
  const pngPath = join(OUT_DIR, `${name}.png`);
  await sharp(Buffer.from(svgDocument(art, { pixelWidth: pngWidth })))
    .png({ compressionLevel: 9 })
    .toFile(pngPath);
  written.push(svgPath, pngPath);
}

const lockups = {
  "sozlesmeai-logo-light": buildLockup({ tagline: false, ink: COLORS.ink }),
  "sozlesmeai-logo-dark": buildLockup({ tagline: false, ink: COLORS.paper }),
  "sozlesmeai-logo-tagline-light": buildLockup({ tagline: true, ink: COLORS.ink, taglineInk: COLORS.taglineOnLight }),
  "sozlesmeai-logo-tagline-dark": buildLockup({ tagline: true, ink: COLORS.paper, taglineInk: COLORS.taglineOnDark }),
};

for (const [name, art] of Object.entries(lockups)) {
  await writeVariant(name, art, PNG_WIDTH);
}
await writeVariant("sozlesmeai-mark-ink", markOnly(COLORS.ink), MARK_PNG_WIDTH);
await writeVariant("sozlesmeai-mark-paper", markOnly(COLORS.paper), MARK_PNG_WIDTH);

// Filigran: landing demo `WatermarkLayer` bunu `brightness(0)` ile griye indirir.
const watermarkPath = join(root, "public", "brand", "sozlesmeai-logo-light.svg");
writeFileSync(watermarkPath, svgDocument(lockups["sozlesmeai-logo-light"]));
written.push(watermarkPath);
const [, , wmW, wmH] = lockups["sozlesmeai-logo-light"].viewBox;
console.log(`export:brand — filigran oranı aspect-[${round(wmW)}/${round(wmH)}]`);

/**
 * E-posta logosu: OPAK. Alfa taşıyan bir PNG'yi bazı istemciler beyaz zemine
 * düşürüyor ve açık mürekkep kayboluyor (2026-09-29 olayı, docs/brand-assets.md).
 * 440×90 sabit — `layout.ts` ve `supabase/templates/*.html` 220×45 gösteriyor.
 */
const EMAIL = { width: 440, height: 90, padY: 14 };
const emailArt = lockups["sozlesmeai-logo-dark"];
const emailInnerH = EMAIL.height - 2 * EMAIL.padY;
const emailInnerW = Math.min(EMAIL.width, Math.round((emailInnerH * emailArt.viewBox[2]) / emailArt.viewBox[3]));
const emailLockup = await sharp(Buffer.from(svgDocument(emailArt, { pixelWidth: emailInnerW })))
  .png()
  .toBuffer();
const emailPath = join(root, "public", "brand", "email-logo.png");
await sharp({ create: { width: EMAIL.width, height: EMAIL.height, channels: 3, background: COLORS.ink } })
  .composite([{ input: emailLockup, gravity: "west" }])
  .removeAlpha()
  .png({ compressionLevel: 9, palette: true, colours: 64 })
  .toFile(emailPath);
written.push(emailPath);

/**
 * Instagram profil görseli: opak ink-950 kare, paper-50 işaret tuvalin %55'i,
 * ortada; Instagram daireye kendisi kırpar, köşe yuvarlatılmaz. Kırmızı yok.
 */
const IG = 1080;
const igMarkW = Math.round(IG * 0.55);
const igMark = await sharp(Buffer.from(svgDocument(markOnly(COLORS.paper), { pixelWidth: igMarkW })))
  .png()
  .toBuffer();
const igPath = join(root, "brand", "sozlesmeai-instagram.png");
await sharp({ create: { width: IG, height: IG, channels: 3, background: COLORS.ink } })
  .composite([{ input: igMark, gravity: "centre" }])
  .removeAlpha()
  .png({ compressionLevel: 9 })
  .toFile(igPath);
written.push(igPath);

for (const file of written) console.log(`export:brand — ${relative(root, file)}`);

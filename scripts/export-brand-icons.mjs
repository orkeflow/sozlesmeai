/**
 * Tarayıcı ikonlarını marka amblemesinden üretir.
 *
 * ÇIKTI ÜRETİLİR, ELLE DÜZENLENMEZ. Tek kaynak
 * `src/components/brand/logo-mark.tsx` içindeki path; bu script ondan üç dosya
 * basar:
 *
 *   src/app/icon.svg        modern tarayıcılar (her ölçekte keskin)
 *   src/app/favicon.ico     16/32/48 — Safari <18, eski tarayıcılar, Windows
 *                           sabitleme ve Next'in metadata'sını enjekte ETMEDİĞİ
 *                           `src/app/global-error.tsx` (kendi <html>'ini basıyor,
 *                           tarayıcı oraya kök /favicon.ico'yu kendi ister)
 *   src/app/apple-icon.png  180×180 — iOS ana ekranı
 *
 * NEDEN SCRIPT, NEDEN `icon.tsx`/ImageResponse DEĞİL: `favicon` dosya kuralı
 * yalnızca `.ico` kabul ediyor, yalnızca `app/` kökünde durabiliyor ve KODLA
 * ÜRETİLEMİYOR — bkz. node_modules/next/dist/docs/01-app/03-api-reference/
 * 03-file-conventions/01-metadata/app-icons.md ("You cannot generate a favicon
 * icon"). İkili dosya bir yerde basılmak zorunda; burada basılıyor.
 *
 * YALNIZCA AMBLEM KULLANILIR, wordmark girmez: `BrandLockup` işareti `em`
 * tabanlı bir tipografiyle eşliyor ve 16 px'lik bir kareye sığmaz.
 *
 * NEDEN `logo-mark.tsx` IMPORT EDİLMİYOR: TSX düz Node'da çözülmüyor (`@/`
 * alias'ı ve JSX — aynı kısıt `check-pdf.mjs` ve `create-admin.mjs`
 * başlıklarında da yazılı). Gereken tek şey iki string, o yüzden dosya
 * ayrıştırılıyor; böylece path'in ELLE TUTULAN İKİNCİ BİR KOPYASI oluşmuyor.
 * `logo-mark.tsx` birden fazla <path> taşımaya başlarsa bu script durur.
 *
 * Kullanım: npm run export:icons
 * `logo-mark.tsx`'teki path ya da aşağıdaki renkler/geometri değişince
 * yeniden çalıştırılır.
 */
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import puppeteer from "puppeteer";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = join(root, "src", "components", "brand", "logo-mark.tsx");
const APP_DIR = join(root, "src", "app");

/**
 * design.md §2 paletinden, `globals.css` ile aynı değerler. Kaynak lockup'ın
 * kendi düzeni (master PNG siyah zeminde beyaz işaret) ve navbar/auth-shell
 * muamelesi: hem açık hem koyu sekme şeridinde okunur. Kırmızı YOK — kaynakta
 * kırmızı yalnızca "AI" ekinde, amblemde hiç geçmiyor.
 */
const GROUND = "#0d0d0f"; // ink-950
const MARK = "#faf9f7"; // paper-50

/** Kare tuval birimi. Bütün geometri buna göre. */
const CANVAS = 32;

/**
 * Amblemin tuvali doldurma oranı (32 biriminde). 26 ≈ %81 ve bilinçli: 16 px'te
 * işaret ~13 px olur. Daha bol boşluk bırakmak iki poligon arasındaki ince
 * negatif boşluğu alt-piksel seviyesine düşürüp işareti bulanık bir lekeye
 * çevirir.
 */
const MARK_WIDTH = 26;

/**
 * İkon ölçeği kararı, `--radius: 10px` kart token'ı DEĞİL (o design.md §5'te
 * kartlar için). 32 birimde 7 ≈ %22.
 */
const RADIUS = 7;

const ICO_SIZES = [16, 32, 48];
const APPLE_SIZE = 180;

function fail(message) {
  console.error(`export:icons — ${message}`);
  process.exit(1);
}

// --- Kaynağı ayrıştır ---------------------------------------------------------

const source = readFileSync(SOURCE, "utf8");

const viewBoxMatch = source.match(/viewBox="([^"]+)"/);
if (!viewBoxMatch) {
  fail(`${relative(root, SOURCE)} içinde viewBox bulunamadı.`);
}

const paths = [...source.matchAll(/\sd="([^"]+)"/g)].map((match) => match[1]);
if (paths.length !== 1) {
  fail(
    `${relative(root, SOURCE)} içinde tam olarak bir <path d="…"> bekleniyordu, ` +
      `${paths.length} bulundu. Amblem birden fazla path'e bölündüyse bu script ` +
      `güncellenmeli.`,
  );
}

const [minX, minY, vbWidth, vbHeight] = viewBoxMatch[1]
  .trim()
  .split(/\s+/)
  .map(Number);

if (![minX, minY, vbWidth, vbHeight].every(Number.isFinite)) {
  fail(`viewBox ayrıştırılamadı: "${viewBoxMatch[1]}"`);
}
if (minX !== 0 || minY !== 0) {
  fail(`viewBox'ın "0 0" ile başlaması bekleniyor, "${viewBoxMatch[1]}" geldi.`);
}

// --- Kare tuvale oturt --------------------------------------------------------

/** Amblem 315:269 ≈ 1.17:1, yani kareye GENİŞLİKTEN oturur. */
const scale = MARK_WIDTH / vbWidth;
const markHeight = vbHeight * scale;
const offsetX = (CANVAS - MARK_WIDTH) / 2;
const offsetY = (CANVAS - markHeight) / 2;

const round = (value) => Number(value.toFixed(4));

/**
 * `rx` parametrik, çünkü iki varyant gerekiyor:
 *   rx > 0  → icon.svg + favicon.ico (yuvarlatılmış kare)
 *   rx = 0  → apple-icon.png. iOS KENDİ squircle maskesini uyguluyor; köşesi
 *             yuvarlanmış bir PNG verilirse maske ikinci kez kırpar ve kenarda
 *             siyah bir çerçeve kalır.
 */
function buildSvg(rx) {
  const ground =
    rx > 0
      ? `<rect width="${CANVAS}" height="${CANVAS}" rx="${rx}" fill="${GROUND}"/>`
      : `<rect width="${CANVAS}" height="${CANVAS}" fill="${GROUND}"/>`;

  const transform = `translate(${round(offsetX)} ${round(offsetY)}) scale(${round(scale)})`;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CANVAS} ${CANVAS}">`,
    `  ${ground}`,
    `  <g transform="${transform}" fill="${MARK}">`,
    `    <path d="${paths[0]}"/>`,
    `  </g>`,
    `</svg>`,
    "",
  ].join("\n");
}

const roundedSvg = buildSvg(RADIUS);
const squareSvg = buildSvg(0);

// --- Chromium ile PNG bas -----------------------------------------------------

/**
 * `omitBackground` yuvarlatılmış köşelerin ŞEFFAF kalması için gerekli; yoksa
 * Chromium köşelere beyaz boyar ve ikon açık renkli bir kare gibi görünür.
 * apple-icon'da ise tam tersi isteniyor (opak, tam kare) — o yüzden parametre.
 */
async function renderPng(page, svg, size, omitBackground) {
  await page.setViewport({ width: size, height: size, deviceScaleFactor: 1 });
  await page.setContent(
    `<!doctype html><html><head><style>` +
      `html,body{margin:0;padding:0;background:transparent}` +
      `svg{display:block;width:${size}px;height:${size}px}` +
      `</style></head><body>${svg}</body></html>`,
    { waitUntil: "load" },
  );

  return Buffer.from(await page.screenshot({ type: "png", omitBackground }));
}

// --- ICO paketle --------------------------------------------------------------

/**
 * PNG gömülü ICO. Bütün tarayıcılar ve Windows Vista+ okur; kütüphaneye gerek
 * yok, biçim düz bir tablo:
 *
 *   ICONDIR      (6 bayt) : reserved u16=0 | type u16=1 | count u16=n
 *   ICONDIRENTRY (16×n)   : w u8 | h u8 | colors u8=0 | reserved u8=0 |
 *                           planes u16=1 | bpp u16=32 | bytesInRes u32 | offset u32
 *   payload               : PNG baytları, sırayla
 */
function packIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);

  const directory = Buffer.alloc(16 * images.length);
  let offset = header.length + directory.length;

  images.forEach(({ size, data }, index) => {
    const at = index * 16;

    // Genişlik/yükseklik u8: 256 → 0 yazılır. Buradaki en büyük ölçek 48, yani
    // o tuzağa girilmiyor — ama ICO_SIZES'a 256 eklenirse burası bilinçli bir
    // karar noktası.
    directory.writeUInt8(size >= 256 ? 0 : size, at);
    directory.writeUInt8(size >= 256 ? 0 : size, at + 1);
    directory.writeUInt8(0, at + 2);
    directory.writeUInt8(0, at + 3);
    directory.writeUInt16LE(1, at + 4);
    directory.writeUInt16LE(32, at + 6);
    directory.writeUInt32LE(data.length, at + 8);
    directory.writeUInt32LE(offset, at + 12);

    offset += data.length;
  });

  return Buffer.concat([header, directory, ...images.map((image) => image.data)]);
}

// --- Yaz ----------------------------------------------------------------------

function report(path) {
  const { size } = statSync(path);
  console.log(`  ${relative(root, path).replace(/\\/g, "/")} — ${size} bayt`);
}

const browser = await puppeteer.launch({ args: ["--disable-dev-shm-usage"] });

try {
  const page = await browser.newPage();

  const icoImages = [];
  for (const size of ICO_SIZES) {
    icoImages.push({ size, data: await renderPng(page, roundedSvg, size, true) });
  }
  const appleData = await renderPng(page, squareSvg, APPLE_SIZE, false);

  const svgPath = join(APP_DIR, "icon.svg");
  const icoPath = join(APP_DIR, "favicon.ico");
  const applePath = join(APP_DIR, "apple-icon.png");

  writeFileSync(svgPath, roundedSvg, "utf8");
  writeFileSync(icoPath, packIco(icoImages));
  writeFileSync(applePath, appleData);

  console.log(
    `export:icons — amblem ${relative(root, SOURCE).replace(/\\/g, "/")} ` +
      `dosyasından basıldı (${ICO_SIZES.join("/")} + ${APPLE_SIZE}):`,
  );
  report(svgPath);
  report(icoPath);
  report(applePath);
} finally {
  await browser.close();
}

/**
 * Chromium bu makinede/sunucuda PDF basabiliyor mu?
 *
 * NEDEN BU SCRIPT VAR: PDF yolunun uygulamaya ait yarısı (auth, ödeme kapısı, Storage)
 * ile ORTAMA ait yarısı (Chromium açılıyor mu, fontlar Türkçe dizilebiliyor mu)
 * tamamen ayrı iki arıza sınıfı ve rotadan gelen 500 ikisini birbirinden
 * ayırmıyor. Yeni bir sunucuya çıkarken ilk çalıştırılacak şey bu: uygulamaya,
 * veritabanına, oturuma ve ödemelere hiç dokunmadan cevap veriyor.
 *
 * 2026-09-14'teki `spawn UNKNOWN` vakası tam olarak böyle — düz `node` ile —
 * teşhis edilmişti; script o tek seferlik denemeyi kalıcı hale getiriyor.
 *
 * `src/lib/pdf/provider/local.ts` İÇE AKTARILAMIYOR: TypeScript, `@/` alias'ı
 * ve `server-only` düz Node'da çözülmüyor (aynı kısıt `create-admin.mjs`te de
 * yazılı). Bu yüzden başlatma bayrakları burada ELLE aynı tutuluyor — sağlayıcı
 * tarafında değişirse burası da değişmeli.
 *
 * Kullanım:
 *   npm run check:pdf            # scratch/check-pdf.pdf üretir
 *   npm run check:pdf -- --out C:\yol\deneme.pdf
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import puppeteer from "puppeteer";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

try {
  process.loadEnvFile();
} catch {
  // .env zorunlu değil: bu script yalnızca PDF_* değişkenlerine bakıyor.
}

function arg(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

const outPath = resolve(arg("--out") ?? join(root, "scratch", "check-pdf.pdf"));

/** local.ts'teki `launchOptions()` ile AYNI olmak zorunda. */
const args = ["--disable-dev-shm-usage"];
if (process.env.PDF_CHROMIUM_NO_SANDBOX?.trim()) {
  args.push("--no-sandbox", "--disable-setuid-sandbox");
}

/**
 * Fontlar `src/lib/pdf/fonts.ts` ile AYNI dosyalardan, AYNI biçimde (base64
 * `data:` URL) gömülüyor. İki şeyi birden ölçüyor: dosyalar sunucuda gerçekten
 * duruyor mu, ve aşağıdaki istek kesme kuralı `data:` font isteklerini
 * geçiriyor mu — ikisi de sağlayıcının yeni ve kırılabilir yerleri.
 */
const FONT_FILES = {
  body: "@fontsource/source-serif-4/files/source-serif-4-latin-ext-400-normal.woff",
  bodyBold: "@fontsource/source-serif-4/files/source-serif-4-latin-ext-700-normal.woff",
  heading: "@fontsource/inter-tight/files/inter-tight-latin-ext-700-normal.woff",
};

const fonts = {};
for (const [name, rel] of Object.entries(FONT_FILES)) {
  const file = join(root, "node_modules", rel);
  try {
    fonts[name] = `data:font/woff;base64,${readFileSync(file).toString("base64")}`;
  } catch (error) {
    console.error(`BAŞARISIZ — PDF fontu okunamadı: ${file}`);
    console.error(error);
    console.error("@fontsource paketleri sunucuda node_modules içinde durmalı.");
    process.exit(1);
  }
}

/**
 * Türkçe'nin dizilimi zorlayan harfleri. `ı` (U+0131) burada özellikle var:
 * @react-pdf/renderer bunu "1" basıyordu ve Puppeteer'a geçişin sebebi buydu.
 * Altbilgi ise gömülü fontu ALMIYOR (Puppeteer onu sayfanın dışında render
 * ediyor), yani host'un sans fontunu da aynı anda sınıyoruz.
 */
const HTML = `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><title>check-pdf</title>
<style>
  @font-face { font-family: "ContractSerif"; src: url(${fonts.body}) format("woff"); font-weight: 400; }
  @font-face { font-family: "ContractSerif"; src: url(${fonts.bodyBold}) format("woff"); font-weight: 700; }
  @font-face { font-family: "ContractHeading"; src: url(${fonts.heading}) format("woff"); font-weight: 700; }
  body { font-family: "ContractSerif", serif; font-size: 11pt; padding: 0; }
  h1 { font-family: "ContractHeading", sans-serif; }
</style></head>
<body>
  <h1>SözleşmeAI — PDF ortam kontrolü</h1>
  <p style="font-size: 28px;">ı İ ş Ş ğ Ğ ö Ö ü Ü ç Ç</p>
  <p><strong>Kiraya Veren</strong> / Kiracı — işbu sözleşme ikişer nüsha düzenlenmiştir.</p>
  <!-- Kesme kuralının kanıtı: bu istek ABORT edilmeli, render yine de bitmeli. -->
  <img src="http://127.0.0.1:9/engellenmeli.png" alt="" width="1" height="1">
</body></html>`;

const startedAt = Date.now();
let browser;
try {
  browser = await puppeteer.launch({ headless: true, args, timeout: 60_000 });
} catch (error) {
  console.error("BAŞARISIZ — Chromium açılmadı.");
  console.error(error);
  console.error(
    "\nBakılacaklar: `npx puppeteer browsers install chrome`; Linux'ta eksik " +
      "kütüphaneler (libnss3, libgbm1, libatk-bridge2.0-0, libasound2); root " +
      "olarak çalışıyorsan PDF_CHROMIUM_NO_SANDBOX=1; Windows'ta antivirüs/EDR.",
  );
  process.exit(1);
}

try {
  const version = await browser.version();
  const page = await browser.newPage();

  /* local.ts'teki kural: `data:`/`about:`/`blob:` geçer, GERİSİ abort. Sayfada
     bilerek bir http `<img>` var — engellenmezse sayım sıfır kalır ve aşağıdaki
     satır bunu söyler. */
  let blocked = 0;
  await page.setRequestInterception(true);
  page.on("request", (request) => {
    const url = request.url();
    if (url.startsWith("data:") || url.startsWith("about:") || url.startsWith("blob:")) {
      void request.continue();
    } else {
      blocked += 1;
      void request.abort();
    }
  });

  await page.setContent(HTML, { waitUntil: "load", timeout: 30_000 });
  const bytes = await page.pdf({
    format: "a4",
    printBackground: true,
    margin: { top: "18mm", bottom: "20mm", left: "16mm", right: "16mm" },
    displayHeaderFooter: true,
    headerTemplate: "<div></div>",
    footerTemplate:
      '<div style="width:100%;font-size:8px;color:#888;padding:0 16mm;display:flex;justify-content:space-between;font-family:sans-serif;">' +
      "<span>SözleşmeAI</span><span><span class=\"pageNumber\"></span> / <span class=\"totalPages\"></span></span></div>",
    timeout: 30_000,
  });
  await page.close();

  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, bytes);

  console.log(`TAMAM — ${version}`);
  console.log(`Süre: ${Date.now() - startedAt} ms`);
  console.log(`Çıktı: ${outPath} (${bytes.length} bayt)`);
  console.log(
    blocked > 0
      ? `İstek kesme: ÇALIŞIYOR (${blocked} dış istek engellendi, gömülü fontlar geçti)`
      : "İstek kesme: ŞÜPHELİ — hiçbir dış istek engellenmedi, oysa sayfada bir tane var.",
  );
  console.log(
    "\nDosyayı AÇ ve gözle doğrula: başlıktaki 'ı' rakam '1' olarak basılmamalı, " +
      "altbilgideki 'SözleşmeAI' okunabilmeli. Altbilgi gömülü fontu ALMAZ, " +
      "host'un sans fontuna düşer — Linux'ta Türkçe destekli bir font kurulu değilse " +
      "kutucuk görürsün ve sunucuya font paketi gerekir.",
  );
} finally {
  await browser.close();
}

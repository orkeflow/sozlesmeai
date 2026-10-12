import "server-only";

import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

import { PdfRenderError, type PdfProvider, type PdfRenderRequest, type PdfRenderResult } from "./types";

/**
 * Serverless (Vercel / AWS Lambda) Chromium — `local.ts`in muadili, ama
 * NEREDEYSE HİÇBİR MEKANİZMASI TAŞINMADI ve bu bilinçli.
 *
 * ─── NEDEN AYRI BİR SAĞLAYICI ───
 *
 * `local.ts` `puppeteer` (tam paket) kullanıyor ve o paket Chromium'u
 * `~/.cache/puppeteer`'a — yani PROJE DİZİNİNİN DIŞINA — indiriyor. Vercel'in
 * dosya izleyicisi yalnızca proje kökünden izliyor, dolayısıyla ikili dosya
 * fonksiyon paketine hiç girmiyor: build yeşil geçiyor, ilk istek
 * `Could not find Chrome` ile düşüyor. Paketin içine koymak da çözüm değil;
 * açılmış tam Chrome ~450 MB ve Vercel'in fonksiyon sınırı 250 MB.
 *
 * `@sparticuz/chromium` tam olarak bu problem için var: brotli sıkıştırılmış
 * (~50 MB) bir Chromium'u `executablePath()` çağrıldığında `/tmp`'ye açıyor.
 *
 * ─── SICAK TARAYICI / SEMAFOR / IDLE TIMER TAŞINMADI ───
 *
 * `local.ts`teki o makinenin tamamı "uzun ömürlü tek bir Node süreci"
 * varsayımına dayanıyor: launch maliyetini (~1-2 sn, ~150 MB) istekler
 * arasında amorti etmek ve küçük bir VPS'i OOM'dan korumak. Serverless'ta
 * ikisi de geçersiz — her invocation ayrı bir sandbox, `PDF_MAX_CONCURRENCY`
 * süreç-içi bir sayaç olduğu için sistem geneli kapasiteyi ölçmüyor ve donmuş
 * bir instance'ta `unref`li idle timer'a güvenilmez. Yatay ölçeklenen 10 istek
 * = 10 instance = 10 Chromium; hiçbiri diğerini görmez.
 *
 * O yüzden burada model dürüstçe basit: İSTEK BAŞINA AÇ, İSTEK BİTİNCE KAPAT.
 * Bedeli PDF başına ~3-5 sn soğuk başlangıç. Kabul edilebilir, çünkü PDF
 * sözleşme başına genellikle BİR kez üretiliyor ve ödenmiş bir sözleşmede
 * render patlarsa kullanıcı hiçbir şey kaybetmeden tekrar dener.
 *
 * ─── ALTBİLGİ FONTU: PAKETİN KENDİSİ ÇÖZÜYOR ───
 *
 * Belgenin kendisi kendi kendine yetiyor (fontlar base64 `data:` URL,
 * `fonts.ts`). Ama `buildContractFooterTemplate()` Puppeteer tarafından
 * sayfanın DIŞINDA render ediliyor ve gömülü `@fontsource` yüzlerini ALMIYOR —
 * host'un `sans-serif`ine düşüyor. Lambda imajında hiç font yüzü yok,
 * dolayısıyla altbilgi metni (bugün yalnızca "1 / 3" sayfa numarası)
 * kutucuklara dönerdi.
 *
 * `@sparticuz/chromium` bunu kendi içinde kapatıyor: `bin/fonts.tar.br` ile
 * OPEN SANS geliyor ve Open Sans Latin Extended-A'yı, yani `ş ğ ı İ ö ü ç`yi
 * tam kapsıyor. Ağdan font indirmeye gerek YOK — ve indirmek istenmezdi:
 * çalışma anında üçüncü taraf bir CDN'e bağımlılık, ödenmiş bir PDF'i bir ağ
 * hatasına açık hale getirirdi.
 *
 * NOT: paketin eski sürümlerindeki `chromium.font(url)` API'si 152'de YOK
 * (bkz. build/index.d.ts — yalnızca `args`, `graphics`, `executablePath`).
 * Ek font gerekirse yol, `fonts.conf`un taradığı dizinlerden biri:
 * `/var/task/fonts` (Vercel'de fonksiyon kökü) ya da `/tmp/fonts`.
 */

const DEFAULT_RENDER_TIMEOUT_MS = 30_000;
/** Tarayıcının açılması için verilen süre; render timeout'undan bağımsız. */
const LAUNCH_TIMEOUT_MS = 45_000;

/**
 * WebGL kapalı. Bu bir performans ayarı değil, GEREKSİZ İŞİN İPTALİ: açıkken
 * paket `swiftshader.tar.br`yi de `/tmp`'ye açıyor (~2 MB brotli, açılmış hali
 * çok daha büyük) ve yazılımsal GPU yığınını kuruyor. Bu belgede tek bir canvas
 * ya da WebGL bağlamı yok — metin, çizgi ve arka plan rengi var. Soğuk
 * başlangıçtan doğrudan kazanç.
 *
 * Modül seviyesinde: `executablePath()` çağrılmadan ÖNCE set edilmeli.
 */
chromium.setGraphicsMode = false;

function intEnv(name: string, fallback: number, min: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const value = Number.parseInt(raw, 10);
  return Number.isFinite(value) && value >= min ? value : fallback;
}

function classify(error: unknown): PdfRenderError {
  const message = error instanceof Error ? error.message : String(error ?? "");

  if (/timeout|timed out/i.test(message)) {
    return new PdfRenderError("timeout", message, { cause: error });
  }
  return new PdfRenderError("render", message, { cause: error });
}

async function render(req: PdfRenderRequest): Promise<PdfRenderResult> {
  const timeoutMs = intEnv("PDF_RENDER_TIMEOUT_MS", DEFAULT_RENDER_TIMEOUT_MS, 1);
  const startedAt = Date.now();

  let browser;
  try {
    browser = await puppeteer.launch({
      // `chromium.args` Lambda için hazır geliyor: --no-sandbox,
      // --disable-dev-shm-usage, --single-process vb. Elle eklemeye gerek yok
      // ve eklemek iki kaynağın ayrışması olurdu. `local.ts`teki
      // PDF_CHROMIUM_NO_SANDBOX kaçış kapağı burada anlamsız: Lambda'da
      // sandbox zaten hiç açılmıyor, --no-sandbox kalıcı olarak zorunlu.
      args: chromium.args,
      executablePath: await chromium.executablePath(),
      headless: true,
      timeout: LAUNCH_TIMEOUT_MS,
    });
  } catch (error) {
    throw new PdfRenderError("launch", "Chromium başlatılamadı (serverless)", { cause: error });
  }

  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(timeoutMs);

    // `local.ts` ile birebir aynı gerekçe: belge kendi kendine yetiyor, yani
    // dışarı çıkacak bir istek OLMAMALI. Bu satır o "olmamalı"yı garantiye
    // çeviriyor — sözleşme metnine bir gün kaçacak bir `<img src="http://...">`
    // render sırasında SUNUCUDAN istek yaptıramaz.
    await page.setRequestInterception(true);
    page.on("request", (request) => {
      const url = request.url();
      if (url.startsWith("data:") || url.startsWith("about:") || url.startsWith("blob:")) {
        void request.continue();
      } else {
        void request.abort();
      }
    });

    await page.setContent(req.html, { waitUntil: "load", timeout: timeoutMs });

    const bytes = await page.pdf({
      format: req.format,
      printBackground: true,
      margin: req.margin,
      displayHeaderFooter: true,
      headerTemplate: "<div></div>",
      footerTemplate: req.footerTemplate,
      timeout: timeoutMs,
    });

    return {
      bytes: Buffer.from(bytes),
      provider: "serverless",
      durationMs: Date.now() - startedAt,
      // Her istek soğuk: sıcak havuz yok (dosya başlığına bkz.).
      coldStart: true,
    };
  } catch (error) {
    throw error instanceof PdfRenderError ? error : classify(error);
  } finally {
    // Sekme ayrıca kapatılmıyor: tarayıcının tamamı kapanıyor zaten.
    await browser.close().catch(() => {});
  }
}

export const serverlessPdfProvider: PdfProvider = { render };

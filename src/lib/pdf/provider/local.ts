import "server-only";

import puppeteer, { type Browser, type LaunchOptions } from "puppeteer";

import { PdfRenderError, type PdfProvider, type PdfRenderRequest, type PdfRenderResult } from "./types";

/**
 * Uygulamayla AYNI süreçte çalışan Chromium — "kendi sunucumuzda" seçeneğinin
 * en yalın hali. Eski `render.ts`ten tek ama belirleyici farkı: tarayıcı
 * istekler arasında AÇIK kalıyor.
 *
 * NEDEN SICAK TARAYICI: `puppeteer.launch()` istek başına ~1–2 sn ve ~150 MB.
 * İki eşzamanlı istek iki tam Chromium demekti; küçük bir VPS'te bu, OOM'un
 * doğrudan yolu ve OOM uçuştaki BÜTÜN render'ları birden düşürür. Artık istek
 * başına yalnızca bir SEKME açılıp kapanıyor, tarayıcı paylaşılıyor.
 *
 * ─── TEKİL DURUM NEDEN `globalThis`TE ───
 *
 * `next dev` her yeniden derlemede modülü tazeliyor. Tarayıcı modül seviyesinde
 * bir değişkende tutulsaydı her HMR turunda bir Chromium ağacı SIZARDI (bu
 * projede orphan süreçler zaten bilinen bir acı). Semafor sayacı da aynı
 * yerde duruyor: yalnızca tarayıcı taşınsaydı, HMR'den sonra sınır sıfırlanır
 * ama eski render'lar hâlâ sekme tutuyor olurdu.
 *
 * ─── SIGTERM/SIGINT DİNLEYİCİSİ BİLEREK YOK ───
 *
 * Node'da bu sinyallere listener eklemek VARSAYILAN SONLANDIRMAYI BASTIRIR;
 * `next dev`i Ctrl+C ile öldürmek çalışmaz hale gelirdi. Puppeteer zaten kendi
 * `exit` temizliğini kuruyor, yani süreç ölünce Chromium da ölüyor. Boşta
 * kalan tarayıcıyı `PDF_BROWSER_IDLE_MS` topluyor.
 */

const DEFAULT_MAX_CONCURRENCY = 2;
const DEFAULT_RENDER_TIMEOUT_MS = 30_000;
const DEFAULT_BROWSER_IDLE_MS = 300_000;
/** Tarayıcının açılması için verilen süre; render timeout'undan bağımsız. */
const LAUNCH_TIMEOUT_MS = 60_000;

function intEnv(name: string, fallback: number, min: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const value = Number.parseInt(raw, 10);
  return Number.isFinite(value) && value >= min ? value : fallback;
}

/**
 * `executablePath` BİLEREK verilmiyor: puppeteer kendi
 * `PUPPETEER_EXECUTABLE_PATH` / `PUPPETEER_CACHE_DIR` değişkenlerini zaten
 * okuyor (bkz. .env.example). İkinci bir isim uydurmak yalnızca iki kaynağın
 * birbirinden ayrışması demek olurdu.
 */
function launchOptions(): LaunchOptions {
  // `/dev/shm` küçük sunucularda 64 MB ve Chromium'un klasik çöküş sebebi;
  // bu bayrak paylaşılan belleği dosyaya taşır. Her zaman açık, zararsız.
  const args = ["--disable-dev-shm-usage"];

  // Kaçış kapağı: root altında çalışan bir sunucuda sandbox açılmıyor. Doğru
  // çözüm root OLMAYAN bir kullanıcı; bu yüzden varsayılan kapalı ve
  // .env.example içinde boş bırakılıyor.
  if (process.env.PDF_CHROMIUM_NO_SANDBOX?.trim()) {
    args.push("--no-sandbox", "--disable-setuid-sandbox");
  }

  return { headless: true, args, timeout: LAUNCH_TIMEOUT_MS };
}

type Waiter = { resolve: () => void; reject: (error: unknown) => void; timer: ReturnType<typeof setTimeout> };

type LocalState = {
  browser: Promise<Browser> | null;
  idleTimer: ReturnType<typeof setTimeout> | null;
  active: number;
  waiters: Waiter[];
};

const STATE_KEY = Symbol.for("sozlesmeai.pdf.local");

function state(): LocalState {
  const store = globalThis as unknown as Record<symbol, LocalState | undefined>;
  const existing = store[STATE_KEY];
  if (existing) return existing;
  const created: LocalState = { browser: null, idleTimer: null, active: 0, waiters: [] };
  store[STATE_KEY] = created;
  return created;
}

/**
 * Semafor. `resolve()` çağrıldığı an SLOT ZATEN SENİNDİR — `release()` sırada
 * bekleyen varsa `active`i düşürmeyip slotu doğrudan devrediyor, böylece iki
 * adım arasında sınırın üstüne çıkılabilecek bir aralık kalmıyor.
 */
async function acquire(limit: number, timeoutMs: number): Promise<void> {
  const s = state();
  if (s.active < limit) {
    s.active += 1;
    return;
  }

  return new Promise<void>((resolve, reject) => {
    const waiter: Waiter = {
      resolve,
      reject,
      timer: setTimeout(() => {
        const index = s.waiters.indexOf(waiter);
        if (index >= 0) s.waiters.splice(index, 1);
        reject(
          new PdfRenderError(
            "busy",
            `PDF kuyruğu ${timeoutMs} ms içinde açılmadı (PDF_MAX_CONCURRENCY=${limit})`,
          ),
        );
      }, timeoutMs),
    };
    s.waiters.push(waiter);
  });
}

function release(): void {
  const s = state();
  const next = s.waiters.shift();
  if (next) {
    clearTimeout(next.timer);
    next.resolve();
    return;
  }
  s.active = Math.max(0, s.active - 1);
}

/** Boştaki tarayıcıyı kapatır. Timer `unref` edilir, yoksa süreç sırf bunun için açık kalır. */
function scheduleIdleClose(idleMs: number): void {
  const s = state();
  if (s.idleTimer) {
    clearTimeout(s.idleTimer);
    s.idleTimer = null;
  }
  if (idleMs <= 0) return;

  const timer = setTimeout(() => {
    const current = state();
    current.idleTimer = null;
    if (current.active > 0 || current.waiters.length > 0) return;
    const pending = current.browser;
    current.browser = null;
    void pending?.then((browser) => browser.close()).catch(() => {});
  }, idleMs);
  timer.unref?.();
  s.idleTimer = timer;
}

/** Ölmüş tarayıcıyı önbellekten düşürür; bir sonraki istek yenisini açar. */
function dropBrowser(): void {
  const s = state();
  const dead = s.browser;
  s.browser = null;
  void dead?.then((browser) => browser.close()).catch(() => {});
}

async function getBrowser(): Promise<{ browser: Browser; coldStart: boolean }> {
  const s = state();

  if (s.browser) {
    try {
      const existing = await s.browser;
      if (existing.connected) return { browser: existing, coldStart: false };
    } catch {
      // Önceki açılış başarısızdı; aşağıda yeniden denenir.
    }
    s.browser = null;
  }

  const launched = puppeteer.launch(launchOptions()).then((browser) => {
    // Chromium çökerse önbellek kendini temizlesin — aksi halde arıza KALICI
    // olurdu: her istek kapanmış bir tarayıcıya sekme açmaya çalışırdı.
    browser.once("disconnected", () => {
      if (state().browser === launched) state().browser = null;
    });
    return browser;
  });
  s.browser = launched;

  try {
    return { browser: await launched, coldStart: true };
  } catch (error) {
    // REDDEDİLMİŞ PROMISE ÖNBELLEKTE KALAMAZ: kalsaydı tek bir başarısız
    // açılış, süreç ömrü boyunca her isteği aynı hatayla düşürürdü.
    if (s.browser === launched) s.browser = null;
    throw new PdfRenderError("launch", "Chromium başlatılamadı", { cause: error });
  }
}

function classify(error: unknown): PdfRenderError {
  const message = error instanceof Error ? error.message : String(error ?? "");

  if (/target closed|protocol error|session closed|browser has disconnected|connection closed/i.test(message)) {
    dropBrowser();
    return new PdfRenderError("render", message, { cause: error });
  }
  if (/timeout|timed out/i.test(message)) {
    return new PdfRenderError("timeout", message, { cause: error });
  }
  return new PdfRenderError("render", message, { cause: error });
}

async function render(req: PdfRenderRequest): Promise<PdfRenderResult> {
  const limit = intEnv("PDF_MAX_CONCURRENCY", DEFAULT_MAX_CONCURRENCY, 1);
  const timeoutMs = intEnv("PDF_RENDER_TIMEOUT_MS", DEFAULT_RENDER_TIMEOUT_MS, 1);
  const idleMs = intEnv("PDF_BROWSER_IDLE_MS", DEFAULT_BROWSER_IDLE_MS, 0);
  const startedAt = Date.now();

  await acquire(limit, timeoutMs);
  try {
    const { browser, coldStart } = await getBrowser();
    const page = await browser.newPage();
    try {
      page.setDefaultTimeout(timeoutMs);

      // Belge kendi kendine yetiyor (fontlar base64 `data:` URL) ve metnin
      // tamamı `escapeHtml`ten geçiyor, yani dışarı çıkacak bir istek zaten
      // OLMAMALI. Bu satır o "olmamalı"yı garantiye çeviriyor: sözleşme
      // metnine bir gün kaçacak bir `<img src="http://...">`, render sırasında
      // SUNUCUDAN istek yaptıramaz.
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
        provider: "local",
        durationMs: Date.now() - startedAt,
        coldStart,
      };
    } finally {
      await page.close().catch(() => {});
    }
  } catch (error) {
    throw error instanceof PdfRenderError ? error : classify(error);
  } finally {
    release();
    scheduleIdleClose(idleMs);
  }
}

export const localPdfProvider: PdfProvider = { render };

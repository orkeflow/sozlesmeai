import "server-only";

import type { PdfProvider, PdfProviderName } from "./types";

export { PdfRenderError } from "./types";
export type { PdfProvider, PdfProviderName, PdfRenderErrorKind, PdfRenderRequest, PdfRenderResult } from "./types";

/**
 * PDF render sağlayıcısının seçimi — `getLlmProvider` ile aynı doktrin, tek
 * farkla: burada GÖREV yok, çünkü tek bir iş var (HTML → PDF).
 *
 * İki uygulama var ve ikisi de AYNI ürünün farklı çalışma ortamları için:
 *   `local`      — Chromium uygulamayla aynı süreçte, sıcak tarayıcı havuzuyla.
 *                  `next dev` ve uzun ömürlü bir sunucu (VPS) için.
 *   `serverless` — `@sparticuz/chromium`, istek başına aç-kapat. Vercel/Lambda.
 *
 * ─── YÜKLEME NEDEN TEMBEL ───
 *
 * Eskiden `local` statik import ediliyordu. Vercel'e çıkarken bu tek satır
 * ölümcül hale geldi: statik import, `puppeteer` (tam paket) ağacını ÜRETİM
 * PAKETİNE sokuyor ve o paket tek başına 250 MB'lık fonksiyon sınırını
 * zorluyor — üstelik `PDF_PROVIDER=serverless` iken o kod hiç çalışmayacak
 * olmasına rağmen. `await import()` ile yalnızca SEÇİLEN sağlayıcı yükleniyor,
 * yani `puppeteer` üretim paketine hiç girmiyor (zaten artık devDependency).
 *
 * Bedeli: `getPdfProvider()` artık `async`. Tek çağıranı `render.ts` ve o
 * zaten `async` — imza değişikliğinin başka bir yere yansıması yok.
 *
 * YEDEKLEME (withFallback muadili) YOK ve bu kasıtlı: LLM tarafında yedekleme,
 * İKİ AYRI HESABIN bakiyesi bittiğinde ürünün tamamen durmasını önlemek için
 * var. Render motorunun düşecek ikinci bir yeri yok; bir ortamda hangi
 * sağlayıcının doğru olduğu bir YAPILANDIRMA sorusu, bir çalışma zamanı
 * arızası değil.
 */

const LOADERS: Record<PdfProviderName, () => Promise<PdfProvider>> = {
  local: () => import("./local").then((m) => m.localPdfProvider),
  serverless: () => import("./serverless").then((m) => m.serverlessPdfProvider),
};

export async function getPdfProvider(): Promise<PdfProvider> {
  const raw = process.env.PDF_PROVIDER?.trim().toLowerCase() || "local";
  const load = LOADERS[raw as PdfProviderName];

  // Bilinmeyen değer sessizce varsayılana DÜŞMEZ: yanlış yapılandırma erken ve
  // açık şekilde patlar (bkz. ai/provider/index.ts, aynı kural).
  if (!load) {
    throw new Error(`unknown PDF provider: "${raw}" (beklenen: "local" | "serverless")`);
  }
  return load();
}

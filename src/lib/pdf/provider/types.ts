import "server-only";

/**
 * Sağlayıcı-nötr PDF render tipleri — `src/lib/ai/provider/types.ts`in muadili.
 *
 * DİKİŞ NEDEN "HTML → PDF", "sections → PDF" DEĞİL: `buildContractHtml()`
 * next-intl'e (`getTranslations`) bağlı ve uygulamanın içinde kalmak zorunda;
 * ayrı bir render servisine (ileride `remote`) gönderilecek şey de zaten HTML
 * olurdu. Sağlayıcı bu yüzden belgeden değil, yalnızca hazır HTML'den haberdar.
 *
 * A4 ölçüleri ve kenar boşlukları BURADA sabitlenmiyor: değerler `render.ts`te
 * duruyor ve istekle birlikte geçiyor (bkz. oradaki "margin body padding'inden
 * değil `page.pdf`'ten gelir" notu).
 */

/**
 * `local`      — uygulamayla aynı süreçte Chromium, sıcak tarayıcı havuzu.
 *                Uzun ömürlü bir Node süreci varsayar (VPS, `next dev`).
 * `serverless` — `@sparticuz/chromium`, istek başına aç-kapat. Vercel/Lambda.
 */
export type PdfProviderName = "local" | "serverless";

export interface PdfRenderRequest {
  /** Kendi kendine yeten belge: fontlar base64 `data:` URL, dış kaynak YOK. */
  html: string;
  /** Puppeteer'ın `pageNumber`/`totalPages` span'larını taşıyan altbilgi. */
  footerTemplate: string;
  format: "a4";
  margin: { top: string; bottom: string; left: string; right: string };
}

export interface PdfRenderResult {
  bytes: Buffer;
  /**
   * Kimlik ÇAĞRIDAN taşınır, sonradan env'den türetilmez — `LlmUsage`in
   * sağlayıcı/model alanlarıyla aynı kural. Bir gün ikinci bir sağlayıcı
   * eklenirse, hangisinin hizmet ettiği ölçümde doğru kalır.
   */
  provider: PdfProviderName;
  durationMs: number;
  /** Tarayıcı bu çağrıda mı açıldı — sıcak havuzun çalıştığının kanıtı. */
  coldStart: boolean;
}

export interface PdfProvider {
  render(req: PdfRenderRequest): Promise<PdfRenderResult>;
}

/**
 * `launch` / `busy` = kapasite ya da kurulum boşluğu (rota 503 döner),
 * `timeout` / `render` = işin kendisi patladı (500).
 */
export type PdfRenderErrorKind = "launch" | "busy" | "timeout" | "render";

export class PdfRenderError extends Error {
  readonly kind: PdfRenderErrorKind;

  constructor(kind: PdfRenderErrorKind, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "PdfRenderError";
    this.kind = kind;
  }
}

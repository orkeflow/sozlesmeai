import "server-only";

import { localPdfProvider } from "./local";
import type { PdfProvider, PdfProviderName } from "./types";

export { PdfRenderError } from "./types";
export type { PdfProvider, PdfProviderName, PdfRenderErrorKind, PdfRenderRequest, PdfRenderResult } from "./types";

/**
 * PDF render sağlayıcısının seçimi — `getLlmProvider` ile aynı doktrin, tek
 * farkla: burada GÖREV yok, çünkü tek bir iş var (HTML → PDF).
 *
 * Bugün tek uygulama `local`: Chromium uygulamayla aynı süreçte, sıcak bir
 * tarayıcı havuzuyla. Arayüz ileride ayrı bir render servisi (`remote`)
 * eklenebilsin diye var — ama o servis BUGÜN YAZILMIYOR; yazılmamış bir
 * seçeneği env'de duyurmak, bu repoda silinen türden bir taslaktır.
 *
 * YEDEKLEME (withFallback muadili) YOK ve bu kasıtlı: LLM tarafında yedekleme,
 * İKİ AYRI HESABIN bakiyesi bittiğinde ürünün tamamen durmasını önlemek için
 * var. Tek bir yerel render motorunun düşecek ikinci bir yeri yok; Chromium
 * çökerse `local` zaten kendi içinde yeni bir tarayıcı açıyor.
 */

const PROVIDERS: Record<PdfProviderName, PdfProvider> = {
  local: localPdfProvider,
};

export function getPdfProvider(): PdfProvider {
  const raw = process.env.PDF_PROVIDER?.trim().toLowerCase() || "local";
  const provider = PROVIDERS[raw as PdfProviderName];

  // Bilinmeyen değer sessizce varsayılana DÜŞMEZ: yanlış yapılandırma erken ve
  // açık şekilde patlar (bkz. provider/index.ts, LLM tarafı).
  if (!provider) {
    throw new Error(`unknown PDF provider: "${raw}" (beklenen: "local")`);
  }
  return provider;
}

import "server-only";

/**
 * Paddle yapılandırması (2026-09-30). Beş değişkenin varlığı ve sandbox/canlı
 * önek tutarlılığı uygulama AÇILIRKEN doğrulanır (`env-check.ts`, 2026-10-01:
 * eksik/karışık env'de dev/build/start başlamaz). Buradaki okuma çağrı anında
 * ve ikinci bir güvence: yine de eksikse rota 503 döner.
 *
 * SDK KULLANILMIYOR. Sunucu tarafı iki iş yapıyor — bir işlem (transaction)
 * oluşturmak ve webhook imzasını doğrulamak; ikisi de birkaç satır `fetch` ve
 * `crypto`. İstemci tarafı Paddle.js'i Paddle'ın kendi CDN'inden yükler
 * (bkz. client.ts).
 *
 * Tek `NEXT_PUBLIC_*` değer client-side token (`NEXT_PUBLIC_PADDLE_CLIENT_TOKEN`):
 * gizli değil, Paddle.js'in kendisi tarayıcıda kullanıyor. BUILD ANINDA
 * istemci paketine gömülür — Vercel'de build'den ÖNCE tanımlı olmalı. Ortam
 * (`PADDLE_ENV`) checkout rotasının yanıtında gider. `PADDLE_API_KEY` ve
 * `PADDLE_WEBHOOK_SECRET` yalnızca bu (server-only) modülde okunur; hiçbiri
 * `NEXT_PUBLIC_` ile başlamamalı.
 */

/** Yapılandırma eksik. Rotalar bunu 503'e çevirir — kod hatası değil, kurulum eksiği. */
export class PaddleConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaddleConfigError";
  }
}

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new PaddleConfigError(`${name} tanımlı değil`);
  return value;
}

export type PaddleEnvironment = "sandbox" | "production";

/**
 * `PADDLE_ENV` birebir `sandbox` ya da `production` olmalı; varsayılan YOK
 * (2026-10-01). Sessiz bir varsayılan, sandbox ve canlı anahtarların
 * karışmasını gizlerdi.
 */
export function paddleEnvironment(): PaddleEnvironment {
  const value = process.env.PADDLE_ENV?.trim();
  if (value === "sandbox" || value === "production") return value;
  throw new PaddleConfigError("PADDLE_ENV sandbox ya da production olmalı");
}

export function paddleApiBaseUrl(): string {
  return paddleEnvironment() === "production" ? "https://api.paddle.com" : "https://sandbox-api.paddle.com";
}

/** Sunucu API anahtarı — işlem oluşturmak için. */
export function paddleApiKey(): string {
  return required("PADDLE_API_KEY");
}

/** Webhook imzası için — API anahtarından FARKLI bir sır (bildirim hedefinin anahtarı). */
export function paddleWebhookSecret(): string {
  return required("PADDLE_WEBHOOK_SECRET");
}

/**
 * Paddle.js'in client-side token'ı. İstemci onu kendi paketinden okur (bkz.
 * client.ts); sunucu yalnızca "checkout yapılandırılmış mı" sorusu için okur.
 */
export function paddleClientToken(): string {
  return required("NEXT_PUBLIC_PADDLE_CLIENT_TOKEN");
}

/**
 * SATILAN TEK ÜRÜN: bir sözleşmenin ilk PDF'i. FİYAT BURADA YOK — tutar ve
 * para birimi Paddle panelindeki fiyatın üstünde. Ekrandaki etiket
 * `messages/*.json → pricing.tier.price`; ikisi elle eşitleniyor.
 *
 * Webhook, ödemeyi bu kimlikle doğrular: işlemin kalemlerinde bu fiyat yoksa
 * ödeme sözleşmeye yazılmaz (metadata'ya güvenilmez).
 */
export function paddlePriceId(): string {
  return required("PADDLE_PRICE_ID_PDF");
}

/** Checkout'un ihtiyaç duyduğu her şey tanımlı mı — ekranda erken karar için. */
export function paddleCheckoutConfigured(): boolean {
  try {
    paddleEnvironment();
    paddleApiKey();
    paddleClientToken();
    paddlePriceId();
    return true;
  } catch (error) {
    if (error instanceof PaddleConfigError) return false;
    throw error;
  }
}

/**
 * Ödeme adımındaki fiyat önizlemesi için sunucuda okunup istemci bileşenine
 * PROP olarak geçirilen iki değer. Kimlik (`PADDLE_PRICE_ID_PDF`) gizli
 * değil — Paddle zaten checkout ekranında aynı kimliği gösterir — ama yine de
 * `NEXT_PUBLIC_` yapılmıyor: tek kopya burada kalsın diye render anında
 * okunup o sayfanın HTML'ine geçiyor, build'e gömülmüyor.
 */
export function pdfPricingContext(): { priceId: string; environment: PaddleEnvironment } | null {
  try {
    return { priceId: paddlePriceId(), environment: paddleEnvironment() };
  } catch (error) {
    if (error instanceof PaddleConfigError) return null;
    throw error;
  }
}

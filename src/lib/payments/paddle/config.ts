import "server-only";

/**
 * Paddle yapılandırması (2026-09-30). Hiçbir değer MODÜL IMPORT'unda okunmaz,
 * yalnızca çağrıda: anahtarlar yokken uygulama açılabilmeli, yalnızca ödeme
 * adımı "şu an kullanılamıyor" demeli.
 *
 * SDK KULLANILMIYOR. Sunucu tarafı iki iş yapıyor — bir işlem (transaction)
 * oluşturmak ve webhook imzasını doğrulamak; ikisi de birkaç satır `fetch` ve
 * `crypto`. İstemci tarafı Paddle.js'i Paddle'ın kendi CDN'inden yükler
 * (bkz. client.ts).
 *
 * `NEXT_PUBLIC_*` YOK: istemcinin ihtiyaç duyduğu iki değer (ortam ve
 * client-side token) checkout rotasının yanıtında gidiyor. Böylece hiçbiri
 * build'e gömülmüyor, hepsi çalışma anında okunuyor (Vercel env
 * değişikliğini yine de yalnızca yeni deployment'a uygular).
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
 * `production` YALNIZCA açıkça yazıldığında seçilir. Varsayılanın sandbox
 * olması bilinçli: yanlış yapılandırılmış bir ortamın sessizce GERÇEK para
 * tahsil etmesindense, test modunda kalıp hiç tahsil etmemesi yeğdir.
 */
export function paddleEnvironment(): PaddleEnvironment {
  return process.env.PADDLE_ENV?.trim() === "production" ? "production" : "sandbox";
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

/** Paddle.js'in client-side token'ı. Gizli değil; yine de yalnızca checkout yanıtında gider. */
export function paddleClientToken(): string {
  return required("PADDLE_CLIENT_TOKEN");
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
  return required("PADDLE_PRICE_ID");
}

/** Checkout'un ihtiyaç duyduğu her şey tanımlı mı — ekranda erken karar için. */
export function paddleCheckoutConfigured(): boolean {
  try {
    paddleApiKey();
    paddleClientToken();
    paddlePriceId();
    return true;
  } catch (error) {
    if (error instanceof PaddleConfigError) return false;
    throw error;
  }
}

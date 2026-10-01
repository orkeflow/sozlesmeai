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
    paddleApiKey();
    paddleClientToken();
    paddlePriceId();
    return true;
  } catch (error) {
    if (error instanceof PaddleConfigError) return false;
    throw error;
  }
}

import "server-only";

/**
 * Lemon Squeezy yapılandırması (2026-10-09). Dört değişkenin "hepsi ya da
 * hiçbiri" tutarlılığı uygulama AÇILIRKEN doğrulanır (`env-check.ts`).
 * Buradaki okuma çağrı anında ve ikinci bir güvence: eksikse rota 503 döner.
 *
 * SDK KULLANILMIYOR. Sunucu iki iş yapıyor — bir checkout oluşturmak ve
 * webhook imzasını doğrulamak; ikisi de birkaç satır `fetch` ve `crypto`.
 * İstemci tarafında Lemon.js YOK: kullanıcı Lemon Squeezy'nin barındırdığı
 * ödeme sayfasına yönlenir ve `redirect_url` ile geri döner — üçüncü taraf
 * betik yüklenmez.
 *
 * HİÇBİR DEĞER `NEXT_PUBLIC_` DEĞİL: hepsi yalnızca bu (server-only) modülde
 * okunur.
 */

/** Yapılandırma eksik. Rotalar bunu 503'e çevirir — kod hatası değil, kurulum eksiği. */
export class LemonSqueezyConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LemonSqueezyConfigError";
  }
}

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new LemonSqueezyConfigError(`${name} tanımlı değil`);
  return value;
}

export const LEMONSQUEEZY_API_BASE_URL = "https://api.lemonsqueezy.com/v1";

/** Sunucu API anahtarı — checkout oluşturmak için. Lemon Squeezy > Settings > API. */
export function lemonSqueezyApiKey(): string {
  return required("LEMONSQUEEZY_API_KEY");
}

/** Mağaza kimliği (sayı) — checkout'un `store` ilişkisi. */
export function lemonSqueezyStoreId(): string {
  return required("LEMONSQUEEZY_STORE_ID");
}

/**
 * SATILAN TEK ÜRÜN: bir sözleşmenin ilk PDF'i. FİYAT BURADA YOK — tutar ve
 * para birimi Lemon Squeezy panelindeki varyantın üstünde ve
 * `PRICE_PDF_TRY` (299 TRY, KDV dahil) ile birebir aynı olmalı.
 *
 * Webhook, ödemeyi bu kimlikle doğrular: siparişin kalemi bu varyant değilse
 * ödeme sözleşmeye yazılmaz.
 */
export function lemonSqueezyVariantId(): string {
  return required("LEMONSQUEEZY_VARIANT_ID");
}

/** Webhook imzası için — API anahtarından FARKLI, webhook'u oluştururken girilen sır. */
export function lemonSqueezyWebhookSecret(): string {
  return required("LEMONSQUEEZY_WEBHOOK_SECRET");
}

/** Checkout'un ihtiyaç duyduğu her şey tanımlı mı — ekranda erken karar için. */
export function lemonSqueezyCheckoutConfigured(): boolean {
  try {
    lemonSqueezyApiKey();
    lemonSqueezyStoreId();
    lemonSqueezyVariantId();
    return true;
  } catch (error) {
    if (error instanceof LemonSqueezyConfigError) return false;
    throw error;
  }
}

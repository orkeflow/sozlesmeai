import "server-only";

import { PRICE_SUBSCRIPTION_FIRST_MONTH_TRY, PRICE_SUBSCRIPTION_MONTHLY_TRY } from "@/lib/billing/price";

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
 * SÖZLEŞME HAKKI varyantı (2026-10-14; önceden "bir sözleşmenin ilk PDF'i").
 * Adetle satılır (`checkout_data.variant_quantities`). FİYAT BURADA YOK —
 * tutar ve para birimi Lemon Squeezy panelindeki varyantın üstünde ve
 * `PRICE_PDF_TRY` (TRY, KDV dahil) ile birebir aynı olmalı.
 *
 * Webhook, ödemeyi bu kimlikle doğrular: siparişin kalemi bu varyant değilse
 * hak yazılmaz. Geçişten önce açılmış tek sözleşme checkout'ları da bu
 * varyanttır (custom_data biçimleri farklı; bkz. webhook.ts).
 */
export function lemonSqueezyVariantId(): string {
  return required("LEMONSQUEEZY_VARIANT_ID");
}

function optional(name: string): string | null {
  return process.env[name]?.trim() || null;
}

/**
 * Aylık Sınırsız abonelik varyantı (2026-10-14). İSTEĞE BAĞLI: tanımlı
 * değilse abonelik satılmaz ve hiçbir yerde gösterilmez. Varyantın fiyatı
 * standart aylık ücrettir (`PRICE_SUBSCRIPTION_MONTHLY_TRY`); süresi belirsiz,
 * aylık faturalanan bir abonelik olarak kurulur (Abonelik Sözleşmeleri Yön.
 * m. 13/1: belirli süreli sözleşme kendiliğinden uzatılamaz).
 */
export function lemonSqueezySubscriptionVariantId(): string | null {
  return optional("LEMONSQUEEZY_SUBSCRIPTION_VARIANT_ID");
}

/**
 * İlk ay indirim kodu — Lemon Squeezy'de `duration: once` (yalnızca ilk
 * ödemeye uygulanır). `custom_price` BİLEREK kullanılmıyor: o, her yenilemeyi
 * de düşürür. Tanımlıysa checkout'a `discount_code` olarak önceden doldurulur.
 */
export function lemonSqueezyFirstMonthDiscountCode(): string | null {
  return optional("LEMONSQUEEZY_FIRST_MONTH_DISCOUNT_CODE");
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

/**
 * Abonelik SATILABİLİR mi: checkout yapılandırılmış, abonelik varyantı var,
 * aylık fiyat belirlenmiş ve ilk ay fiyatıyla indirim kodu birlikte
 * (ikisi de var ya da ikisi de yok). Biri eksikse abonelik kartı gösterilmez.
 */
export function lemonSqueezySubscriptionConfigured(): boolean {
  if (!lemonSqueezyCheckoutConfigured() || !lemonSqueezySubscriptionVariantId()) return false;
  if (PRICE_SUBSCRIPTION_MONTHLY_TRY === null) return false;
  return (PRICE_SUBSCRIPTION_FIRST_MONTH_TRY === null) === (lemonSqueezyFirstMonthDiscountCode() === null);
}

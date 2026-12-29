/**
 * Müşteri fiyatlarının TEK yeri — TRY, KDV dahil.
 *
 * Fiyat kartları (`pricing.*`), /billing sayfası, PDF adımı ve yapısal veri
 * (JSON-LD) bu sabitlerden okur; mesaj dosyalarına ve yasal sayfalara rakam
 * yazılmaz. Ödeme sağlayıcısındaki (Lemon Squeezy) varyant fiyatları da
 * bunlarla birebir aynı olmalıdır — `npm run check:payments` karşılaştırır.
 *
 * ÜSTÜ ÇİZİLİ "ESKİ FİYAT" YOK (sahibin kararı 2026-10-14; Ticari Reklam ve
 * Haksız Ticari Uygulamalar Yön. m. 14/3, 01.08.2026'dan beri: hizmette eski
 * fiyat, indirimden hemen önce gerçekten uygulanan fiyattır ve kampanyanın
 * tarihleri yazılır). Fiyat her zaman KDV dahil gösterilir (m. 13/2).
 *
 * Token/LLM maliyet fiyatları buraya değil `rates.ts`e aittir.
 */

/**
 * Bir sözleşme hakkının fiyatı (sahibin kararı 2026-10-14: adet ne olursa
 * olsun sabit). Bir hak, bir sözleşmenin ilk PDF'inde düşer. Lemon
 * Squeezy'deki hak varyantı (`LEMONSQUEEZY_VARIANT_ID`) bu fiyattır ve adetle
 * satılır: toplam = adet × bu fiyat.
 */
export const PRICE_PDF_TRY = 299;

/** Adet seçicideki hızlı seçim düğmeleri. */
export const RIGHTS_QUICK_PICKS = [1, 5, 10, 20] as const;

/**
 * Bir siparişte alınabilecek en çok hak. Veritabanındaki CHECK
 * (`contract_right_purchases.quantity between 1 and 100`, 20261015120000) ile
 * aynı olmalı — biri değişirse öbürü de.
 */
export const RIGHTS_MAX_PER_ORDER = 100;

/**
 * Aylık Sınırsız aboneliğin standart aylık ücreti ve ilk ay fiyatı.
 *
 * 2026-10-16: sahibin araştırmaya dayalı fiyat belirleme talebiyle aylık
 * 999 TL, ilk ay 599 TL seçildi. Açılış koşulları: docs/billing.md.
 * SUBSCRIPTION_LAUNCH_READY 2026-10-17'de açıldı. İlk ay fiyatı
 * `null` kalırsa ilk ay indirimi yoktur. İlk ay indirimi yalnızca ilk ödemeye
 * uygulanan bir indirim kodudur (`duration: once`,
 * `LEMONSQUEEZY_FIRST_MONTH_DISCOUNT_CODE`) — varyant fiyatı her zaman
 * standart ücrettir.
 */
export const PRICE_SUBSCRIPTION_MONTHLY_TRY: number | null = 999;
export const PRICE_SUBSCRIPTION_FIRST_MONTH_TRY: number | null = 599;

/**
 * Açıldı 2026-10-17 (sahibin kararı: tam açılış); docs/billing.md. Açıkken
 * build, abonelik env'i eksikse başlamaz (`env-check.ts`).
 */
export const SUBSCRIPTION_LAUNCH_READY: boolean = true;

/** Abonelik gösterime hazır mı? Satış kapısı ayrıca sunucudaki env'i doğrular. */
export function subscriptionPriced(): boolean {
  return SUBSCRIPTION_LAUNCH_READY && PRICE_SUBSCRIPTION_MONTHLY_TRY !== null;
}

/** Seçilen adetin toplamı (TRY, KDV dahil). */
export function rightsTotalTry(quantity: number): number {
  return quantity * PRICE_PDF_TRY;
}

/** Elle girilen adedi 1..RIGHTS_MAX_PER_ORDER aralığında bir tam sayıya indirir; geçersizse null. */
export function normalizeRightsQuantity(value: unknown): number | null {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value.trim()) : NaN;
  if (!Number.isInteger(n) || n < 1 || n > RIGHTS_MAX_PER_ORDER) return null;
  return n;
}

/**
 * Ekrandaki tutar: "1.495", "209,50". Mesajlara `{price}` olarak bu dize
 * gider (ICU'nun düz `{price}` argümanı sayıyı binlik ayırıcısız basar).
 * Yalnızca `tr` var; dil eklenirse locale buraya argüman olur.
 */
export function formatTry(value: number): string {
  return new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

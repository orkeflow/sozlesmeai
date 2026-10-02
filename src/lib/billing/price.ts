/**
 * Bir sözleşmenin ilk PDF'inin müşteri fiyatı — sitedeki TEK sabit fiyat.
 *
 * TRY, KDV dahil. Kart (`pricing.tier.price`) ve yapısal veri (JSON-LD) bu
 * sabitten okur; mesaj dosyalarına ve yasal sayfalara rakam yazılmaz.
 * Ödeme sağlayıcısında (Lemon Squeezy) açılacak ürünün fiyatı da bununla
 * birebir aynı olmalıdır (bkz. docs/open-items.md).
 *
 * Token/LLM maliyet fiyatları buraya değil `rates.ts`e aittir.
 */
export const PRICE_PDF_TRY = 299;

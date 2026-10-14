/**
 * Müşteri fiyatlarının TEK yeri — TRY, KDV dahil.
 *
 * Kartlar (`pricing.*`), Ayarlar'daki "Belgelerin" kartı, PDF adımı ve
 * yapısal veri (JSON-LD) bu sabitlerden okur; mesaj dosyalarına ve yasal
 * sayfalara rakam yazılmaz. Ödeme sağlayıcısındaki (Lemon Squeezy) her
 * varyantın fiyatı da bunlarla birebir aynı olmalıdır — `npm run
 * check:payments` karşılaştırır.
 *
 * Token/LLM maliyet fiyatları buraya değil `rates.ts`e aittir.
 */

/** Tek belge: bir sözleşmenin ilk PDF'i (PDF ekranından ödenir). */
export const PRICE_PDF_TRY = 299;

export type DocumentPackCode = "starter" | "pro";

/**
 * Belge paketleri (sahibin kararı 2026-10-14). Paket çalışma alanına
 * `documents` adet belge hakkı yazar; her sözleşmenin ilk PDF'inde bir belge
 * düşer. Haklar süresizdir. Adet webhook'ta buradan okunup paket satırına
 * ALIM ANINDA yazılır (`record_pack_purchase`): sonradan değişen bir adet ya da
 * fiyat satın alınmış paketi etkilemez. Veritabanında adetlerin kopyası yok.
 */
export const DOCUMENT_PACKS: readonly { code: DocumentPackCode; documents: number; priceTry: number }[] = [
  { code: "starter", documents: 5, priceTry: 1270 },
  { code: "pro", documents: 20, priceTry: 4190 },
] as const;

export function documentPack(code: DocumentPackCode) {
  const pack = DOCUMENT_PACKS.find((p) => p.code === code);
  if (!pack) throw new Error(`unknown pack ${code}`);
  return pack;
}

/** Belge başına fiyat, kuruşa yuvarlanmış (ör. 4190 / 20 = 209,5). */
export function perDocumentTry(pack: { documents: number; priceTry: number }): number {
  return Math.round((pack.priceTry / pack.documents) * 100) / 100;
}

/**
 * Ekrandaki tutar: "1.270", "209,50". Mesajlara `{price}` olarak bu dize
 * gider (ICU'nun düz `{price}` argümanı sayıyı binlik ayırıcısız basar).
 * Yalnızca `tr` var; dil eklenirse locale buraya argüman olur.
 */
export function formatTry(value: number): string {
  return new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

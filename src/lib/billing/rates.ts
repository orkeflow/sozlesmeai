/**
 * OPERATÖR SABİTLERİ — /admin finans grubunun GİDER tarafı.
 *
 * 2026-09-19'da silinmiş, 2026-09-26'da geri gelmiş bir dosya (`90ef49f`).
 * Silinirken taşıdığı `OPERATION_LIST_PRICE_USD` (reason → liste fiyatı)
 * BİLEREK geri gelmedi: repoda satış fiyatının bir kopyası yok. Gelir tarafı
 * 2026-09-30'da ödeme sağlayıcısıyla birlikte kalktı (bağlı sağlayıcı yok);
 * burada kalan tek şey LLM sağlayıcısının token fiyatı.
 *
 * Kod, tablo değil: rakamlar ürün kararıdır, kullanıcı verisi değil. Değiştirmek
 * bir deploy ister ve git geçmişinde görünür. `llm_usage` yalnızca HAM TOKEN
 * tuttuğu için bir fiyat değişikliği geçmişi yeniden hesaplanabilir kılar.
 */

export type ModelRate = {
  /** USD / 1.000.000 token */
  inputPerMTok: number;
  outputPerMTok: number;
  /** Cache'ten okunan girdi — normal girdinin 0.1 katı. */
  cachedInputPerMTok: number;
};

/**
 * Anahtarlar `llm_usage.model` ile birebir eşleşmeli, yani
 * `provider/anthropic.ts` → `ANTHROPIC_MODELS` ile. Senkronu koruyan şey
 * `getLlmProvider`ın env'den gelen model adını o allowlist'e karşı
 * doğrulaması: listede olmayan bir model çalışma zamanına hiç ulaşamaz. Yeni
 * bir model allowlist'e eklenip buraya yazılmazsa `costUsdOf` `null` döner ve
 * kart "fiyatı tanımsız model" der — sessizce ucuz göstermez.
 *
 * Fiyatlar 2026-09-26'da claude-api referansından yeniden doğrulandı:
 *   claude-opus-5   — $5.00 girdi / $0.50 cache okuma / $25 çıktı
 *   claude-sonnet-5 — $2.00 girdi / $0.20 cache okuma / $10 çıktı
 *
 * BİLİNEN SAPMA: `provider/anthropic.ts:toUsage()`
 * `cache_creation_input_tokens`'ı `inputTokens`'a katıyor, oysa cache YAZMA
 * normal girdinin ~1.25 katına fiyatlanır — `/turn` ve `/interview` her
 * sözleşmede cache yazdığı için maliyet sistematik olarak bir miktar EKSİK
 * hesaplanır. Kapatmak `llm_usage`'a dördüncü bir token kolonu demek
 * (CLAUDE.md "Open items").
 *
 * Tarihte kullanılmış bir model burada KALMALI: anahtarı silmek, o modele ait
 * satırları kapsayan her pencereyi kalıcı olarak "fiyatı tanımsız"a düşürür.
 */
export const MODEL_RATES: Record<string, ModelRate> = {
  "claude-opus-5": { inputPerMTok: 5, outputPerMTok: 25, cachedInputPerMTok: 0.5 },
  "claude-sonnet-5": { inputPerMTok: 2, outputPerMTok: 10, cachedInputPerMTok: 0.2 },
};

/** `admin_llm_usage_summary` RPC'sinin döndürdüğü satır, camelCase. */
export type TokenTotals = {
  model: string;
  inputTokens: number;
  outputTokens: number;
  cachedInputTokens: number;
};

/**
 * Toplam API maliyeti (USD) — fiyatı BİLİNMEYEN tek bir model bile varsa `null`.
 *
 * Kısmi toplam döndürmek daha "yardımsever" görünürdü ama yanıltıcı olurdu:
 * eksik bir gider kalemi raporu olduğundan kârlı gösterir. Ya hepsi ya hiçbiri.
 */
export function costUsdOf(rows: TokenTotals[]): number | null {
  let usd = 0;
  for (const row of rows) {
    const rate = MODEL_RATES[row.model];
    if (!rate) return null;
    usd +=
      (row.inputTokens / 1_000_000) * rate.inputPerMTok +
      (row.outputTokens / 1_000_000) * rate.outputPerMTok +
      (row.cachedInputTokens / 1_000_000) * rate.cachedInputPerMTok;
  }
  return usd;
}

/** `MODEL_RATES` ve `costUsdOf`'un para birimi — kartın biçimlendirmesi için. */
export const COST_CURRENCY = "USD";

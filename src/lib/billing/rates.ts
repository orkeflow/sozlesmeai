/**
 * OPERATÖR SABİTLERİ — gelir/gider KPI'ının para tarafı.
 *
 * Bu dosya bilerek kod, tablo değil: rakamlar ürün kararıdır, kullanıcı verisi
 * değil. Değiştirmek bir deploy gerektirir ve git geçmişinde görünür — bir
 * maliyet raporunun dayandığı fiyatın sessizce değişmemesi için istenen budur.
 *
 * `llm_usage` tablosu yalnızca HAM TOKEN tutar, para tutmaz. Fiyat burada
 * durduğu için bir fiyat değişikliği geçmişi yeniden hesaplanabilir kılar;
 * parayı satıra yazsaydık geçmiş donardı.
 */

/**
 * 1 kredi = 1 sözleşme = 1 PDF (bkz. CLAUDE.md "Billing model").
 *
 * DİKKAT — ELLE SENKRON: aynı rakam `messages/{tr,en}.json` →
 * `pricing.payg.price` içinde "₺149" olarak da duruyor. 2026-09-13'ten beri
 * İKİ locale de aynı dizeyi taşıyor (önceden `en` ayrı bir dolar fiyatıydı ve
 * kurla birlikte ayrışmıştı), yani senkronlanacak yüzey küçüldü — ama
 * kaybolmadı. Biri sayı (hesap), diğeri yerelleştirilmiş görüntü metni;
 * next-intl mesajları statik JSON olduğu için tek kaynağa indirilemiyor.
 * Fiyat değişirse ÜÇÜ birden güncellenmeli.
 */
export const CREDIT_PRICE_TRY = 149;

/**
 * API faturaları USD gelir, KPI ₺ gösterir. Canlı kur BİLEREK çekilmez —
 * yeni bir dış bağımlılık ve yeni bir hata yüzeyi olurdu; sabit kur, bir
 * yönetim raporu için yeterli ve öngörülebilir.
 *
 * Bedeli: bu rakam ELLE eskir. 48.5 değeri 2026-09-11'de okundu (Trading
 * Economics). TL yılda ~%17 eridiği için kuru güncellememek maliyet raporunu
 * olduğundan ucuz gösterir — çeyrek başı gözden geçirilmeli.
 */
export const USD_TRY_RATE = { value: 48.5, isPlaceholder: false };

export type ModelRate = {
  /** USD / 1.000.000 token */
  inputPerMTok: number;
  outputPerMTok: number;
  /** Cache'ten okunan girdi — normal girdiden çok daha ucuz (her iki sağlayıcıda da olabilir). */
  cachedInputPerMTok: number;
  isPlaceholder: boolean;
};

/**
 * Anahtarlar `llm_usage.model` ile birebir eşleşmeli (OPENAI_MODEL / ANTHROPIC_MODEL).
 *
 * Fiyatlar 2026-09-13'te sağlayıcıların kendi fiyat sayfalarından okundu:
 *   gpt-5.1       — $1.25 girdi / $0.125 cache / $10 çıktı  (developers.openai.com/api/docs/pricing)
 *   claude-opus-5 — $5.00 girdi / $0.50 cache / $25 çıktı   (cache okuma = girdinin 0.1 katı)
 * Sağlayıcı fiyat değiştirdiğinde burası elle güncellenir; geçmiş pencereler
 * yeni fiyatla yeniden hesaplanır (dosya başlığındaki karar).
 *
 * BİLİNEN SAPMA (Anthropic yolu): `provider/anthropic.ts:toUsage()`
 * `cache_creation_input_tokens`'ı `inputTokens`'a katıyor, oysa cache YAZMA
 * normal girdinin ~1.25 katına fiyatlanır. Yani `/review` maliyeti bir miktar
 * EKSİK hesaplanır. Placeholder'ken görünmeyen, gerçek fiyat girilince
 * görünür hale gelen sınırlı ve kabul edilmiş bir sapma; kapatmak dördüncü
 * bir token kolonu demek (o dosyanın kendi yorumuna bkz.).
 *
 * Tarihte kullanılmış ama artık üretilmeyen bir model burada KALMALI:
 * `costTryOf()` bilinmeyen bir model gördüğünde `null` döner, yani anahtarı
 * silmek o modele ait satırları kapsayan her geçmiş pencereyi kalıcı olarak
 * "fiyat tanımlı değil"e düşürür. Groq dönemine ait `openai/gpt-oss-120b`
 * anahtarı 2026-09-13'te YALNIZCA `llm_usage` tablosu o tarihte tamamen boş
 * olduğu (hiç satır yazılmamıştı) doğrulandıktan sonra kaldırıldı.
 */
export const MODEL_RATES: Record<string, ModelRate> = {
  "gpt-5.1": {
    inputPerMTok: 1.25,
    outputPerMTok: 10,
    cachedInputPerMTok: 0.125,
    isPlaceholder: false,
  },
  "claude-opus-5": {
    inputPerMTok: 5,
    outputPerMTok: 25,
    cachedInputPerMTok: 0.5,
    isPlaceholder: false,
  },
};

/** `admin_llm_usage_summary` RPC'sinin döndürdüğü satır. */
export type TokenTotals = {
  provider: string;
  model: string;
  /**
   * `llm_usage.operation` — 20260914100000'den beri gruplamada. Fiyatlama
   * MODELE göre yapılıyor, yani `costTryOf` bu alanı kullanmıyor; alan,
   * "hangi yol ne kadar tutuyor" sorusunu cevaplayabilmek için var
   * (/review ile /draft aynı model üzerinde çalışıyor).
   */
  operation: string;
  calls: number;
  inputTokens: number;
  outputTokens: number;
  cachedInputTokens: number;
};

/**
 * Toplam API maliyeti (₺) — fiyatı BİLİNMEYEN tek bir model bile varsa `null`.
 *
 * Kısmi toplam döndürmek daha "yardımsever" görünürdü ama yanıltıcı olurdu:
 * eksik bir gider kalemi, raporu olduğundan kârlı gösterir. Ya hepsi ya hiçbiri.
 *
 * Fiyatlar girildiğinden beri (2026-09-13) bu `null`'ın tek tetikleyicisi
 * MODEL_RATES'te karşılığı olmayan bir modelin pencerede görünmesi — yani yeni
 * bir modele geçilip buraya fiyatı yazılmamış olması.
 */
export function costTryOf(rows: TokenTotals[]): number | null {
  if (USD_TRY_RATE.isPlaceholder) return null;

  let usd = 0;
  for (const row of rows) {
    const rate = MODEL_RATES[row.model];
    if (!rate || rate.isPlaceholder) return null;
    usd +=
      (row.inputTokens / 1_000_000) * rate.inputPerMTok +
      (row.outputTokens / 1_000_000) * rate.outputPerMTok +
      (row.cachedInputTokens / 1_000_000) * rate.cachedInputPerMTok;
  }
  return usd * USD_TRY_RATE.value;
}

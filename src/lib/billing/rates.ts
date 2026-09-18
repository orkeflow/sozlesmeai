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
 * `credit_ledger.reason` → o işlemin LİSTE FİYATI (USD).
 *
 * BU, `operation_costs.credits`İN İKİZİ DEĞİL ve olmamalı. Orada "kaç kredi
 * DÜŞER" var (bir migration'la değişen ürün politikası); burada "o hizmet kaç
 * dolara SATILDI" var. İkisi farklı sorular: krediler paketler hâlinde
 * iskontolu satılıyor (150'lik pakette kredi başına ~$0.67), yani
 * "kredi × sabit birim fiyat" ne tahsilatı ne de liste fiyatını doğru verir.
 *
 * Buradan çıkan rakam TAHAKKUK, tahsilat değil — /admin kartının etiketi de
 * bunu söylüyor ("tahakkuk eden hizmet bedeli"). Gerçek nakit Creem'de.
 *
 * Anahtarlar SİLİNMEZ: credit_ledger append-only, bir reason bir kez yazıldıysa
 * sonsuza kadar okunabilir olmalı (`KNOWN_REASON_KEYS`teki aynı kural).
 *
 * ELLE SENKRON, iki yüzey: (a) Creem panelindeki ürün fiyatları,
 * (b) `messages/{tr,en}.json` → `pricing.tiers.*.price`. Kod artık para birimi
 * TAŞIMIYOR (fiyat Creem ürününde yaşıyor), bu tablo yalnızca rapor içindir.
 */
export const OPERATION_LIST_PRICE_USD: Record<string, number> = {
  pdf_generate_ai: 9.99,
  pdf_generate_template: 2.99,
  /**
   * Tek fiyat dönemi (2026-09-10 → 2026-09-15): ₺149, o tarihte geçerli 48.5
   * kuruyla ≈ $3.07. Kur sabiti dosyadan KALKTI — tek kullanıldığı yer bu
   * dönüşümdü ve sonucu burada donduruldu. Canlıda bu reason'la yazılmış satır
   * yok (hiç PDF üretilmedi), ama anahtar yukarıdaki kural gereği duruyor.
   */
  pdf_generate: 3.07,
};

export type ModelRate = {
  /** USD / 1.000.000 token */
  inputPerMTok: number;
  outputPerMTok: number;
  /** Cache'ten okunan girdi — normal girdiden çok daha ucuz (her iki sağlayıcıda da olabilir). */
  cachedInputPerMTok: number;
  isPlaceholder: boolean;
};

/**
 * Anahtarlar `llm_usage.model` ile birebir eşleşmeli, yani
 * `provider/anthropic.ts` → `ANTHROPIC_MODELS` ile. Senkronu koruyan şey
 * `getLlmProvider`ın env'den gelen model adını o allowlist'e karşı
 * doğrulaması: fiyatı olmayan bir model çalışma zamanına hiç ulaşamaz.
 *
 * Fiyatlar sağlayıcının kendi fiyat sayfasından okundu (cache okuma her
 * ikisinde de girdinin 0.1 katı):
 *   claude-opus-5   — $5.00 girdi / $0.50 cache / $25 çıktı  (2026-09-13)
 *   claude-sonnet-5 — $2.00 girdi / $0.20 cache / $10 çıktı  (2026-09-18)
 * Sağlayıcı fiyat değiştirdiğinde burası elle güncellenir; geçmiş pencereler
 * yeni fiyatla yeniden hesaplanır (dosya başlığındaki karar).
 *
 * BİLİNEN SAPMA: `provider/anthropic.ts:toUsage()`
 * `cache_creation_input_tokens`'ı `inputTokens`'a katıyor, oysa cache YAZMA
 * normal girdinin ~1.25 katına fiyatlanır — yani maliyet bir miktar EKSİK
 * hesaplanır. 2026-09-18'e kadar teorikti (Anthropic'te çalışan iki yol da
 * `cacheable` göndermiyordu); OpenAI sökülüp `/turn` ile `/interview` de bu
 * tarafa geçince SİSTEMATİK hale geldi. Kapatmak `llm_usage`'a dördüncü bir
 * token kolonu demek (o dosyanın kendi yorumuna ve CLAUDE.md "Open items"a
 * bkz.).
 *
 * Tarihte kullanılmış ama artık üretilmeyen bir model burada KALMALI:
 * `costUsdOf()` bilinmeyen bir model gördüğünde `null` döner, yani anahtarı
 * silmek o modele ait satırları kapsayan her geçmiş pencereyi kalıcı olarak
 * "fiyat tanımlı değil"e düşürür. İki anahtar bu kuralın istisnası oldu ve
 * ikisi de YALNIZCA `llm_usage` tablosunun o an tamamen boş olduğu (hiç satır
 * yazılmamıştı) doğrulandıktan sonra kaldırıldı: Groq dönemine ait
 * `openai/gpt-oss-120b` 2026-09-13'te, OpenAI dönemine ait `gpt-5.1`
 * 2026-09-18'de.
 */
export const MODEL_RATES: Record<string, ModelRate> = {
  "claude-opus-5": {
    inputPerMTok: 5,
    outputPerMTok: 25,
    cachedInputPerMTok: 0.5,
    isPlaceholder: false,
  },
  "claude-sonnet-5": {
    inputPerMTok: 2,
    outputPerMTok: 10,
    cachedInputPerMTok: 0.2,
    isPlaceholder: false,
  },
};

/** `admin_llm_usage_summary` RPC'sinin döndürdüğü satır. */
export type TokenTotals = {
  provider: string;
  model: string;
  /**
   * `llm_usage.operation` — 20260914100000'den beri gruplamada. Fiyatlama
   * MODELE göre yapılıyor, yani `costUsdOf` bu alanı kullanmıyor; alan,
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
 * Toplam API maliyeti (USD) — fiyatı BİLİNMEYEN tek bir model bile varsa `null`.
 *
 * 2026-09-15'e kadar ₺ dönerdi ve sonunda `USD_TRY_RATE` ile çarpardı. Gelir de
 * dolara geçince o çarpan gereksizleşti ve SİLİNDİ: gider zaten USD'ydi, artık
 * gelir de öyle. Bununla birlikte "kur elle eskiyor ve maliyeti olduğundan ucuz
 * gösteriyor" açık maddesi de kapandı.
 *
 * Kısmi toplam döndürmek daha "yardımsever" görünürdü ama yanıltıcı olurdu:
 * eksik bir gider kalemi, raporu olduğundan kârlı gösterir. Ya hepsi ya hiçbiri.
 *
 * Fiyatlar girildiğinden beri (2026-09-13) bu `null`'ın tek tetikleyicisi
 * MODEL_RATES'te karşılığı olmayan bir modelin pencerede görünmesi — yani yeni
 * bir modele geçilip buraya fiyatı yazılmamış olması.
 */
export function costUsdOf(rows: TokenTotals[]): number | null {
  let usd = 0;
  for (const row of rows) {
    const rate = MODEL_RATES[row.model];
    if (!rate || rate.isPlaceholder) return null;
    usd +=
      (row.inputTokens / 1_000_000) * rate.inputPerMTok +
      (row.outputTokens / 1_000_000) * rate.outputPerMTok +
      (row.cachedInputTokens / 1_000_000) * rate.cachedInputPerMTok;
  }
  return usd;
}

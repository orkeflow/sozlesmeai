import "server-only";

import { anthropicProvider } from "./anthropic";
import { withFallback } from "./fallback";
import { openaiProvider } from "./openai";
import type { LlmProvider } from "./types";

export type { LlmMessage, LlmProvider, LlmRequest, LlmResult, LlmSystemBlock, LlmToolCall, LlmToolDef, LlmToolResult, LlmUsage } from "./types";

/**
 * Sağlayıcı seçimi GÖREVE göre yapılır, tek bir küresel anahtara göre değil:
 * LLM yollarının işi birbirinden farklı ve farklı modellerde daha iyi sonuç
 * veriyor. Union bilerek `llm_usage.operation` ile aynı (bkz. usage.ts ve
 * 20260913190000_contract_interview_engine.sql'deki CHECK) — bu değişmez
 * `recordLlmUsage(usage, { operation: task })` çağrısını güvenli kılan şey.
 */
export type LlmTask = "turn" | "review" | "suggest" | "interview" | "draft";

type ProviderName = "openai" | "anthropic";

const PROVIDERS: Record<ProviderName, LlmProvider> = {
  openai: openaiProvider,
  anthropic: anthropicProvider,
};

/**
 * - `turn`    → uzun Türkçe metin üretimi, akış ve 4 tura kadar araç döngüsü.
 * - `review`  → tek çağrılık, şablonlu, deterministik denetim.
 * - `suggest` → tek çağrılık, ama ÜRETİM işi: belgeye girecek madde metni
 *   yazıyor, yani `turn` ile aynı cinsten. Ayrıca OpenAI adaptörü `forceTool`u
 *   gerçekten uyguluyor (Anthropic'te thinking açıkken zorlanamıyor), bu da
 *   tek araç çağrısını garanti altına alıyor.
 * - `interview` → GÖRÜŞME motoru: sözleşme başına ~12 kısa çağrı, her biri
 *   tek bir yapılandırılmış JSON döndürüyor (düzyazı YOK). Üç gerekçeyle
 *   OpenAI: (1) `forceTool` yalnızca orada uygulanıyor ve motorun tüm
 *   sözleşmesi "her turda aracı çağır"; (2) MTok başına $1.25/$10 vs
 *   $5/$25 — tur sayısı yüksek olduğu için 4× fark burada birikiyor;
 *   (3) konuşma döngüsünde gecikme doğrudan hissediliyor.
 * - `draft`  → TASLAK motoru: sözleşme başına TEK çağrı, ürünün ₺149'unun
 *   dayandığı asıl metin. Anthropic, çünkü tek çağrıda 4× fiyat amortize
 *   oluyor ve `thinking: adaptive` en uzun/en riskli üretimde işe yarıyor.
 *   `forceTool`un yok sayılması sorun değil — garanti `/review`'daki gibi
 *   prompt + `toolCalls[0]` kontrolünden geliyor.
 *
 * Dağılımın maliyet tarafında kasıtlı bir yan etkisi var: pahalı model
 * readiness eşiğinin ARKASINDA. Kredi PDF'te düştüğü için yarıda bırakılan
 * her görüşme saf zarar; ucuz modeli terk edilmenin yaşandığı yere, pahalı
 * modeli aşılması gereken bir eşiğin arkasına koymak bu zararı küçültüyor.
 */
const TASK_DEFAULTS: Record<LlmTask, ProviderName> = {
  turn: "openai",
  review: "anthropic",
  suggest: "openai",
  interview: "openai",
  draft: "anthropic",
};

const TASK_ENV: Record<LlmTask, string> = {
  turn: "LLM_PROVIDER_TURN",
  review: "LLM_PROVIDER_REVIEW",
  suggest: "LLM_PROVIDER_SUGGEST",
  interview: "LLM_PROVIDER_INTERVIEW",
  // Taslağın opus'ta kalmaya değip değmediği ancak gerçek maliyet verisiyle
  // anlaşılacak; bu, tek satırlık geri dönüş yolu.
  draft: "LLM_PROVIDER_DRAFT",
};

function read(name: string): string | undefined {
  return process.env[name]?.trim().toLowerCase() || undefined;
}

/**
 * Çözümleme sırası — ilk DOLU olan kazanır:
 *   1. `LLM_PROVIDER_TURN` / `LLM_PROVIDER_REVIEW` / `LLM_PROVIDER_SUGGEST`
 *      — göreve özel override
 *   2. `LLM_PROVIDER` — küresel override; tüm görevleri tek sağlayıcıya
 *      sabitler (tek bir API anahtarı varken gereken kaçış kapağı). Bu yüzden
 *      `.env.example`'da BOŞ bırakılır — dolu olsaydı görev dağılımı hiç
 *      devreye girmezdi.
 *   3. `TASK_DEFAULTS` — yukarıdaki tablo.
 *
 * Bilinmeyen bir değer sessizce varsayılana DÜŞMEZ — yanlış yapılandırmayı
 * erken ve açık şekilde patlatır.
 */
export function getLlmProvider(task: LlmTask): LlmProvider {
  const override = read(TASK_ENV[task]) ?? read("LLM_PROVIDER");
  const raw = override ?? TASK_DEFAULTS[task];
  const provider = PROVIDERS[raw as ProviderName];
  if (!provider) {
    throw new Error(`unknown LLM provider: "${raw}" (beklenen: "openai" | "anthropic")`);
  }

  /**
   * YEDEKLEME YALNIZCA VARSAYILAN DAĞILIMDA (spec §21).
   *
   * Açık bir ezme yazılmışsa devreye GİRMİYOR ve bu kasıtlı: `LLM_PROVIDER`in
   * var oluş sebebi "elde tek bir API anahtarı var" durumu (bkz. .env.example).
   * O durumda diğer sağlayıcıya düşmek anahtarsız bir çağrı yapıp hatayı
   * değiştirmekten başka bir işe yaramaz — ve asıl arızayı gizler.
   *
   * Telemetri kendiliğinden doğru kalıyor: `LlmUsage` sağlayıcı ve model adını
   * çağrının KENDİSİNDEN taşıyor, env'den tahmin etmiyor (bkz. types.ts), yani
   * devredilen çağrı `llm_usage`a gerçekten hizmet eden sağlayıcıyla yazılıyor.
   */
  if (override) return provider;

  const secondary = raw === "openai" ? anthropicProvider : openaiProvider;
  return withFallback(provider, secondary, task);
}

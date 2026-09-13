import "server-only";

import { anthropicProvider } from "./anthropic";
import { openaiProvider } from "./openai";
import type { LlmProvider } from "./types";

export type { LlmMessage, LlmProvider, LlmRequest, LlmResult, LlmSystemBlock, LlmToolCall, LlmToolDef, LlmToolResult, LlmUsage } from "./types";

/**
 * Sağlayıcı seçimi GÖREVE göre yapılır, tek bir küresel anahtara göre değil:
 * LLM yollarının işi birbirinden farklı ve farklı modellerde daha iyi sonuç
 * veriyor. Union bilerek `llm_usage.operation` ile aynı (bkz. usage.ts ve
 * 20260913140000_ai_suggestions.sql'deki CHECK).
 */
export type LlmTask = "turn" | "review" | "suggest";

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
 */
const TASK_DEFAULTS: Record<LlmTask, ProviderName> = {
  turn: "openai",
  review: "anthropic",
  suggest: "openai",
};

const TASK_ENV: Record<LlmTask, string> = {
  turn: "LLM_PROVIDER_TURN",
  review: "LLM_PROVIDER_REVIEW",
  suggest: "LLM_PROVIDER_SUGGEST",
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
  const raw = read(TASK_ENV[task]) ?? read("LLM_PROVIDER") ?? TASK_DEFAULTS[task];
  const provider = PROVIDERS[raw as ProviderName];
  if (!provider) {
    throw new Error(`unknown LLM provider: "${raw}" (beklenen: "openai" | "anthropic")`);
  }
  return provider;
}

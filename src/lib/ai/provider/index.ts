import "server-only";

import { anthropicProvider } from "./anthropic";
import { openaiProvider } from "./openai";
import type { LlmProvider } from "./types";

export type { LlmMessage, LlmProvider, LlmRequest, LlmResult, LlmSystemBlock, LlmToolCall, LlmToolDef, LlmToolResult, LlmUsage } from "./types";

/**
 * Sağlayıcı seçimi GÖREVE göre yapılır, tek bir küresel anahtara göre değil:
 * iki LLM yolunun işi birbirinden farklı ve farklı modellerde daha iyi sonuç
 * veriyor. Union bilerek `llm_usage.operation` ile aynı (bkz. usage.ts).
 */
export type LlmTask = "turn" | "review";

type ProviderName = "openai" | "anthropic";

const PROVIDERS: Record<ProviderName, LlmProvider> = {
  openai: openaiProvider,
  anthropic: anthropicProvider,
};

/**
 * - `turn`   → uzun Türkçe metin üretimi, akış ve 4 tura kadar araç döngüsü.
 * - `review` → tek çağrılık, şablonlu, deterministik denetim.
 */
const TASK_DEFAULTS: Record<LlmTask, ProviderName> = {
  turn: "openai",
  review: "anthropic",
};

const TASK_ENV: Record<LlmTask, string> = {
  turn: "LLM_PROVIDER_TURN",
  review: "LLM_PROVIDER_REVIEW",
};

function read(name: string): string | undefined {
  return process.env[name]?.trim().toLowerCase() || undefined;
}

/**
 * Çözümleme sırası — ilk DOLU olan kazanır:
 *   1. `LLM_PROVIDER_TURN` / `LLM_PROVIDER_REVIEW` — göreve özel override
 *   2. `LLM_PROVIDER` — küresel override; iki görevi birden tek sağlayıcıya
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

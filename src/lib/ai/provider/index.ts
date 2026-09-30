import "server-only";

import {
  createAnthropicProvider,
  isAnthropicModel,
  ANTHROPIC_MODELS,
  type AnthropicEffort,
  type AnthropicModel,
} from "./anthropic";
import type { LlmProvider } from "./types";

export type { LlmMessage, LlmProvider, LlmRequest, LlmResult, LlmSystemBlock, LlmToolCall, LlmToolDef, LlmToolResult, LlmUsage } from "./types";

/**
 * Tek sağlayıcı (Anthropic), ama GÖREVE GÖRE MODEL: LLM yollarının işi
 * birbirinden farklı ve aynı modelde çalışmaları için bir sebep yok. Union
 * bilerek `llm_usage.operation` ile aynı (bkz. usage.ts ve
 * 20260913190000_contract_interview_engine.sql'deki CHECK) — bu değişmez
 * `recordLlmUsage(usage, { operation: task })` çağrısını güvenli kılan şey.
 */
export type LlmTask = "turn" | "review" | "suggest" | "interview" | "draft";

type TaskModel = { model: AnthropicModel; effort: AnthropicEffort };

/**
 * - `turn`    → uzun Türkçe metin üretimi, akış ve 4 tura kadar araç döngüsü.
 * - `interview` → GÖRÜŞME motoru: sözleşme başına ~12 kısa çağrı, her biri tek
 *   bir yapılandırılmış JSON döndürüyor (düzyazı YOK). Konuşma döngüsünde
 *   gecikme doğrudan hissedildiği ve tur sayısı yüksek olduğu için en ucuz ve
 *   en sığ ayar burada: `sonnet-5` + `effort: "low"`.
 * - `suggest` → tek çağrılık, ama ÜRETİM işi: belgeye girecek madde metni
 *   yazıyor, yani `turn` ile aynı cinsten.
 * - `review`  → tek çağrılık, şablonlu, deterministik denetim. Çıktısı
 *   kullanıcıya "risk" diye sunulduğu için yanılma maliyeti yüksek: opus.
 * - `draft`   → TASLAK motoru: sözleşme başına TEK çağrı, ürünün fiyatının
 *   dayandığı asıl metin. Opus, çünkü tek çağrıda fiyat farkı amortize oluyor.
 *
 * Dağılımın maliyet tarafında kasıtlı bir yan etkisi var: pahalı model
 * readiness eşiğinin ARKASINDA. Ödeme ilk PDF'te alındığı için yarıda bırakılan
 * her görüşme saf zarar; ucuz modeli terk edilmenin yaşandığı yere, pahalı
 * modeli aşılması gereken bir eşiğin arkasına koymak bu zararı küçültüyor.
 *
 * `effort` varsayılanı `high`, yani `review`/`draft` satırları bugünkü
 * davranışı aynen koruyor; `turn`/`suggest`/`interview` için yazılan daha
 * düşük kademeler, sökülen OpenAI adaptöründeki `reasoning_effort: "medium"`
 * sabitinin karşılığı.
 */
const TASK_MODELS: Record<LlmTask, TaskModel> = {
  turn: { model: "claude-sonnet-5", effort: "medium" },
  review: { model: "claude-opus-5", effort: "high" },
  suggest: { model: "claude-sonnet-5", effort: "medium" },
  interview: { model: "claude-sonnet-5", effort: "low" },
  draft: { model: "claude-opus-5", effort: "high" },
};

const TASK_ENV: Record<LlmTask, string> = {
  turn: "ANTHROPIC_MODEL_TURN",
  review: "ANTHROPIC_MODEL_REVIEW",
  suggest: "ANTHROPIC_MODEL_SUGGEST",
  interview: "ANTHROPIC_MODEL_INTERVIEW",
  // Taslağın opus'ta kalmaya değip değmediği ancak gerçek maliyet verisiyle
  // anlaşılacak; bu, tek satırlık geri dönüş yolu.
  draft: "ANTHROPIC_MODEL_DRAFT",
};

function read(name: string): string | undefined {
  return process.env[name]?.trim().toLowerCase() || undefined;
}

/**
 * Sağlayıcı nesneleri (model, effort) çiftine göre bir kez kurulur — her
 * istekte yeni nesne üretmenin anlamı yok, `getClient()` zaten paylaşılıyor.
 */
const cache = new Map<string, LlmProvider>();

/**
 * Çözümleme sırası — ilk DOLU olan kazanır:
 *   1. `ANTHROPIC_MODEL_TURN` / `_REVIEW` / `_SUGGEST` / `_INTERVIEW` / `_DRAFT`
 *      — göreve özel override
 *   2. `ANTHROPIC_MODEL` — küresel override; tüm görevleri tek modele sabitler.
 *      Bu yüzden `.env.example`'da BOŞ bırakılır — dolu olsaydı görev dağılımı
 *      hiç devreye girmezdi.
 *   3. `TASK_MODELS` — yukarıdaki tablo.
 *
 * Bilinmeyen bir model sessizce varsayılana DÜŞMEZ — yanlış yapılandırmayı
 * erken ve açık şekilde patlatır. Bu aynı zamanda `rates.ts`'in fiyat
 * tablosuyla el senkronunu koruyan şey (bkz. anthropic.ts → ANTHROPIC_MODELS).
 *
 * `effort` env ile ezilmiyor: modelden farklı olarak bir "geri dönüş yolu"
 * değil, rotanın çıktı şekline ait bir ayar (ör. `interview`in 8000 token
 * tavanı `low` ile birlikte anlamlı).
 */
export function getLlmProvider(task: LlmTask): LlmProvider {
  const { model: defaultModel, effort } = TASK_MODELS[task];
  const override = read(TASK_ENV[task]) ?? read("ANTHROPIC_MODEL");
  const model = override ?? defaultModel;
  if (!isAnthropicModel(model)) {
    throw new Error(
      `unknown Anthropic model: "${model}" (beklenen: ${ANTHROPIC_MODELS.map((m) => `"${m}"`).join(" | ")})`,
    );
  }

  const key = `${model}:${effort}`;
  let provider = cache.get(key);
  if (!provider) {
    provider = createAnthropicProvider(model, effort);
    cache.set(key, provider);
  }
  return provider;
}

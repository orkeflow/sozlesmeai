import "server-only";

import Anthropic from "@anthropic-ai/sdk";

import type { LlmMessage, LlmProvider, LlmRequest, LlmResult, LlmToolCall, LlmUsage } from "./types";

/**
 * Bu uygulamanın kullandığı modeller. Liste bir allowlist: `provider/index.ts`
 * env'den gelen bir model adını buna karşı doğrular ve tanımadığını sessizce
 * varsayılana düşürmek yerine FIRLATIR.
 *
 * 2026-09-19'a kadar bu liste `src/lib/billing/rates.ts`'teki `MODEL_RATES`
 * anahtarlarıyla elle senkron tutuluyordu ve doğrulamanın ikinci işi o senkronu
 * korumaktı — fiyatı olmayan bir model env'den geçemediği için maliyet raporu
 * "bilinmeyen model" yüzünden çökemiyordu. Admin paneli paradan çekilince
 * `rates.ts` silindi, yani o invaryant artık yok. Doğrulamanın kendisi duruyor
 * ve tek başına gerekli: `ANTHROPIC_MODEL*` env'lerine yazılmış bir yazım
 * hatası, ilk sağlayıcı çağrısında 400 olarak değil, açılışta anlaşılır bir
 * hata olarak patlamalı.
 */
export const ANTHROPIC_MODELS = ["claude-opus-5", "claude-sonnet-5"] as const;
export type AnthropicModel = (typeof ANTHROPIC_MODELS)[number];

export function isAnthropicModel(value: string): value is AnthropicModel {
  return (ANTHROPIC_MODELS as readonly string[]).includes(value);
}

/**
 * `output_config.effort` — düşünme derinliği ve toplam token harcamasının ana
 * kolu. GA, beta header gerektirmiyor; varsayılanı `high`, yani `high` yazmak
 * hiçbir şey yazmamakla aynı davranıştır.
 */
export type AnthropicEffort = "low" | "medium" | "high" | "xhigh" | "max";

/**
 * İstemci TEMBEL kurulur — modül import edildiği anda değil, ilk istek
 * atıldığında. `next build` ve uygulamanın boot'u `ANTHROPIC_API_KEY`
 * olmadan da tamamlanabilmeli (Vercel'de env girilmeden alınan ilk derleme
 * tam olarak bu yüzden yeşil geçiyor); modül seviyesinde `new Anthropic()`
 * bunu import anında patlatırdı (bkz. eski src/lib/ai/client.ts).
 */
let client: Anthropic | undefined;
function getClient(): Anthropic {
  if (!client) client = new Anthropic();
  return client;
}

function toAnthropicMessages(messages: LlmMessage[]): Anthropic.MessageParam[] {
  return messages.map((m): Anthropic.MessageParam => {
    if (m.role === "user") {
      return { role: "user", content: m.content };
    }
    if (m.role === "assistant") {
      const content: Anthropic.ContentBlockParam[] = [];
      if (m.text) content.push({ type: "text", text: m.text });
      for (const tc of m.toolCalls) {
        content.push({ type: "tool_use", id: tc.id, name: tc.name, input: tc.input });
      }
      return { role: "assistant", content };
    }
    // tool_results — Anthropic'te tek bir user mesajı içinde tool_result bloklarının dizisi olur.
    const content: Anthropic.ToolResultBlockParam[] = m.results.map((r) => ({
      type: "tool_result",
      tool_use_id: r.id,
      content: r.content,
      is_error: r.isError,
    }));
    return { role: "user", content };
  });
}

function toAnthropicTools(tools: LlmRequest["tools"]): Anthropic.Tool[] {
  return tools.map((t) => ({
    name: t.name,
    description: t.description,
    strict: true,
    input_schema: t.inputSchema as Anthropic.Tool.InputSchema,
  }));
}

function toAnthropicSystem(system: LlmRequest["system"]): Anthropic.TextBlockParam[] {
  return system.map((s) => ({
    type: "text",
    text: s.text,
    ...(s.cacheable ? { cache_control: { type: "ephemeral" as const } } : {}),
  }));
}

function extractResult(response: Anthropic.Message, model: AnthropicModel): LlmResult {
  const textBlocks = response.content.filter(
    (b): b is Anthropic.TextBlock => b.type === "text",
  );
  const toolUseBlocks = response.content.filter(
    (b): b is Anthropic.ToolUseBlock => b.type === "tool_use",
  );
  const toolCalls: LlmToolCall[] = toolUseBlocks.map((b) => ({
    id: b.id,
    name: b.name,
    input: b.input,
  }));
  return {
    text: textBlocks.map((b) => b.text).join("\n"),
    toolCalls,
    usage: toUsage(response.usage, model),
  };
}

/**
 * `input_tokens` cache'li token'ları İÇERMEZ — cache okuma ve cache yazma ayrı
 * sayaçlardır ve ayrı fiyatlanır.
 *
 * `cache_read_input_tokens` ayrı tutulur: normal girdinin ~%10'u fiyatına
 * gelir; normal girdi sayılsaydı maliyet kat kat şişerdi.
 *
 * `cache_creation_input_tokens` ise bilerek `inputTokens`'a KATILIR. Gerçek
 * fiyatı normal girdinin ~1.25 katı, yani bu birleştirme o kısmı eksik sayar.
 * 2026-09-18'e kadar sınırlı ve teorik bir sapmaydı (yalnızca `/review` ve
 * `/draft` Anthropic'teydi ve ikisi de `cacheable` göndermiyor); OpenAI'ın
 * sökülmesiyle SİSTEMATİK hale geldi — `/turn` ve `/interview` artık aktif
 * olarak cache YAZIYOR. Kapatmak `llm_usage`'a dördüncü bir token kolonu
 * eklemek demek; ayrı bir iş olarak CLAUDE.md "Open items"ta duruyor.
 */
function toUsage(
  usage: Anthropic.Message["usage"] | undefined | null,
  model: AnthropicModel,
): LlmUsage | null {
  if (!usage) return null;
  return {
    provider: "anthropic",
    model,
    inputTokens: (usage.input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0),
    outputTokens: usage.output_tokens ?? 0,
    cachedInputTokens: usage.cache_read_input_tokens ?? 0,
  };
}

/**
 * Model ve effort ÇAĞRI BAŞINA değil GÖREV BAŞINA sabitlenir: `provider/index.ts`
 * her görev için bir kez bu fabrikayı çağırır. Sebep önbellek — `thinking`/`effort`
 * değişimi mesaj cache'ini geçersiz kılar, dolayısıyla bu ayarlar istek başına
 * değil rota başına sabit olmalı.
 */
export function createAnthropicProvider(
  model: AnthropicModel,
  effort: AnthropicEffort,
): LlmProvider {
  return {
    async streamTurn(req, onText) {
      const stream = getClient().messages.stream({
        model,
        max_tokens: req.maxTokens,
        thinking: { type: "adaptive" },
        output_config: { effort },
        system: toAnthropicSystem(req.system),
        tools: toAnthropicTools(req.tools),
        messages: toAnthropicMessages(req.messages),
      });
      stream.on("text", (delta) => onText(delta));
      const response = await stream.finalMessage();
      return extractResult(response, model);
    },

    async createMessage(req) {
      const response = await getClient().messages.create({
        model,
        max_tokens: req.maxTokens,
        thinking: { type: "adaptive" },
        output_config: { effort },
        system: toAnthropicSystem(req.system),
        tools: toAnthropicTools(req.tools),
        // `disable_parallel_tool_use` burada var ama streamTurn'de YOK ve bu
        // kasıtlı: `createMessage`ı kullanan dört rotanın dördü de
        // `result.toolCalls[0]`ı okuyup gerisini atıyor, yani ikinci bir çağrı
        // sessizce düşerdi. `/turn`ün araç döngüsü ise paralel çağrıları
        // gerçekten işliyor (turn/route.ts'teki `for (const toolCall of ...)`).
        tool_choice: { type: "auto", disable_parallel_tool_use: true },
        messages: toAnthropicMessages(req.messages),
      });
      return extractResult(response, model);
    },
  };
}

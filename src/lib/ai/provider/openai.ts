import "server-only";

import OpenAI from "openai";
import type {
  ChatCompletionChunk,
  ChatCompletionMessageParam,
} from "openai/resources/chat/completions";

import type { LlmMessage, LlmProvider, LlmRequest, LlmToolCall, LlmUsage } from "./types";

/**
 * `/turn` yolunun sağlayıcısı (bkz. provider/index.ts → TASK_DEFAULTS): sohbet,
 * taslak yazma/düzenleme, akış ve araç döngüsü. Akıl yürütme modeli olduğu için
 * `max_tokens` DEĞİL `max_completion_tokens` alır ve `temperature` kabul etmez.
 */
export const OPENAI_MODEL = "gpt-5.1";

/**
 * Chat Completions bilerek seçildi, Responses API değil: `LlmProvider` arayüzü
 * durumsuz bir mesaj dizisi üzerine yazılı ve bu şekil bu projede zaten
 * (OpenAI uyumlu Groq istemcisiyle) canlı doğrulanmıştı. Bunun BİLİNEN bedeli:
 * Chat Completions, araç döngüsünün turları arasında modelin akıl yürütme
 * durumunu TAŞIMAZ — her tur sıfırdan düşünür. Bu bedeli kapatmak istenirse
 * yükseltme yolu Responses API'dir (`previous_response_id` ya da reasoning
 * item'larının geri beslenmesi) ve yalnızca bu dosyayı ilgilendirir.
 *
 * İstemci TEMBEL kurulur — modül import'unda değil ilk istekte. `/review`
 * Anthropic'e gittiğinden, OPENAI_API_KEY'siz bir ortamda da uygulama boot
 * olabilmeli.
 */
let client: OpenAI | undefined;
function getClient(): OpenAI {
  if (!client) client = new OpenAI();
  return client;
}

function toOpenAiMessages(system: LlmRequest["system"], messages: LlmMessage[]): ChatCompletionMessageParam[] {
  // OpenAI'da prompt cache OTOMATİKTİR ve istek tarafında işaretlenmez
  // (Anthropic'teki cache_control'ün karşılığı yok) — `cacheable` bayrağı burada
  // anlamsız, tüm system blokları tek bir system mesajında birleştirilir.
  const systemText = system.map((s) => s.text).join("\n\n");
  const out: ChatCompletionMessageParam[] = [{ role: "system", content: systemText }];

  for (const m of messages) {
    if (m.role === "user") {
      out.push({ role: "user", content: m.content });
    } else if (m.role === "assistant") {
      out.push({
        role: "assistant",
        content: m.text || null,
        ...(m.toolCalls.length > 0
          ? {
              tool_calls: m.toolCalls.map((tc) => ({
                id: tc.id,
                type: "function" as const,
                function: { name: tc.name, arguments: JSON.stringify(tc.input) },
              })),
            }
          : {}),
      });
    } else {
      // tool_results — Anthropic'in aksine, açılmış her tool_call id'si için
      // AYRI bir {role:"tool"} mesajı gerekir; aksi halde 400 döner.
      for (const r of m.results) {
        out.push({
          role: "tool",
          tool_call_id: r.id,
          // `is_error` alanı yok; hata metnin kendisinde işaretlenir.
          content: r.isError ? `ERROR: ${r.content}` : r.content,
        });
      }
    }
  }
  return out;
}

/**
 * `strict: true` — şemalar bunu karşılayacak biçimde yazılı (her alan `required`,
 * her nesnede `additionalProperties:false`). OpenAI'ın strict alt kümesi
 * `minItems`/`maxItems` KABUL ETMEZ; bu yüzden o anahtarlar contract-tools.ts'ten
 * kaldırıldı (sınır artık description metninde ve sunucu tarafındaki zod
 * doğrulamasında). Şemaya yeni bir doğrulama anahtarı eklemeden önce OpenAI'ın
 * structured outputs alt kümesinde desteklendiğini doğrulayın.
 */
function toOpenAiTools(tools: LlmRequest["tools"]) {
  return tools.map((t) => ({
    type: "function" as const,
    function: {
      name: t.name,
      description: t.description,
      parameters: t.inputSchema as Record<string, unknown>,
      strict: true,
    },
  }));
}

function toOpenAiToolChoice(forceTool: string | undefined) {
  if (!forceTool) return "auto" as const;
  return { type: "function" as const, function: { name: forceTool } };
}

/** Parça parça gelen tool_calls delta'larını index'e göre biriktirir. */
class ToolCallAccumulator {
  private byIndex = new Map<number, { id: string; name: string; args: string }>();

  push(deltas: ChatCompletionChunk.Choice.Delta.ToolCall[] | undefined) {
    if (!deltas) return;
    for (const d of deltas) {
      const entry = this.byIndex.get(d.index) ?? { id: "", name: "", args: "" };
      if (d.id) entry.id = d.id;
      if (d.function?.name) entry.name = d.function.name;
      if (d.function?.arguments) entry.args += d.function.arguments;
      this.byIndex.set(d.index, entry);
    }
  }

  finalize(): LlmToolCall[] {
    return [...this.byIndex.entries()]
      .sort(([a], [b]) => a - b) // modelin ürettiği sırayı korur (akış index'i)
      .map(([, e]) => ({ id: e.id, name: e.name, input: safeParseJson(e.args) }));
  }
}

type OpenAiUsage = {
  prompt_tokens?: number;
  completion_tokens?: number;
  prompt_tokens_details?: { cached_tokens?: number } | null;
};

/**
 * DİKKAT — Anthropic ile TERS semantik: OpenAI'da `prompt_tokens` cache'ten
 * okunan token'ları İÇERİR, Anthropic'te `input_tokens` içermez. `llm_usage`
 * şeması Anthropic semantiğine göre yazıldığı (cache ayrı kolon) için cache payı
 * burada ÇIKARILIR; çıkarılmazsa aynı token iki kolonda birden sayılır ve
 * maliyet raporu şişer.
 *
 * `completion_tokens` akıl yürütme token'larını ZATEN İÇERİR
 * (`completion_tokens_details.reasoning_tokens` onun bir alt kırılımıdır) —
 * ayrıca eklemek çift sayma olurdu.
 */
function toUsage(usage: OpenAiUsage | undefined | null): LlmUsage | null {
  if (!usage) return null;
  const cached = usage.prompt_tokens_details?.cached_tokens ?? 0;
  return {
    provider: "openai",
    model: OPENAI_MODEL,
    inputTokens: Math.max(0, (usage.prompt_tokens ?? 0) - cached),
    outputTokens: usage.completion_tokens ?? 0,
    cachedInputTokens: cached,
  };
}

function safeParseJson(raw: string): unknown {
  try {
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export const openaiProvider: LlmProvider = {
  async streamTurn(req, onText) {
    const stream = await getClient().chat.completions.create({
      model: OPENAI_MODEL,
      max_completion_tokens: req.maxTokens,
      reasoning_effort: "medium",
      tool_choice: toOpenAiToolChoice(req.forceTool),
      tools: toOpenAiTools(req.tools),
      messages: toOpenAiMessages(req.system, req.messages),
      stream: true,
      // ZORUNLU. Bu satır olmadan akışta usage HİÇ gelmez; LlmResult.usage null
      // kalır, recordLlmUsage() satırı yazmaz ve /turn'ün maliyeti telemetriden
      // sessizce kaybolur. (Groq bunu istemeden x_groq.usage'ta veriyordu.)
      stream_options: { include_usage: true },
    });

    const acc = new ToolCallAccumulator();
    let text = "";
    let usage: LlmUsage | null = null;

    for await (const chunk of stream) {
      // `continue`'dan ÖNCE — usage taşıyan parçanın `choices`'ı boştur.
      usage = toUsage(chunk.usage) ?? usage;

      const delta = chunk.choices[0]?.delta;
      if (!delta) continue;
      // Akıl yürütme içeriği bilerek yok sayılır — kullanıcıya gösterilmez,
      // DB'ye yazılmaz.
      if (delta.content) {
        text += delta.content;
        onText(delta.content);
      }
      acc.push(delta.tool_calls);
    }

    return { text, toolCalls: acc.finalize(), usage };
  },

  async createMessage(req) {
    const response = await getClient().chat.completions.create({
      model: OPENAI_MODEL,
      max_completion_tokens: req.maxTokens,
      reasoning_effort: "medium",
      tool_choice: toOpenAiToolChoice(req.forceTool),
      tools: toOpenAiTools(req.tools),
      messages: toOpenAiMessages(req.system, req.messages),
    });

    const message = response.choices[0]?.message;
    // tool_calls bir birleşim: "function" | "custom". Bu uygulama yalnızca
    // function tool tanımlar; diğerleri sessizce atlanır.
    const toolCalls: LlmToolCall[] = (message?.tool_calls ?? []).flatMap((tc) =>
      tc.type === "function"
        ? [{ id: tc.id, name: tc.function.name, input: safeParseJson(tc.function.arguments) }]
        : [],
    );
    return { text: message?.content ?? "", toolCalls, usage: toUsage(response.usage) };
  },
};

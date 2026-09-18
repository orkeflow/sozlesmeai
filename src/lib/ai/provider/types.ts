import "server-only";

/**
 * Sağlayıcı-nötr tipler — beş LLM rotası bu tiplere karşı yazılır,
 * `@anthropic-ai/sdk` tiplerine doğrudan bağımlı değildir. Bu sayede hangi
 * görevin hangi MODELDE çalıştığı (bkz. provider/index.ts → TASK_MODELS) rota
 * kodunu etkilemez; model ve `effort` seçimi tek bir tabloda kalır.
 *
 * Katman tek sağlayıcıyla da duruyor: değeri artık "iki SDK'yı soyutlamak"
 * değil, rotaları model/effort/telemetri politikasından ayırmak.
 *
 * Şekiller `src/lib/ai/contract-tools.ts` ve `review-tool.ts`'teki mevcut
 * JSON şemalarını (strict, additionalProperties:false) taşıyacak kadar geniş.
 */

export type LlmToolDef = {
  name: string;
  description: string;
  inputSchema: object;
};

export type LlmToolCall = {
  id: string;
  name: string;
  input: unknown;
};

export type LlmToolResult = {
  id: string;
  content: string;
  isError?: boolean;
};

export type LlmMessage =
  | { role: "user"; content: string }
  | { role: "assistant"; text: string; toolCalls: LlmToolCall[] }
  | { role: "tool_results"; results: LlmToolResult[] };

export type LlmSystemBlock = { text: string; cacheable?: boolean };

export type LlmRequest = {
  system: LlmSystemBlock[];
  tools: LlmToolDef[];
  messages: LlmMessage[];
  maxTokens: number;
};

/**
 * BURADA `forceTool` YOK ve olmaması bilinçli. Alan, hiçbir zaman yalnızca
 * OpenAI adaptörünün uyguladığı bir `tool_choice` zorlamasıydı; o adaptör
 * 2026-09-18'de silindi. Hiçbir sağlayıcının uygulamadığı bir alanı tutmak,
 * bu deponun "arkasında bir şey olmayan şey stub bırakılmaz" kuralına aykırı.
 *
 * Aracın çağrılma garantisi dört tek-çağrılık rotanın dördünde de yerinde:
 * sistem promptundaki "HER ZAMAN <araç> çağır" kuralı (review-tool.ts,
 * suggest-tool.ts, draft-tool.ts, interview-prompts.ts), `strict: true` ve
 * rotaların `toolCalls[0]` kontrolü.
 *
 * Geri eklenebilir: güncel Anthropic dokümanına göre `tool_choice` `"tool"`/
 * `"any"` zorlaması Opus 5 ve Sonnet 5'te KABUL EDİLİYOR (yalnızca Fable/
 * Mythos 5.1 reddediyor), yani bu dosyanın eski "thinking açıkken 400 döner"
 * notu eskimiş olabilir. Doğrulanmadan eklenmedi — hiçbir LLM yolu bu ortamda
 * henüz canlı çalışmadığı için beş rotaya aynı anda sınanmamış bir 400 riski
 * sokmanın karşılığı yok. İlk başarılı çağrıdan sonra ölçülebilir bir adım.
 */

/**
 * Bir LLM ÇAĞRISININ token tüketimi. Yönetim panelindeki API gideri KPI'ı
 * bunu `llm_usage` tablosuna yazar (bkz. src/lib/ai/usage.ts).
 *
 * `model` burada taşınır çünkü her görev farklı bir modelde çalışıyor (ve env
 * ile değiştirilebiliyor), her modelin birim fiyatı da farklı: hangi fiyatın
 * uygulanacağını çağrının KENDİSİ söylemeli, sonradan env'e bakılarak tahmin
 * edilmemeli. `provider` tek değerli kalsa da kolon olarak duruyor: `llm_usage`
 * satırları kalıcı ve ileride ikinci bir sağlayıcı eklenirse geçmiş satırların
 * hangi sağlayıcıya ait olduğu okunabilir kalmalı.
 */
export type LlmUsage = {
  provider: "anthropic";
  model: string;
  inputTokens: number;
  outputTokens: number;
  /**
   * Cache'ten okunan girdi — normal girdinin ~%10'u fiyatına geldiği için ayrı
   * tutulur. Anthropic'te `input_tokens` cache okumasını zaten İÇERMEZ, yani
   * bu kolon `inputTokens` ile ÖRTÜŞMEZ; ikisi toplanabilir.
   */
  cachedInputTokens: number;
};

export type LlmResult = {
  text: string;
  toolCalls: LlmToolCall[];
  /**
   * Sağlayıcı usage döndürmezse `null` — sıfır UYDURULMAZ. Sıfır yazmak
   * maliyeti sessizce eksik gösterirdi; null ise çağıran taraf satırı hiç
   * yazmaz ve eksiklik görünür kalır.
   */
  usage: LlmUsage | null;
};

export interface LlmProvider {
  streamTurn(req: LlmRequest, onText: (delta: string) => void): Promise<LlmResult>;
  createMessage(req: LlmRequest): Promise<LlmResult>;
}

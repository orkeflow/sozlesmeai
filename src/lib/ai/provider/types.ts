import "server-only";

/**
 * Sağlayıcı-nötr tipler — turn/review rotaları bu tiplere karşı yazılır,
 * `@anthropic-ai/sdk` veya `openai` tiplerine doğrudan bağımlı değildir. Bu
 * sayede hangi görevin hangi sağlayıcıda çalıştığı (bkz. provider/index.ts →
 * TASK_DEFAULTS: turn → OpenAI, review → Anthropic) rota kodunu etkilemez.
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
  /**
   * Yalnızca destekleyen sağlayıcı uygular. OpenAI adaptörü bunu gerçekten
   * `tool_choice`'a çevirir; Anthropic adaptörü YOK SAYAR, çünkü orada thinking
   * açıkken tool_choice "auto"/"none" dışında bir şey kabul edilmiyor (400)
   * — bkz. review/route.ts'teki yorum.
   */
  forceTool?: string;
};

/**
 * Bir LLM ÇAĞRISININ token tüketimi. Yönetim panelindeki API gideri KPI'ı
 * bunu `llm_usage` tablosuna yazar (bkz. src/lib/ai/usage.ts).
 *
 * `provider`/`model` burada taşınır çünkü her görev farklı bir sağlayıcıda
 * çalışıyor (ve env ile değiştirilebiliyor), her modelin birim fiyatı da
 * farklı: hangi fiyatın uygulanacağını çağrının KENDİSİ söylemeli, sonradan
 * env'e bakılarak tahmin edilmemeli.
 */
export type LlmUsage = {
  provider: "anthropic" | "openai";
  model: string;
  inputTokens: number;
  outputTokens: number;
  /**
   * Cache'ten okunan girdi — normal girdiden çok daha ucuz fiyatlandığı için
   * ayrı tutulur. HER İKİ sağlayıcıda da dolabilir, ama ham sayılar ters
   * semantikte gelir: Anthropic'te `input_tokens` cache okumasını İÇERMEZ,
   * OpenAI'da `prompt_tokens` İÇERİR (orada adaptör payı çıkarır). Bu kolona
   * yazılan değer her iki durumda da yalnızca cache payıdır ve `inputTokens`
   * ile ÖRTÜŞMEZ.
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

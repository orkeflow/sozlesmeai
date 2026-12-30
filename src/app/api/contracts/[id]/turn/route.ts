import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { createEventStream } from "@/lib/ai/event-stream";
import { getLlmProvider } from "@/lib/ai/provider";
import { recordLlmUsage } from "@/lib/ai/usage";
import type { LlmMessage, LlmToolCall, LlmToolResult } from "@/lib/ai/provider";
import { CONTRACT_TOOLS } from "@/lib/ai/contract-tools";
import { buildDynamicStateBlock, buildSystemPrompt } from "@/lib/ai/prompts";
import {
  askMissingInfoInputSchema,
  proposeContractTypeInputSchema,
  upsertSectionsInputSchema,
} from "@/lib/ai/tool-schemas";
import { withdrawApproval } from "@/lib/contracts/approval";
import { sectionsSchema, upsertSections, type ContractSections } from "@/lib/contracts/schema";
import { routing } from "@/i18n/routing";
import {
  uuidSchema,
  createContractVersionResultSchema,
  contractOperationQuotaResultSchema,
} from "@/lib/db/schemas";
import { DbError } from "@/lib/db/errors";
import { dbRpc, dbResultToResponse, withApiErrors } from "@/lib/db/safe";
import { stripNul } from "@/lib/strip-nul";
import { logAppError } from "@/lib/dev/error-log";

export const dynamic = "force-dynamic";
/**
 * Vercel fonksiyon süresi. Varsayılan sınır bu iş için yetersiz: sohbet turu araç döngüsüyle birlikte MAX_TOOL_ITERATIONS kadar
 * sağlayıcı çağrısı yapabiliyor.
 * `maxDuration` ayarlanmazsa istek sağlayıcı cevap vermeden kesilir ve
 * kullanıcı sebebi anlaşılmayan bir hata görür.
 *
 * Vercel dışı bir ortamda (VPS/Docker) bu satırın hiçbir etkisi yoktur.
 */
export const maxDuration = 60;

const MAX_MESSAGE_LENGTH = 4000;
const MAX_TOOL_ITERATIONS = 4;
/** Kaydedilen asistan metninin tavanı — contract_messages_content_length (20000) ile aynı. */
const MAX_PERSISTED_ASSISTANT_LENGTH = 20000;
/** Modele geri verilen geçmiş: en yeni mesajlardan geriye, bu iki sınırdan önce dolan. */
const MAX_HISTORY_MESSAGES = 40;
const MAX_HISTORY_CHARS = 60000;

const turnRequestSchema = z.object({
  message: z.string().overwrite(stripNul).trim().min(1).max(MAX_MESSAGE_LENGTH),
  locale: z.enum(routing.locales).default(routing.defaultLocale),
});

type TurnEvent =
  | { type: "text"; text: string }
  | { type: "tool"; name: string; input: unknown }
  | { type: "sections"; sections: ContractSections }
  /**
   * Tür DEĞİŞTİĞİNDE ve DB'ye YAZILDIĞINDA yayımlanır. İstemci bunu bir
   * `tool` olayından okuyamaz: o olay `executeTool` hata döndürdüğünde de
   * akıyor, dolayısıyla DB'nin kabul etmediği bir tür için şekil uyarısı
   * gösterilirdi. `formRequirement` sözlükten SUNUCUDA okunuyor — kod→şekil
   * eşlemesi istemciye kopyalanmıyor (bkz. interview/registry.ts kuralı).
   */
  | { type: "contract_type"; code: string; formRequirement: string | null }
  | { type: "error"; message: string }
  | { type: "done" };

/**
 * POST /api/contracts/[id]/turn — sohbetin bir turu. Yetki BURADA yeniden
 * doğrulanır (design.md/plan: proxy iyimser kapı, gerçek kontrol veriye
 * komşu yerde). dal.ts'teki verifySession() KULLANILMAZ — o redirect() atar,
 * bir Route Handler içinde anlamsızdır.
 *
 * Güvenlik sertleştirmesi: sayaç satırı + sürüm yazımı TEK
 * `create_contract_version` RPC'sinde (B6; B5 — idempotency anahtarı ile çift
 * yazım önlendi). Ödeme kapısı yok (ödeme sözleşmenin ilk PDF'inde); LLM
 * harcamasının sınırı aşağıdaki sözleşme başına tur kotası.
 */
export const POST = withApiErrors("contracts/turn", async function POST(
  request: Request,
  ctx: RouteContext<"/api/contracts/[id]/turn">,
) {
  const { id: rawContractId } = await ctx.params;
  const parsedId = uuidSchema.safeParse(rawContractId);
  if (!parsedId.success) {
    return Response.json({ error: "invalid_input" }, { status: 400 });
  }
  const contractId = parsedId.data;

  const supabase = await createClient();

  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub as string | undefined;
  if (!userId) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const { data: contract, error: contractError } = await supabase
    .from("contracts")
    .select("id, workspace_id, contract_type, status")
    .eq("id", contractId)
    .maybeSingle();

  if (contractError) {
    return Response.json({ error: "generic" }, { status: 500 });
  }
  if (!contract) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  const { data: membership, error: membershipError } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", contract.workspace_id)
    .eq("user_id", userId)
    .maybeSingle();

  if (membershipError) throw new DbError("contracts/turn: membership read", membershipError);
  if (!membership || !["admin", "editor"].includes(membership.role)) {
    return Response.json({ error: "unauthorized" }, { status: 403 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return Response.json({ error: "invalid_body" }, { status: 400 });
  }

  const parsedBody = turnRequestSchema.safeParse(rawBody);
  if (!parsedBody.success) {
    return Response.json({ error: "invalid_message" }, { status: 400 });
  }
  const { message } = parsedBody.data;

  // Geçmiş SINIRLI: en yeni MAX_HISTORY_MESSAGES satır, toplamı MAX_HISTORY_CHARS'ı
  // aşmadan. Satırlar istemciden de eklenebildiği için (contract_messages_insert)
  // sınır yoksa her tur bağlam penceresine kadar şişebiliyordu — çağrı sayısı
  // kotası maliyeti sınırlamıyordu.
  const { data: recentHistory, error: historyError } = await supabase
    .from("contract_messages")
    .select("role, content")
    .eq("contract_id", contractId)
    .order("created_at", { ascending: false })
    .limit(MAX_HISTORY_MESSAGES);
  if (historyError) throw new DbError("contracts/turn: history read", historyError);
  const history: { role: string; content: string }[] = [];
  let historyChars = 0;
  for (const row of recentHistory ?? []) {
    historyChars += row.content.length;
    if (historyChars > MAX_HISTORY_CHARS) break;
    history.unshift(row);
  }
  // Pencere kesildiyse bir asistan mesajıyla başlamasın.
  if (history.length < (recentHistory?.length ?? 0) || history.length === MAX_HISTORY_MESSAGES) {
    while (history.length > 0 && history[0].role !== "user") history.shift();
  }

  const { data: latestVersion, error: versionError } = await supabase
    .from("contract_versions")
    .select("sections")
    .eq("contract_id", contractId)
    .order("version_no", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (versionError) throw new DbError("contracts/turn: version read", versionError);

  const currentSections: ContractSections = latestVersion
    ? (sectionsSchema.safeParse(latestVersion.sections).data ?? [])
    : [];
  let currentContractType = contract.contract_type;

  /* Sözleşme başına tur sınırı (20260919120000). /interview, /draft, /review ve
     /suggest bu kapıdan geçiyordu; /turn geçmiyordu ve beş rotanın en pahalı
     şekline sahip olan oydu. Bakiye kapısı kalktığından beri (2026-09-26)
     sağlayıcı harcamasının tek sınırı bu.

     AYIRMA sağlayıcı çağrısından ÖNCE ve atomik (reserve_contract_operation,
     20261009120000): sayaç satırı burada yazılır. Eskiden kilitsiz bir sayım +
     başarıdan sonra kayıttı; eşzamanlı istekler sınırı aşıyor, hata yolları hiç
     sayılmıyordu. Başarısız tur da hakkı tüketir (token'lar yanmıştır).

     Anahtar HER ZAMAN sunucuda üretilir. İstemcinin X-Idempotency-Key başlığı
     eskiden buraya giriyordu; idempotency_key tablo genelinde unique olduğu için
     sabit bir başlık her turdan sonraki sayaç satırını yutuyor, kota hiç
     dolmuyordu (güvenlik denetimi 2026-10-09). */
  const idemBase = crypto.randomUUID();
  const quotaResult = await dbRpc(
    "contracts/turn:reserve",
    () =>
      supabase.rpc("reserve_contract_operation", {
        p_contract_id: contractId,
        p_operation: "ai_turn",
        p_idempotency_key: `${idemBase}:ai_turn`,
      }),
    contractOperationQuotaResultSchema,
  );
  if (!quotaResult.ok) return dbResultToResponse(quotaResult);
  const quota = quotaResult.data[0];
  if (!quota?.allowed) {
    return Response.json(
      { error: "operation_limit_reached", used: quota?.used ?? 0, quota: quota?.quota ?? 0 },
      { status: 429 },
    );
  }

  /* Ödeme kapısı YOK: bu işlem ücretsiz — ödeme yalnızca sözleşmenin ilk
     PDF'inde alınıyor. Sağlayıcı harcamasının tek sınırı yukarıdaki
     sözleşme başına kota (operation_limits.per_contract_limit). */

  const { error: insertUserMessageError } = await supabase
    .from("contract_messages")
    .insert({ contract_id: contractId, role: "user", content: message });
  if (insertUserMessageError) {
    return Response.json({ error: "generic" }, { status: 500 });
  }

  const messages: LlmMessage[] = (history ?? []).map((m) =>
    m.role === "user"
      ? { role: "user" as const, content: m.content }
      : { role: "assistant" as const, text: m.content, toolCalls: [] },
  );
  /**
   * BU TURUN mesajı. `history` yukarıda, INSERT'ten ÖNCE okunuyor — o yüzden
   * içinde YOK ve buraya elle eklenmek zorunda. Eklenmediği sürece model
   * konuşmayı bir tur geriden görüyordu ve İLK turda tamamen boş bir mesaj
   * dizisi alıyordu (yani kullanıcının ihtiyacını anlattığı ilk cümle modele
   * hiç ulaşmıyordu).
   *
   * Alternatifi `history`'yi INSERT'ten sonra okumaktı; bir sorgu daha pahalı
   * ve aynı şeyi yapıyor.
   */
  messages.push({ role: "user", content: message });

  // Bu yol sonnet'te çalışır (provider/index.ts → TASK_MODELS.turn). Seçim
  // akış BAŞLAMADAN yapılır: yanlış yapılandırılmış bir env, ReadableStream
  // kurulmadan önce patlasın ve withApiErrors'a düşsün.
  const provider = getLlmProvider("turn");

  // İstemci ayrılsa da tur tamamlanır ve kaydedilir (bkz. event-stream.ts).
  const stream = createEventStream<TurnEvent>(async (emit) => {
      try {
        let sectionsState = currentSections;
        let finalText = "";
        const narrativeParts: string[] = [];

        for (let iteration = 0; iteration < MAX_TOOL_ITERATIONS; iteration++) {
          const system = [
            { text: buildSystemPrompt(), cacheable: true },
            { text: buildDynamicStateBlock({ contractType: currentContractType, sections: sectionsState }) },
          ];

          const { text, toolCalls, usage } = await provider.streamTurn(
            /* 16000 — 64000 DEĞİL (2026-09-19). Eski değerin gerekçesi gecikmeydi
               (akış var, HTTP zaman aşımı sorun değil), maliyet değil; ama bu rota
               diğer dördünün 4 katı bir tavanla tek başına duruyordu ve mesaj başına
               MAX_TOOL_ITERATIONS kadar çağrı yaptığı için maliyet tavanını da 4×
               şişiriyordu. Bir sohbet cevabı + upsert_sections çıktısı (en uzun
               sözleşme bile ~6k token) 16000'in çok altında. */
            { system, tools: CONTRACT_TOOLS, messages, maxTokens: 16000 },
            (delta) => emit({ type: "text", text: delta }),
          );

          // Her yineleme AYRI bir LLM çağrısı, yani ayrı bir usage — döngünün
          // içinde kaydedilir. recordLlmUsage hiçbir koşulda fırlatmaz; turu
          // düşürmesi kabul edilemez (bkz. src/lib/ai/usage.ts).
          await recordLlmUsage(usage, {
            workspaceId: contract.workspace_id,
            contractId,
            operation: "turn",
          });

          messages.push({ role: "assistant", text, toolCalls });

          if (text) finalText = text;

          if (toolCalls.length === 0) break;

          const toolResults: LlmToolResult[] = [];

          // Anahtar tool call BAŞINA benzersiz olmak zorunda: tek bir tur iki
          // upsert_sections çağırırsa, aynı anahtarla giden ikinci çağrıda
          // record_contract_operation mükerrer sayıp satır yazmaz ama
          // create_contract_version sürümü yine de yazar — sürüm var, sayaç
          // satırı yok. Sağlayıcının tool call id'si bir retry'da aynı gelmediği
          // için indeks kullanılıyor; kapatılması gereken çakışma tek istek içi.
          for (const [toolIndex, toolCall] of toolCalls.entries()) {
            const result = await executeTool({
              toolCall,
              supabase,
              contractId,
              idempotencyKey: `${idemBase}:${iteration}:${toolIndex}`,
            });

            emit({ type: "tool", name: toolCall.name, input: toolCall.input });

            if (result.updatedSections) {
              sectionsState = result.updatedSections;
              emit({ type: "sections", sections: sectionsState });
            }
            if (result.contractType) {
              currentContractType = result.contractType;
              emit({
                type: "contract_type",
                code: result.contractType,
                formRequirement: result.formRequirement ?? null,
              });
            }
            if (result.narrative) narrativeParts.push(result.narrative);

            toolResults.push({ id: toolCall.id, content: result.output, isError: result.isError });
          }

          messages.push({ role: "tool_results", results: toolResults });
        }

        const persistedText = ([finalText, ...narrativeParts].filter(Boolean).join("\n\n") ||
          "Tamamlandı.").slice(0, MAX_PERSISTED_ASSISTANT_LENGTH);

        const { error: assistantMessageError } = await supabase
          .from("contract_messages")
          .insert({ contract_id: contractId, role: "assistant", content: persistedText });
        if (assistantMessageError) {
          logAppError("contracts/turn: assistant message", assistantMessageError.code, assistantMessageError.message);
        }

        // Kota sayacının satırı yukarıda, akış başlamadan ayrıldı (reserve).
        // MUAFİYET UYGULANMAZ (lib/billing/billing-exempt.ts başlığındaki kural).

        emit({ type: "done" });
      } catch (error) {
        logAppError("contracts/turn", error);
        emit({ type: "error", message: "generic" });
      }
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8" },
  });
});

async function executeTool(params: {
  toolCall: LlmToolCall;
  supabase: Awaited<ReturnType<typeof createClient>>;
  contractId: string;
  idempotencyKey: string;
}): Promise<{
  output: string;
  isError?: boolean;
  updatedSections?: ContractSections;
  contractType?: string;
  formRequirement?: string | null;
  narrative?: string;
}> {
  const { toolCall, supabase, contractId, idempotencyKey } = params;

  switch (toolCall.name) {
    case "propose_contract_type": {
      const parsed = proposeContractTypeInputSchema.safeParse(toolCall.input);
      if (!parsed.success) return { output: "invalid_input", isError: true };

      const { error } = await supabase
        .from("contracts")
        .update({ contract_type: parsed.data.code })
        .eq("id", contractId);
      if (error) {
        logAppError("contracts/turn: propose_contract_type", error.message);
        return { output: "db_error", isError: true };
      }

      // Şekil şartı aynı turda okunuyor: istemci uyarıyı sayfayı
      // yenilemeden gösterebilsin diye (contract-workspace.tsx bilerek
      // router.refresh() çağırmıyor). 5–30 sn süren bir LLM turunun içinde
      // tek bir ek gidiş-dönüş.
      const { data: typeRow } = await supabase
        .from("contract_types")
        .select("form_requirement")
        .eq("code", parsed.data.code)
        .maybeSingle();

      return {
        output: "ok",
        contractType: parsed.data.code,
        formRequirement: typeRow?.form_requirement ?? null,
      };
    }

    case "ask_missing_info": {
      const parsed = askMissingInfoInputSchema.safeParse(toolCall.input);
      if (!parsed.success) return { output: "invalid_input", isError: true };

      const narrative = parsed.data.questions.map((q, i) => `${i + 1}. ${q}`).join("\n");
      return { output: "ok", narrative };
    }

    case "upsert_sections": {
      const parsed = upsertSectionsInputSchema.safeParse(toolCall.input);
      if (!parsed.success) return { output: "invalid_input", isError: true };

      // Güncel bölümler YAZMADAN HEMEN ÖNCE yeniden okunur: model 5–30 sn
      // düşünürken kullanıcı elle kaydetmiş olabilir ve turun başındaki kopyayla
      // birleştirmek o kaydı ezerdi (applySuggestionAction ile aynı kural).
      const { data: latest, error: latestError } = await supabase
        .from("contract_versions")
        .select("version_no, sections")
        .eq("contract_id", contractId)
        .order("version_no", { ascending: false })
        .limit(1)
        .maybeSingle();
      const current = latest ? sectionsSchema.safeParse(latest.sections) : null;
      if (latestError || current?.success === false) {
        logAppError("contracts/turn: latest version read", latestError?.code, latestError?.message);
        return { output: "save_failed", isError: true };
      }

      // Birleştirilmiş TAM diziyi create_contract_version'a göndeririz,
      // kısmi diziyi değil — RPC her sürümü sıfırdan yazar.
      // Model bir bölümü "approved" işaretleyemez: AI çıktısı asla nihai değil.
      const merged = upsertSections(
        current?.data ?? [],
        parsed.data.sections.map((s) => ({ ...s, status: "draft" as const })),
        "ai",
      );

      // Sayaç satırı + sürüm yazımı AYNI transaction'da (B6): biri olmadan
      // diğeri olmaz. version_no de RPC içinde kilitli hesaplanır (B5/yarış).
      // İlk sürüm "ai_draft" (draft_generate sayacı), sonrakiler "ai_edit"
      // (bugüne kadarki davranışla birebir aynı ayrım).
      if (!(await withdrawApproval(supabase, contractId))) {
        return { output: "save_failed", isError: true };
      }
      const source = !latest ? "ai_draft" : "ai_edit";
      const result = await dbRpc(
        "contracts/turn:upsert_sections",
        () =>
          supabase.rpc("create_contract_version", {
            p_contract_id: contractId,
            p_sections: merged,
            p_source: source,
            p_idempotency_key: idempotencyKey,
          }),
        createContractVersionResultSchema,
      );

      if (!result.ok) {
        // Modele tek bir teknik etiket gider; sistem prompt'u (src/lib/ai/prompts.ts)
        // ona göre yazılı ve modelin ödeme ya da paket gibi bir sebep uydurmasını
        // açıkça yasaklıyor — 2026-09-11'de "paketinizi yükseltin" demişti, oysa
        // gerçek hata 42702 idi. Ham hata + reference kodu dbRpc tarafından
        // zaten sunucu loguna yazılıyor.
        return { output: "save_failed", isError: true };
      }

      return { output: "ok", updatedSections: merged };
    }

    default:
      return { output: `unknown_tool: ${toolCall.name}`, isError: true };
  }
}

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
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
import { sectionsSchema, upsertSections, type ContractSections } from "@/lib/contracts/schema";
import { routing } from "@/i18n/routing";
import {
  uuidSchema,
  createContractVersionResultSchema,
  consumeCreditsResultSchema,
  contractOperationQuotaResultSchema,
} from "@/lib/db/schemas";
import { aiEnabledFor, toContractOrigin } from "@/lib/credits/operations";
import { dbRpc, dbResultToResponse, withApiErrors } from "@/lib/db/safe";
import { isBillingExempt } from "@/lib/credits/billing-exempt";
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

const turnRequestSchema = z.object({
  message: z.string().trim().min(1).max(MAX_MESSAGE_LENGTH),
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
 * Güvenlik sertleştirmesi: kredi düşümü + sürüm yazımı artık TEK
 * `create_contract_version` RPC'sinde (B6 — telafisiz kredi kaybı kapatıldı,
 * B5 — idempotency anahtarı ile çift harcama önlendi). LLM çağrısından
 * ÖNCE bir `can_afford` ön kapısı var (B7 — bakiyesi sıfır bir workspace
 * artık ücretsiz LLM token'ı yakamaz).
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
    .select("id, workspace_id, contract_type, status, origin")
    .eq("id", contractId)
    .maybeSingle();

  if (contractError) {
    return Response.json({ error: "generic" }, { status: 500 });
  }
  if (!contract) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  const { data: membership } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", contract.workspace_id)
    .eq("user_id", userId)
    .maybeSingle();

  if (!membership || !["admin", "editor"].includes(membership.role)) {
    return Response.json({ error: "unauthorized" }, { status: 403 });
  }

  /**
   * ŞABLON KATMANI AI KAPSAMAZ (fiyat kararı 2026-09-15). Şablondan doğan
   * sözleşmenin PDF'i 3 kredi, AI ile üretilenin 10 — aradaki farkın karşılığı
   * tam olarak bu kapı.
   *
   * 403, 402 değil: para sorunu yok, kredi yüklemek bu kapıyı açmaz. 429 de
   * değil: kota dolmadı, durum kalıcı (contracts.origin DEĞİŞMEZ), yani tekrar
   * denemek hiçbir zaman işe yaramaz. İstemcide düğmeler zaten render
   * edilmiyor; bu kapı eski bir sekme ya da doğrudan istek içindir.
   *
   * İkinci kat DB'de: create_contract_version şablon origin'de 'manual'
   * dışındaki her kaynağı reddediyor (20260915110000).
   */
  if (!aiEnabledFor(toContractOrigin(contract.origin))) {
    return Response.json({ error: "ai_not_available" }, { status: 403 });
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
  const { message, locale } = parsedBody.data;

  const { data: history } = await supabase
    .from("contract_messages")
    .select("role, content")
    .eq("contract_id", contractId)
    .order("created_at", { ascending: true });

  const { data: latestVersion } = await supabase
    .from("contract_versions")
    .select("id, version_no, sections")
    .eq("contract_id", contractId)
    .order("version_no", { ascending: false })
    .limit(1)
    .maybeSingle();

  const currentSections: ContractSections = latestVersion
    ? (sectionsSchema.safeParse(latestVersion.sections).data ?? [])
    : [];
  let currentContractType = contract.contract_type;
  let latestVersionNo = latestVersion?.version_no ?? 0;

  /* Sözleşme başına tur sınırı (20260919120000). /interview, /draft, /review ve
     /suggest bu kapıdan geçiyordu; /turn geçmiyordu ve beş rotanın en pahalı
     şekline sahip olan oydu. Kapı can_afford'dan ÖNCE, çünkü ikisi farklı soru
     soruyor: bu "bu sözleşmede daha kaç tur kaldı", aşağıdaki "kullanıcı sonunda
     çıktının parasını ödeyebilir mi". Sayaç credit_ledger — aşağıdaki 0 kredilik
     'ai_turn' satırı o sayacın kendisi. */
  const quotaResult = await dbRpc(
    "contracts/turn:quota",
    () =>
      supabase.rpc("contract_operation_quota", {
        p_contract_id: contractId,
        p_operation: "ai_turn",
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

  // Ön uçuş kredi kapısı — LLM çağrılmadan ÖNCE.
  //
  // DİKKAT, kontrol edilen işlem bu turun işlemi DEĞİL: taslak üretimi ve
  // düzenleme 0 kredi (ücret PDF'te düşüyor, 20260910120000_pay_as_you_go.sql),
  // dolayısıyla `draft_generate`/`ai_edit` sorulsaydı kapı her zaman açık
  // olurdu ve sıfır bakiyeli bir hesap sınırsız OpenAI token'ı
  // yakabilirdi. Kapı "bu tur kaça mal olur"u değil, "kullanıcı sonunda
  // çıktının parasını ödeyebilir mi"yi sorar.
  //
  // 2026-09-15: o çıktının fiyatı artık sözleşmenin doğuş yoluna bağlı. Bu
  // rota yukarıdaki origin kapısından sonra yalnızca 'ai' sözleşmelerde
  // çalıştığı için sorulan işlem sabit `pdf_generate_ai` — eşik 10 kredi.
  /* Platform yöneticisi ücret ödemediği için bu ön kapı ona kapanmaz
     (bkz. lib/credits/billing-exempt.ts). Kapının sorusu "kullanıcı PDF'in
     bedelini ödeyebilecek mi" — muaf kullanıcı için cevabı her zaman evet. */
  if (!(await isBillingExempt())) {
    const affordResult = await dbRpc(
      "contracts/turn:can_afford",
      () => supabase.rpc("can_afford", { p_workspace_id: contract.workspace_id, p_operation: "pdf_generate_ai" }),
      z.boolean(),
    );
    if (!affordResult.ok) return dbResultToResponse(affordResult);
    if (!affordResult.data) {
      return Response.json({ error: "insufficient_credits" }, { status: 402 });
    }
  }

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
  // Bu POST çağrısının kendi mantıksal kimliği — istemci ileride
  // X-Idempotency-Key göndermeye başlarsa aynı retry aynı anahtarı taşır;
  // göndermiyorsa (bugünkü durum) burada üretilir ve YALNIZCA bu çağrı
  // için geçerlidir (gerçek ağ-seviyesi retry koruması istemci desteği
  // gerektirir — bkz. plan notu).
  const idemBase = request.headers.get("x-idempotency-key")?.slice(0, 128) || crypto.randomUUID();

  // Bu yol sonnet'te çalışır (provider/index.ts → TASK_MODELS.turn). Seçim
  // akış BAŞLAMADAN yapılır: yanlış yapılandırılmış bir env, ReadableStream
  // kurulmadan önce patlasın ve withApiErrors'a düşsün.
  const provider = getLlmProvider("turn");

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (event: TurnEvent) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };

      try {
        let sectionsState = currentSections;
        let finalText = "";
        const narrativeParts: string[] = [];

        for (let iteration = 0; iteration < MAX_TOOL_ITERATIONS; iteration++) {
          const system = [
            { text: buildSystemPrompt(locale), cacheable: true },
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
          // consume_credits mükerrer sayıp erken döner (credit_integrity.sql:86)
          // ama create_contract_version sürümü yine de yazar — sürüm var, defter
          // satırı yok. Sağlayıcının tool call id'si bir retry'da aynı gelmediği
          // için indeks kullanılıyor; kapatılması gereken çakışma tek istek içi.
          for (const [toolIndex, toolCall] of toolCalls.entries()) {
            const result = await executeTool({
              toolCall,
              supabase,
              contractId,
              currentSections: sectionsState,
              latestVersionNo,
              idempotencyKey: `${idemBase}:${iteration}:${toolIndex}`,
            });

            emit({ type: "tool", name: toolCall.name, input: toolCall.input });

            if (result.updatedSections) {
              sectionsState = result.updatedSections;
              latestVersionNo += 1;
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

        const persistedText = [finalText, ...narrativeParts].filter(Boolean).join("\n\n") ||
          (locale === "en" ? "Done." : "Tamamlandı.");

        await supabase
          .from("contract_messages")
          .insert({ contract_id: contractId, role: "assistant", content: persistedText });

        /* Kota sayacının defter satırı — LLM BAŞARILI olduktan sonra, /interview
           ile aynı sıra. 0 kredi: bakiyeyi hareket ettirmiyor, yalnızca
           contract_operation_quota'nın saydığı satırı yazıyor.
           MUAFİYET UYGULANMAZ (lib/credits/billing-exempt.ts başlığındaki kural):
           muaf hesabı buradan geçirmek sayacı körleştirir ve sınırı kaldırırdı. */
        const consumeResult = await dbRpc(
          "contracts/turn:consume_credits",
          () =>
            supabase.rpc("consume_credits", {
              p_workspace_id: contract.workspace_id,
              p_operation: "ai_turn",
              p_contract_id: contractId,
              p_idempotency_key: `${idemBase}:ai_turn`,
            }),
          consumeCreditsResultSchema,
        );
        /* Defter satırı yazılamazsa tur DÜŞÜRÜLMEZ: metin zaten üretildi ve
           kullanıcıya akıtıldı, kaydedildi. recordLlmUsage ile aynı disiplin —
           sayaç, ürettiği çıktıyı geri alamaz. Kaydı hata günlüğüne düşer. */
        if (!consumeResult.ok) {
          logAppError(
            "contracts/turn: ai_turn ledger",
            `${consumeResult.code} (${consumeResult.reference})`,
          );
        }

        emit({ type: "done" });
      } catch (error) {
        logAppError("contracts/turn", error);
        emit({ type: "error", message: "generic" });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8" },
  });
});

async function executeTool(params: {
  toolCall: LlmToolCall;
  supabase: Awaited<ReturnType<typeof createClient>>;
  contractId: string;
  currentSections: ContractSections;
  latestVersionNo: number;
  idempotencyKey: string;
}): Promise<{
  output: string;
  isError?: boolean;
  updatedSections?: ContractSections;
  contractType?: string;
  formRequirement?: string | null;
  narrative?: string;
}> {
  const { toolCall, supabase, contractId, currentSections, latestVersionNo, idempotencyKey } = params;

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

      // Birleştirilmiş TAM diziyi create_contract_version'a göndeririz,
      // kısmi diziyi değil — RPC her sürümü sıfırdan yazar.
      const merged = upsertSections(currentSections, parsed.data.sections, "ai");

      // Kredi düşümü + sürüm yazımı AYNI transaction'da (B6): biri olmadan
      // diğeri olmaz. version_no de RPC içinde kilitli hesaplanır (B5/yarış).
      // İlk sürüm "ai_draft" (draft_generate maliyeti), sonrakiler "ai_edit"
      // (bugüne kadarki davranışla birebir aynı ayrım).
      const source = latestVersionNo === 0 ? "ai_draft" : "ai_edit";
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
        // İki etiket BİLEREK ayrı tutuluyor: sistem prompt'u (src/lib/ai/prompts.ts)
        // tam olarak bu ikisine göre yazılı. Tek bir "db_error" etiketi
        // verildiğinde model elindeki TEK hata senaryosunu (kredi) uydurup
        // kullanıcıya "paketinizi yükseltin" diyordu — oysa gerçek hata 42702
        // (create_contract_version'daki isim çakışması) idi ve bakiye yerindeydi
        // (2026-09-11). Ham hata + reference kodu dbRpc tarafından zaten sunucu
        // loguna yazılıyor; modele giden etiket yalnızca "ne söylenmeli"yi seçer.
        return {
          output: result.code === "insufficient_credits" ? "insufficient_credits" : "save_failed",
          isError: true,
        };
      }

      return { output: "ok", updatedSections: merged };
    }

    default:
      return { output: `unknown_tool: ${toolCall.name}`, isError: true };
  }
}

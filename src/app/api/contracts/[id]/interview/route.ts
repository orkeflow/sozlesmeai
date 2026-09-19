import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { getLlmProvider } from "@/lib/ai/provider";
import { recordLlmUsage } from "@/lib/ai/usage";
import { INTERVIEW_TOOL, interviewStepInputSchema } from "@/lib/ai/interview-tool";
import { buildInterviewSystemBlocks } from "@/lib/ai/interview-prompts";
import {
  computeReadiness,
  decideNextStep,
  interviewStateSchema,
  mergeInterviewStep,
  resolveQuestionField,
  toContractTypeCode,
  MAX_INTERVIEW_QUESTIONS,
  type InterviewState,
} from "@/lib/contracts/interview";
import { routing } from "@/i18n/routing";
import {
  uuidSchema,
  consumeCreditsResultSchema,
  contractOperationQuotaResultSchema,
} from "@/lib/db/schemas";
import { aiEnabledFor, toContractOrigin } from "@/lib/credits/operations";
import { dbRpc, dbResultToResponse, withApiErrors } from "@/lib/db/safe";
import { isBillingExempt } from "@/lib/credits/billing-exempt";
import { logAppError } from "@/lib/dev/error-log";

export const dynamic = "force-dynamic";
/**
 * Vercel fonksiyon süresi. Varsayılan sınır bu iş için yetersiz: görüşme turu kısa ama sağlayıcı gecikmesi 5-30 sn arasında.
 * `maxDuration` ayarlanmazsa istek sağlayıcı cevap vermeden kesilir ve
 * kullanıcı sebebi anlaşılmayan bir hata görür.
 *
 * Vercel dışı bir ortamda (VPS/Docker) bu satırın hiçbir etkisi yoktur.
 */
export const maxDuration = 60;


const MAX_ANSWER_LENGTH = 4000;

const interviewRequestSchema = z.object({
  answer: z.string().trim().min(1).max(MAX_ANSWER_LENGTH),
  locale: z.enum(routing.locales).default(routing.defaultLocale),
  /** İstemcinin elindeki sürüm — iyimser eşzamanlılık (bkz. aşağısı). */
  revision: z.number().int().min(0),
});

/**
 * POST /api/contracts/[id]/interview — görüşme motorunun bir turu.
 *
 * İSKELET `/suggest`TEN KOPYALANDI, `/turn`dan DEĞİL. İki gerekçe:
 *
 * 1. Dönen şey tek bir yapılandırılmış nesne (spec §17); akıtılacak düzyazı
 *    yok. NDJSON akışı burada hiçbir şey kazandırmaz ve HTTP durum kodlarını
 *    KAYBETTİRİR — `/turn` 200 dönüp gövdenin içinde `{type:"error"}`
 *    yolluyor, istemcinin 402/409/429'u ayırt edememesinin sebebi tam da bu.
 * 2. `/turn`ün kullanıcı mesajını modele hiç göndermeme hatası (H0'da
 *    düzeltildi) geçmişi DB'den okuyup son turu unutmaktan doğuyordu. Burada
 *    o şekil yok: cevap istek gövdesiyle geliyor ve `messages` dizisi
 *    transkriptten + BU cevaptan elle kuruluyor. Cevabın state'e yazılması
 *    LLM çağrısından SONRA — yani ne iki kez girer ne de hiç girmez.
 *
 * `/suggest`ten TEK ANLAMLI FARK: onun `no_draft` kapısı (en az bir
 * `contract_versions` satırı şart) buraya KOPYALANMAZ. Görüşme, tanımı gereği
 * hiç sürüm yokken çalışır.
 *
 * EŞZAMANLILIK: state read-modify-write ve LLM çağrısı tam ortasında (5-30 sn).
 * Satır kilidi bir havuz bağlantısını o süre boyunca tutardı; yeniden okuma
 * ise birleştiremez (yeni state, eskisinden türetilmiş bütünsel bir çıktı).
 * O yüzden çakışma FARK EDİLİYOR: yazma `revision` eşleşmesiyle yapılıyor,
 * sıfır satır dönerse 409. Ezilen turun defter satırı yazılmış kalır — token
 * yandıysa sayılır (mevcut iade doktrini).
 */
export const POST = withApiErrors("contracts/interview", async function POST(
  request: Request,
  ctx: RouteContext<"/api/contracts/[id]/interview">,
) {
  const { id: rawContractId } = await ctx.params;
  const parsedId = uuidSchema.safeParse(rawContractId);
  if (!parsedId.success) {
    return Response.json({ error: "invalid_input" }, { status: 400 });
  }
  const contractId = parsedId.data;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return Response.json({ error: "invalid_body" }, { status: 400 });
  }
  const parsedBody = interviewRequestSchema.safeParse(rawBody);
  if (!parsedBody.success) {
    return Response.json({ error: "invalid_input" }, { status: 400 });
  }
  const { answer, locale, revision } = parsedBody.data;

  const supabase = await createClient();

  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub as string | undefined;
  if (!userId) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const { data: contract } = await supabase
    .from("contracts")
    .select("id, workspace_id, contract_type, origin")
    .eq("id", contractId)
    .maybeSingle();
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

  const { data: row } = await supabase
    .from("contract_interviews")
    .select("state, revision")
    .eq("contract_id", contractId)
    .maybeSingle();
  // Satırın yokluğu bir hata değil, bir SEÇİM: bu sözleşme görüşme yolundan
  // geçmiyor (şablondan doğmuş ya da motor gelmeden önce açılmış).
  if (!row) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }
  if (row.revision !== revision) {
    return Response.json({ error: "stale_state", revision: row.revision }, { status: 409 });
  }

  const parsedState = interviewStateSchema.safeParse(row.state);
  if (!parsedState.success) {
    // Şema sürümü ilerlemiş ya da satır bozulmuş. 500 DEĞİL: kullanıcının
    // yapabileceği bir şey var (baştan başlamak) ve arayüz bunu ayırt etmeli.
    return Response.json({ error: "state_unreadable" }, { status: 409 });
  }
  const state: InterviewState = parsedState.data;

  /* Sözleşme başına çalıştırma sınırı — gerekçe için bkz. review/route.ts.
     Buradaki sınır (14) MAX_INTERVIEW_QUESTIONS'tan (12) farklı ve olması
     gerektiği gibi: defter TURLARI sayıyor, ürün sınırı SORULARI. */
  const quotaResult = await dbRpc(
    "contracts/interview:quota",
    () =>
      supabase.rpc("contract_operation_quota", {
        p_contract_id: contractId,
        p_operation: "interview_turn",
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

  // Görüşme turu 0 kredi, o yüzden kapı PDF'in işlemini sorar: "kullanıcı
  // sonunda çıktının parasını ödeyebilir mi". turn/review/suggest ile aynı
  // gerekçe — sıfır bakiyeli bir hesap sınırsız sağlayıcı token'ı yakmasın.
  //
  // 2026-09-15'ten beri eşik 1 değil 10 KREDİ: görüşme yalnızca AI yolunda
  // çalışıyor (yukarıdaki origin kapısı) ve o yolun PDF'i 10 kredi. Yani
  // bakiyesi 4 olan bir kullanıcı görüşmeyi hiç başlatamaz — doğru davranış:
  // sonunda PDF'i alamayacak bir görüşmede yanan token saf zarar.
  /* Platform yöneticisi ücret ödemediği için bu ön kapı ona kapanmaz
     (bkz. lib/credits/billing-exempt.ts). Kapının sorusu "kullanıcı PDF'in
     bedelini ödeyebilecek mi" — muaf kullanıcı için cevabı her zaman evet. */
  if (!(await isBillingExempt())) {
    const affordResult = await dbRpc(
      "contracts/interview:can_afford",
      () => supabase.rpc("can_afford", { p_workspace_id: contract.workspace_id, p_operation: "pdf_generate_ai" }),
      z.boolean(),
    );
    if (!affordResult.ok) return dbResultToResponse(affordResult);
    if (!affordResult.data) {
      return Response.json({ error: "insufficient_credits" }, { status: 402 });
    }
  }

  const code = toContractTypeCode(state.contractType ?? contract.contract_type);
  const readiness = computeReadiness(code, state);
  const decision = decideNextStep(code, state);

  let nextState: InterviewState;
  try {
    const result = await getLlmProvider("interview").createMessage({
      system: buildInterviewSystemBlocks({ locale, code, state, readiness, decision }),
      tools: [INTERVIEW_TOOL],
      // Çıktı tek bir yapılandırılmış çağrı — ama bu tavan onu TEK BAŞINA
      // ölçmüyor: Anthropic'te düşünme token'ları da `max_tokens`a sayılıyor.
      // Buradaki eski 4000, OpenAI'ın `max_completion_tokens`i içindi; adaptif
      // düşünmeyle birlikte araç yayınlanmadan tavana çarpma riski taşıyor
      // (stop_reason "max_tokens" → toolCalls boş → aşağıda 500 generic).
      // Harcamayı asıl sınırlayan şey artık `effort: "low"` (TASK_MODELS);
      // 8000 buna rağmen duran bir tavan.
      maxTokens: 8000,
      messages: [
        ...state.transcript.map((t) =>
          t.role === "user"
            ? ({ role: "user" as const, content: t.text })
            : ({ role: "assistant" as const, text: t.text, toolCalls: [] }),
        ),
        { role: "user" as const, content: answer },
      ],
    });

    await recordLlmUsage(result.usage, {
      workspaceId: contract.workspace_id,
      contractId,
      operation: "interview",
    });

    const toolCall = result.toolCalls[0];
    if (!toolCall) {
      return Response.json({ error: "generic" }, { status: 500 });
    }
    const parsedStep = interviewStepInputSchema.safeParse(toolCall.input);
    if (!parsedStep.success) {
      return Response.json({ error: "generic" }, { status: 500 });
    }

    // SUNUCU TARAFI "TEKRAR SORMA" KİLİDİ. Model zaten sorulmuş ya da
    // registry'nin tanımadığı bir alan önerirse motorun kendi seçimine
    // düşülür. §3.2 ürünün tek çekirdek vaadi ve bir prompt kuralı yalnızca
    // tavsiyedir.
    const askedField =
      decision.kind === "ask"
        ? resolveQuestionField(code, state, parsedStep.data.questionField)
        : null;

    nextState = mergeInterviewStep(state, parsedStep.data, askedField, answer);
  } catch (error) {
    logAppError("contracts/interview", error);
    return Response.json({ error: "generic" }, { status: 500 });
  }

  // Durum MODELDEN değil, birleştirilmiş state'ten hesaplanıyor — spec §16
  // aksi hâlde dekorasyon olurdu.
  const nextCode = toContractTypeCode(nextState.contractType);
  const nextReadiness = computeReadiness(nextCode, nextState);
  const nextDecision = decideNextStep(nextCode, nextState);
  nextState = {
    ...nextState,
    status: nextDecision.kind === "ready" ? "ready_for_draft" : "interviewing",
  };

  const { data: updated, error: updateError } = await supabase
    .from("contract_interviews")
    .update({ state: nextState, revision: revision + 1 })
    .eq("contract_id", contractId)
    .eq("revision", revision)
    .select("revision")
    .maybeSingle();
  if (updateError) {
    return Response.json({ error: "generic" }, { status: 500 });
  }
  if (!updated) {
    // Biz LLM'i beklerken başka bir tur yazmış. Token yandı, defter satırı
    // aşağıda yine de yazılır.
    return Response.json({ error: "stale_state" }, { status: 409 });
  }

  // Tür kesinleştiyse sözleşmeye de yazılır: `/suggest` ve taslak motoru
  // `contracts.contract_type` üzerinden `section_keys` okuyor.
  if (nextState.contractType && nextState.contractType !== contract.contract_type) {
    await supabase
      .from("contracts")
      .update({ contract_type: nextState.contractType })
      .eq("id", contractId);
  }

  // Defter satırı LLM BAŞARILI olduktan sonra. `/review`un tersine önce state
  // yazılıyor, sonra kredi: burada kalıcılaşan şey 0 maliyetli denetim
  // satırından daha değerli ve yazma adımının gerçekçi bir başarısızlık yolu
  // yok (üyelik doğrulandı, maliyet 0). Bunu `/review`a benzetmek için
  // ters çevirmeyin.
  const consumeResult = await dbRpc(
    "contracts/interview:consume_credits",
    () =>
      supabase.rpc("consume_credits", {
        p_workspace_id: contract.workspace_id,
        p_operation: "interview_turn",
        p_contract_id: contractId,
        p_idempotency_key: crypto.randomUUID(),
      }),
    consumeCreditsResultSchema,
  );
  if (!consumeResult.ok) return dbResultToResponse(consumeResult);

  return Response.json({
    revision: updated.revision,
    status: nextState.status,
    contractType: nextState.contractType,
    question:
      nextDecision.kind === "ask" && nextState.interview.lastQuestion
        ? {
            text: nextState.interview.lastQuestion,
            field: nextState.interview.lastQuestionField,
            inputType: nextDecision.field.inputType,
          }
        : null,
    readiness: {
      score: nextReadiness.score,
      requiredComplete: nextReadiness.requiredComplete,
      blockers: nextReadiness.blockers.map((f) => ({ id: f.id, labelKey: f.labelKey })),
      warnings: nextReadiness.warnings.map((f) => ({ id: f.id, labelKey: f.labelKey })),
    },
    questionCount: nextState.interview.questionCount,
    maxQuestions: MAX_INTERVIEW_QUESTIONS,
  });
});

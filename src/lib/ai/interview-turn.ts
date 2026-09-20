import "server-only";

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
  type FieldInputType,
  type InterviewState,
} from "@/lib/contracts/interview";
import { consumeCreditsResultSchema, contractOperationQuotaResultSchema } from "@/lib/db/schemas";
import { PDF_OPERATION } from "@/lib/credits/operations";
import { dbRpc } from "@/lib/db/safe";
import { isBillingExempt } from "@/lib/credits/billing-exempt";
import { logAppError } from "@/lib/dev/error-log";
import type { AppLocale } from "@/i18n/routing";

/**
 * GÖRÜŞME TURU — tek gövde, iki çağıran.
 *
 * Bu modül `POST /api/contracts/[id]/interview`in gövdesiydi; rota artık ince
 * bir HTTP sarmalayıcı. Çıkarılmasının sebebi `createContractAction`:
 * `/contracts/new`in "Anlatarak" sekmesinde yazılan ilk cümlenin
 * `/contracts/[id]`ye taşınması gerekiyor ve denenen iki yol da eleniyor.
 *
 * 1. TRANSCRIPT'E TOHUMLAYIP İSTEMCİDE OTOMATİK GÖNDERMEK: `mergeInterviewStep`
 *    cevabı transcript'e YENİDEN ekler, yani aynı cümle kalıcı transcript'te
 *    iki kez durur. Üstüne `useEffect` tabanlı otomatik gönderim StrictMode'da
 *    iki kez ateşlenir; ikincisi 409 `stale_state` alır ama SAĞLAYICI TOKEN'I
 *    ZATEN YANMIŞTIR — bir kilit değişkeni bunu yalnızca çoğu zaman engeller.
 * 2. SORGU PARAMETRESİYLE TAŞIMAK: serbest metnin uzunluğu ve tarayıcı
 *    geçmişine sızması.
 *
 * Üçüncü yol — ilk turu sunucuda, yönlendirmeden önce koşturmak — ikisini de
 * doğurmuyor ve kullanıcıyı ilk sorusu sorulmuş, olguları çıkarılmış bir
 * ekrana indiriyor.
 *
 * ROTA DAVRANIŞI DEĞİŞMEDİ: kapı sırası, durum kodları ve 200 gövdesi birebir
 * aynı. `InterviewWorkspace`in `fetch`i bu değişiklikten haberdar değil.
 */

export const MAX_ANSWER_LENGTH = 4000;

/** Rotanın gövde şeması ve sunucu eyleminin ilk mesaj doğrulaması aynı sınır. */
export const interviewAnswerSchema = z.string().trim().min(1).max(MAX_ANSWER_LENGTH);

/** Rotanın bugünkü 200 gövdesi — birebir. */
export type InterviewTurnData = {
  revision: number;
  status: InterviewState["status"];
  contractType: string | null;
  question: { text: string; field: string | null; inputType: FieldInputType } | null;
  readiness: {
    score: number;
    requiredComplete: boolean;
    blockers: { id: string; labelKey: string }[];
    warnings: { id: string; labelKey: string }[];
  };
  questionCount: number;
  maxQuestions: number;
};

export type InterviewTurnResult =
  | { ok: true; data: InterviewTurnData }
  /** `extra` yanıt gövdesine yayılır (`reference`, `revision`, `used`/`quota`). */
  | { ok: false; error: string; status: number; extra?: Record<string, unknown> };

export async function runInterviewTurn({
  contractId,
  answer,
  locale,
  revision,
}: {
  contractId: string;
  answer: string;
  locale: AppLocale;
  revision: number;
}): Promise<InterviewTurnResult> {
  const supabase = await createClient();

  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub as string | undefined;
  if (!userId) {
    return { ok: false, error: "unauthorized", status: 401 };
  }

  const { data: contract } = await supabase
    .from("contracts")
    .select("id, workspace_id, contract_type")
    .eq("id", contractId)
    .maybeSingle();
  if (!contract) {
    return { ok: false, error: "not_found", status: 404 };
  }

  const { data: membership } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", contract.workspace_id)
    .eq("user_id", userId)
    .maybeSingle();
  if (!membership || !["admin", "editor"].includes(membership.role)) {
    return { ok: false, error: "unauthorized", status: 403 };
  }


  const { data: row } = await supabase
    .from("contract_interviews")
    .select("state, revision")
    .eq("contract_id", contractId)
    .maybeSingle();
  // Satırın yokluğu bir hata değil, bir SEÇİM: bu sözleşme görüşme yolundan
  // geçmiyor (şablondan doğmuş ya da motor gelmeden önce açılmış).
  if (!row) {
    return { ok: false, error: "not_found", status: 404 };
  }
  if (row.revision !== revision) {
    return { ok: false, error: "stale_state", status: 409, extra: { revision: row.revision } };
  }

  const parsedState = interviewStateSchema.safeParse(row.state);
  if (!parsedState.success) {
    // Şema sürümü ilerlemiş ya da satır bozulmuş. 500 DEĞİL: kullanıcının
    // yapabileceği bir şey var (baştan başlamak) ve arayüz bunu ayırt etmeli.
    return { ok: false, error: "state_unreadable", status: 409 };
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
  if (!quotaResult.ok) return dbFailure(quotaResult);
  const quota = quotaResult.data[0];
  if (!quota?.allowed) {
    return {
      ok: false,
      error: "operation_limit_reached",
      status: 429,
      extra: { used: quota?.used ?? 0, quota: quota?.quota ?? 0 },
    };
  }

  // Görüşme turu 0 kredi, o yüzden kapı PDF'in işlemini sorar: "kullanıcı
  // sonunda çıktının parasını ödeyebilir mi". turn/review/suggest ile aynı
  // gerekçe — sıfır bakiyeli bir hesap sınırsız sağlayıcı token'ı yakmasın.
  //
  // Eşik 1 değil 5 KREDİ, yani PDF'in tam fiyatı: bakiyesi 4 olan bir kullanıcı
  // görüşmeyi hiç başlatamaz — doğru davranış, çünkü sonunda PDF'i alamayacak
  // bir görüşmede yanan token saf zarar.
  /* Platform yöneticisi ücret ödemediği için bu ön kapı ona kapanmaz
     (bkz. lib/credits/billing-exempt.ts). Kapının sorusu "kullanıcı PDF'in
     bedelini ödeyebilecek mi" — muaf kullanıcı için cevabı her zaman evet. */
  if (!(await isBillingExempt())) {
    const affordResult = await dbRpc(
      "contracts/interview:can_afford",
      () =>
        supabase.rpc("can_afford", {
          p_workspace_id: contract.workspace_id,
          p_operation: PDF_OPERATION,
        }),
      z.boolean(),
    );
    if (!affordResult.ok) return dbFailure(affordResult);
    if (!affordResult.data) {
      return { ok: false, error: "insufficient_credits", status: 402 };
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
      return { ok: false, error: "generic", status: 500 };
    }
    const parsedStep = interviewStepInputSchema.safeParse(toolCall.input);
    if (!parsedStep.success) {
      return { ok: false, error: "generic", status: 500 };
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
    return { ok: false, error: "generic", status: 500 };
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
    return { ok: false, error: "generic", status: 500 };
  }
  if (!updated) {
    // Biz LLM'i beklerken başka bir tur yazmış. Token yandı, defter satırı
    // aşağıda yine de yazılır.
    return { ok: false, error: "stale_state", status: 409 };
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
  if (!consumeResult.ok) return dbFailure(consumeResult);

  return {
    ok: true,
    data: {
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
    },
  };
}

/**
 * `dbResultToResponse` ile AYNI durum eşlemesi. Burada `Response` kurulamaz,
 * çünkü çağıranlardan biri bir rota değil, bir sunucu eylemi.
 */
const STATUS_BY_CODE: Record<string, number> = {
  unauthorized: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  invalid_input: 400,
  insufficient_credits: 402,
  generic: 500,
};

function dbFailure(result: { ok: false; code: string; reference: string }): InterviewTurnResult {
  return {
    ok: false,
    error: result.code,
    status: STATUS_BY_CODE[result.code] ?? 500,
    extra: { reference: result.reference },
  };
}

import "server-only";

import { getTranslations } from "next-intl/server";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { getLlmProvider } from "@/lib/ai/provider";
import { recordLlmUsage } from "@/lib/ai/usage";
import { INTERVIEW_TOOL, interviewStepInputSchema } from "@/lib/ai/interview-tool";
import { buildInterviewSystemBlocks } from "@/lib/ai/interview-prompts";
import {
  computeReadiness,
  decideNextStep,
  decisionTarget,
  interviewStateSchema,
  mergeInterviewStep,
  resolveAskedTarget,
  toContractTypeCode,
  type ContractTypeCode,
  MAX_INTERVIEW_QUESTIONS,
  type AskedTarget,
  type FieldInputType,
  type InterviewDecision,
  type InterviewState,
  type JsonValue,
} from "@/lib/contracts/interview";
import { guidedFields, nextGuidedField } from "@/lib/contracts/interview/guided";
import { contractOperationQuotaResultSchema } from "@/lib/db/schemas";
import { dbRpc } from "@/lib/db/safe";
import { stripNul } from "@/lib/strip-nul";
import { logAppError } from "@/lib/dev/error-log";
import type { AppLocale } from "@/i18n/routing";

/**
 * GÖRÜŞME TURU — tek gövde, iki çağıran.
 *
 * Bu modül `POST /api/contracts/[id]/interview`in gövdesiydi; rota artık ince
 * bir HTTP sarmalayıcı. Çıkarılmasının sebebi `createContractAction`:
 * `/contracts/new`in giriş kutusunda yazılan ilk cümlenin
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
export const interviewAnswerSchema = z.string().overwrite(stripNul).trim().min(1).max(MAX_ANSWER_LENGTH);

/**
 * Rotanın 200 gövdesi. Son üç alan sonradan EKLENDİ (mevcutlar aynı):
 *
 * - `decision` — motorun bir sonraki kararı; master prompt'un `action`ının
 *   (ASK_QUESTION / CLARIFY_CONTRADICTION / GENERATE_DRAFT) karşılığı. Panel
 *   "soru sınırı" durumunu bundan okuyor, sayaçtan değil: sorulacak alan
 *   kalmadığında da `capped` dönüyor.
 * - `facts` — birleştirilmiş olgu değerleri. Bu olmadan "Toplanan bilgiler"
 *   listesi sayfa yenilenene kadar hiç dolmuyordu.
 * - `contradictions` — açık çelişkiler; taslağı bloke ettikleri için ekranda
 *   görünmeleri gerekiyor.
 */
export type InterviewTurnData = {
  state: InterviewState;
  revision: number;
  status: InterviewState["status"];
  contractType: string | null;
  decision: InterviewDecision["kind"];
  facts: Record<string, JsonValue>;
  contradictions: { fields: string[]; values: JsonValue[] }[];
  /** `kind`: bu turda sorulan şey — yeni alan mı, çelişki netleştirmesi mi. */
  question: { kind: "field" | "clarify"; text: string; field: string | null; inputType: FieldInputType } | null;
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
  resetPurpose = false,
}: {
  contractId: string;
  answer: string;
  locale: AppLocale;
  revision: number;
  resetPurpose?: boolean;
}): Promise<InterviewTurnResult> {
  const supabase = await createClient();

  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub as string | undefined;
  if (!userId) {
    return { ok: false, error: "unauthorized", status: 401 };
  }

  const { data: contract, error: contractError } = await supabase
    .from("contracts")
    .select("id, workspace_id, contract_type")
    .eq("id", contractId)
    .maybeSingle();
  if (contractError) return readFailed("contract", contractError);
  if (!contract) {
    return { ok: false, error: "not_found", status: 404 };
  }

  const { data: membership, error: membershipError } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", contract.workspace_id)
    .eq("user_id", userId)
    .maybeSingle();
  if (membershipError) return readFailed("membership", membershipError);
  if (!membership || !["admin", "editor"].includes(membership.role)) {
    return { ok: false, error: "unauthorized", status: 403 };
  }

  const { data: row, error: rowError } = await supabase
    .from("contract_interviews")
    .select("state, revision")
    .eq("contract_id", contractId)
    .maybeSingle();
  // Satırın yokluğu bir hata değil, bir SEÇİM: bu sözleşme görüşme yolundan
  // geçmiyor (şablondan doğmuş ya da motor gelmeden önce açılmış).
  if (rowError) return readFailed("row", rowError);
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
  const previous = parsedState.data;
  if (previous.status === "draft_ready") return { ok: false, error: "invalid_input", status: 400 };
  if (previous.guided?.draftLockUntil && previous.guided.draftLockUntil > Date.now()) return { ok: false, error: "stale_state", status: 409 };
  if (previous.guided && previous.guided.confirmed && !resetPurpose) return { ok: false, error: "invalid_input", status: 400 };
  const state: InterviewState = resetPurpose && previous.guided ? {
    ...previous, contractType: null, contractTypeConfidence: 0,
    parties: [], facts: {}, assumptions: [], ambiguities: [], transcript: [],
    interview: { questionCount: 0, askedFields: [], lastQuestion: null, lastQuestionField: null },
    guided: { ...previous.guided, purpose: answer, confirmed: false, deferred: [], history: [], currentField: null },
  } : previous;

  /* Sözleşme başına çalıştırma sınırı — gerekçe için bkz. review/route.ts.
     Buradaki sınır (14) MAX_INTERVIEW_QUESTIONS'tan (12) farklı ve olması
     gerektiği gibi: defter TURLARI sayıyor, ürün sınırı SORULARI.
     Atomik ayırma (20261009120000): sayaç satırı sağlayıcı çağrısından ÖNCE
     yazılır; aynı revizyonla gelen eşzamanlı turlar ve 409 kaybedenleri de
     sayılır (token'ları yanmıştır). */
  const quotaResult = await dbRpc(
    "contracts/interview:reserve",
    () =>
      supabase.rpc("reserve_contract_operation", {
        p_contract_id: contractId,
        p_operation: "interview_turn",
        p_idempotency_key: crypto.randomUUID(),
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

  /* Ödeme kapısı YOK: bu işlem ücretsiz. Sağlayıcı harcamasının tek sınırı
     yukarıdaki sözleşme başına kota (operation_limits.per_contract_limit). */

  const code = toContractTypeCode(state.contractType ?? contract.contract_type);
  const readiness = computeReadiness(code, state);
  const decision = decideNextStep(code, state);

  let nextState: InterviewState;
  let asked: AskedTarget | null;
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
        // Son MAX_TRANSCRIPT_REPLAY giriş: state istemciden de yazılabildiği için
        // transcript sınırsız büyüyebilir; prompt büyümesin.
        ...replayTranscript(state.transcript).map((t) =>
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

    // SUNUCU TARAFI "TEKRAR SORMA" KİLİDİ — kullanıcının bu turdaki cevabı
    // İŞLENDİKTEN SONRA. Önce soru kaydı olmadan birleştirilir (olgular,
    // çelişkiler, tür), sonra modelin sorduğu hedef o duruma göre doğrulanır:
    // bu turda cevaplanan alan artık sorulabilir değildir, bu turda doğan
    // çelişki ise netleştirilebilir. Hedef geçersizse modelin metni ATILIR ve
    // motorun kendi hedefi için deterministik bir soru yazılır — metin ile
    // kaydedilen alan asla ayrışmaz. Ayrıntısı `resolveAskedTarget`te.
    const step = parsedStep.data;
    const provisional = mergeInterviewStep(state, step, null, answer);
    const turnCode = toContractTypeCode(provisional.contractType ?? contract.contract_type);
    const turnDecision = decideNextStep(turnCode, provisional);

    asked = null;
    let questionText = step.questionText;
    if (turnDecision.kind === "ask" || turnDecision.kind === "clarify") {
      asked = questionText?.trim()
        ? resolveAskedTarget(turnCode, provisional, step.questionField)
        : null;
      if (!asked) {
        asked = decisionTarget(turnCode, turnDecision);
        questionText = asked ? await fallbackQuestion(state.language, turnCode, provisional, asked) : null;
      }
    }

    nextState = mergeInterviewStep(state, { ...step, questionText }, asked, answer);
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
  if (nextState.guided) {
    const tTypes = await getTranslations({ locale, namespace: "dashboard.newContract.types" });
    const title = nextCode ? tTypes(nextCode) : "Yeni sözleşme";
    const valid = new Set(guidedFields(nextState).map(f => f.id));
    // Retain compatible user answers when the purpose changes, never old model-derived assumptions.
    if (resetPurpose) {
      for (const [id, fact] of Object.entries(previous.facts)) {
        if (valid.has(id) && fact.source === "user" && !nextState.facts[id]) nextState.facts[id] = fact;
      }
    }
    nextState.guided = { ...nextState.guided, title, currentField: nextGuidedField(nextState) };
    nextState.parties = [];
    nextState.status = "interviewing";
  }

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
    // Biz LLM'i beklerken başka bir tur yazmış. Token yandı; defter satırı
    // yukarıda, çağrıdan önce ayrıldı.
    return { ok: false, error: "stale_state", status: 409 };
  }

  // Tür kesinleştiyse sözleşmeye de yazılır: `/suggest` ve taslak motoru
  // `contracts.contract_type` üzerinden `section_keys` okuyor.
  if (nextState.guided || (nextState.contractType && nextState.contractType !== contract.contract_type)) {
    const { error: contractError } = await supabase
      .from("contracts")
      .update({ contract_type: nextState.contractType, ...(nextState.guided ? { title: nextState.guided.title } : {}) })
      .eq("id", contractId);
    if (contractError) return { ok: false, error: "generic", status: 500 };
  }

  return {
    ok: true,
    data: {
      state: nextState,
      revision: updated.revision,
      status: nextState.status,
      contractType: nextState.contractType,
      decision: nextDecision.kind,
      facts: Object.fromEntries(Object.entries(nextState.facts).map(([id, f]) => [id, f.value])),
      contradictions: nextReadiness.openAmbiguities.map((a) => ({ fields: a.fields, values: a.values })),
      // Soru bu turda SORULDU (`asked`), karar ise bir SONRAKİ tur için. Metin,
      // bir soru sorulduysa gösterilir — bir sonraki karar `capped` olsa bile
      // (son netleştirme sorusu kaybolmasın); yalnızca `ready`de gizlenir,
      // çünkü o noktada sorulan şey bloke etmeyen bir öneridir. Girdi tipi
      // SORULAN alanınki — eskiden `nextDecision.field`ten okunuyordu, o ise
      // bir sonraki turun alanı. Netleştirmede serbest metin: kullanıcı iki
      // değerden birini seçebilir ya da üçüncüsünü yazabilir.
      question:
        asked && nextDecision.kind !== "ready" && nextState.interview.lastQuestion
          ? {
              text: nextState.interview.lastQuestion,
              field: nextState.interview.lastQuestionField,
              kind: asked.kind,
              inputType: asked.kind === "field" ? asked.field.inputType : "text",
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

/** Modele geri verilen transcript penceresi (12 soru × 2 rol için bol pay). */
const MAX_TRANSCRIPT_REPLAY = 40;

function replayTranscript(transcript: InterviewState["transcript"]): InterviewState["transcript"] {
  if (transcript.length <= MAX_TRANSCRIPT_REPLAY) return transcript;
  const tail = transcript.slice(-MAX_TRANSCRIPT_REPLAY);
  // Kesilen pencere bir motor (asistan) satırıyla başlamasın.
  while (tail.length > 0 && tail[0].role !== "user") tail.shift();
  return tail;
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

/**
 * Modelin sorusu kullanılamadığında (hedefi geçersiz ya da metin boş) motorun
 * hedefi için DETERMİNİSTİK soru. Güzel değil ama doğru: metin ile kaydedilen
 * alan aynı şeyi söyler. Sözleşmenin dilinde (`state.language`), arayüzün
 * değil — model sorusu da o dilde yazılıyor.
 */
async function fallbackQuestion(
  language: AppLocale,
  code: ContractTypeCode | null,
  state: InterviewState,
  target: AskedTarget,
): Promise<string> {
  const t = await getTranslations({ locale: language, namespace: "dashboard.interview" });
  const label = target.field ? t(target.field.labelKey) : null;
  if (target.kind === "field") {
    return t("fallback.ask", { label: label ?? target.field.id });
  }
  const ambiguity = state.ambiguities[target.index];
  return t("fallback.clarify", {
    label: label ?? ambiguity?.fields.join(", ") ?? "",
    values: (ambiguity?.values ?? []).map((v) => formatFactValue(v, language)).join(" / "),
  });
}

/** Çelişki değerlerini soru metnine yazmak için: `{amount,currency}` → "25.000 TRY". */
function formatFactValue(value: JsonValue, language: AppLocale): string {
  if (value && typeof value === "object" && !Array.isArray(value) && typeof value.amount === "number") {
    const amount = value.amount.toLocaleString(language === "tr" ? "tr-TR" : "en-US");
    return typeof value.currency === "string" ? `${amount} ${value.currency}` : amount;
  }
  return typeof value === "string" ? value : JSON.stringify(value);
}

/** Okuma hatası "sözleşme yok" ya da "yetkin yok" değildir: 500 döner, kullanıcı tekrar dener. */
function readFailed(what: string, error: { code: string; message: string }): InterviewTurnResult {
  logAppError(`interview-turn: ${what} read`, error.code, error.message);
  return { ok: false, error: "generic", status: 500 };
}

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { getLlmProvider } from "@/lib/ai/provider";
import { recordLlmUsage } from "@/lib/ai/usage";
import { DRAFT_TOOL, buildDraftSystemBlocks, draftInputSchema } from "@/lib/ai/draft-tool";
import {
  computeReadiness,
  decideNextStep,
  interviewStateSchema,
  toContractTypeCode,
  type InterviewState,
} from "@/lib/contracts/interview";
import { sectionsSchema, upsertSections } from "@/lib/contracts/schema";
import { routing } from "@/i18n/routing";
import {
  uuidSchema,
  createContractVersionResultSchema,
  contractOperationQuotaResultSchema,
} from "@/lib/db/schemas";
import { DbError } from "@/lib/db/errors";
import { dbRpc, dbResultToResponse, withApiErrors } from "@/lib/db/safe";
import { logAppError } from "@/lib/dev/error-log";
import { guidedReady } from "@/lib/contracts/interview/guided";

export const dynamic = "force-dynamic";
/**
 * Vercel fonksiyon süresi. Varsayılan sınır bu iş için yetersiz: tek çağrıda claude-opus-5'ten tam bir sözleşme metni isteniyor.
 * `maxDuration` ayarlanmazsa istek sağlayıcı cevap vermeden kesilir ve
 * kullanıcı sebebi anlaşılmayan bir hata görür.
 *
 * Vercel dışı bir ortamda (VPS/Docker) bu satırın hiçbir etkisi yoktur.
 */
export const maxDuration = 60;

const draftRequestSchema = z.object({
  locale: z.enum(routing.locales).default(routing.defaultLocale),
  revision: z.number().int().min(0).optional(),
});

/**
 * POST /api/contracts/[id]/draft — görüşme bittiğinde taslağı üretir.
 *
 * Spec §18: görüşme motoru "ne eksik", bu motor "nasıl yazılmalı". Ayrı rota
 * olmasının somut sebepleri: farklı model (opus, bkz. TASK_MODELS), bir
 * mertebe farklı maliyet, farklı `maxTokens` ve farklı kota.
 *
 * ÜÇ KAPI ÖNEMLİ:
 *
 * 1. HAZIRLIK SUNUCUDA HESAPLANIYOR. Modelin kendi "hazırım" görüşü değil,
 *    `computeReadiness(...).requiredComplete`. Aksi hâlde spec §16 dekorasyon
 *    olurdu: model eksik zorunlu alanla taslağa geçebilirdi. Tek istisna
 *    motorun kendi kararı: sorulacak bir şey kalmadıysa (`capped`) ya da tur
 *    kotası bittiyse eksikler yer tutucuyla yazılır — aşağıda gerekçesi.
 * 2. Taslak yalnızca HİÇ SÜRÜMÜ OLMAYAN sözleşmede üretilir (aksi 409), ve
 *    `draft_generate` atomik olarak ayrılır — sözleşme başına 3 DENEME
 *    (20261009120000; önceden 1 başarı). Eski kapı sayacın `version_no = 1`
 *    eşlemesine dayanıyordu ve ilk sürümü elle yazılmış bir sözleşmede hiç
 *    işlemiyordu. Bu olmadan bir "yeniden üret" düğmesi sınırsız opus
 *    harcaması olurdu.
 * 3. `maxTokens: 16000` — 64000 DEĞİL. Opus'ta bu, çağrı başına sert bir
 *    çıktı maliyeti tavanı; 16k'ya sığmayan bir sözleşmeyi bu ürünün tek
 *    seferde üretmemesi gerekiyor.
 *
 * Sayaç satırı opus çağrısından ÖNCE `reserve_contract_operation` ile yazılır;
 * başarısız bir üretim de bir denemeyi tüketir.
 */
export const POST = withApiErrors("contracts/draft", async function POST(
  request: Request,
  ctx: RouteContext<"/api/contracts/[id]/draft">,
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
  const parsedBody = draftRequestSchema.safeParse(rawBody);
  if (!parsedBody.success) {
    return Response.json({ error: "invalid_input" }, { status: 400 });
  }
  const { locale } = parsedBody.data;

  const supabase = await createClient();

  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub as string | undefined;
  if (!userId) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const { data: contract, error: contractError } = await supabase
    .from("contracts")
    .select("id, workspace_id, contract_type")
    .eq("id", contractId)
    .maybeSingle();
  if (contractError) throw new DbError("contracts/draft: contract read", contractError);
  if (!contract) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  const { data: membership, error: membershipError } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", contract.workspace_id)
    .eq("user_id", userId)
    .maybeSingle();
  if (membershipError) throw new DbError("contracts/draft: membership read", membershipError);
  if (!membership || !["admin", "editor"].includes(membership.role)) {
    return Response.json({ error: "unauthorized" }, { status: 403 });
  }

  const { data: row, error: rowError } = await supabase
    .from("contract_interviews")
    .select("state, revision")
    .eq("contract_id", contractId)
    .maybeSingle();
  if (rowError) throw new DbError("contracts/draft: interview read", rowError);
  if (!row) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  /* Taslak sözleşmenin İLK sürümüdür. Sürüm zaten varsa (taslak üretildi, elle
     ya da şablonla yazıldı) bu rota bir şey üretmez: ekran zaten düzenleme
     modunda. Bu kapı olmadan ilk sürümü elle yazılmış bir sözleşmede /draft
     tekrar tekrar opus çağırabiliyordu (güvenlik denetimi 2026-10-09). */
  const { count: versionCount, error: versionCountError } = await supabase
    .from("contract_versions")
    .select("id", { count: "exact", head: true })
    .eq("contract_id", contractId);
  if (versionCountError) {
    return Response.json({ error: "generic" }, { status: 500 });
  }
  if ((versionCount ?? 0) > 0) {
    return Response.json({ error: "stale_state" }, { status: 409 });
  }

  const parsedState = interviewStateSchema.safeParse(row.state);
  if (!parsedState.success) {
    return Response.json({ error: "state_unreadable" }, { status: 409 });
  }
  const state: InterviewState = parsedState.data;
  if (state.guided && (parsedBody.data.revision !== row.revision || (state.guided.draftLockUntil ?? 0) > Date.now())) {
    return Response.json({ error: "stale_state" }, { status: 409 });
  }

  const code = toContractTypeCode(state.contractType ?? contract.contract_type);
  const readiness = computeReadiness(code, state);
  if (state.guided) {
    if (!guidedReady(state)) return Response.json({ error: "not_ready" }, { status: 400 });
  }

  /* Eksik zorunlu alanla taslak yalnızca motorun SORACAĞI BİR ŞEY
     KALMADIĞINDA yazılır: soru sınırı doldu / sorulacak alan kalmadı
     (`capped`) ya da `interview_turn` kotası bitti. Arayüz bu iki durumda
     "yine de taslağı oluşturabilirsin" diyordu ve bu kapı onu reddediyordu.
     Eksikler taslakta köşeli parantezli yer tutucu olur (PRD FR-04; taslak
     prompt'u eksik listesini ayrıca alıyor). Karar hâlâ SUNUCUDA ve motordan,
     modelin görüşünden değil; opus çağrısı `draft_generate` (3 deneme) ile sınırlı. */
  let draftable = readiness.requiredComplete || decideNextStep(code, state).kind === "capped";
  if (!draftable) {
    const turnQuota = await dbRpc(
      "contracts/draft:interview_quota",
      () =>
        supabase.rpc("contract_operation_quota", {
          p_contract_id: contractId,
          p_operation: "interview_turn",
        }),
      contractOperationQuotaResultSchema,
    );
    if (!turnQuota.ok) return dbResultToResponse(turnQuota);
    draftable = turnQuota.data[0]?.allowed === false;
  }
  if (!draftable) {
    return Response.json(
      {
        error: "not_ready",
        blockers: readiness.blockers.map((f) => ({ id: f.id, labelKey: f.labelKey })),
      },
      { status: 400 },
    );
  }

  /* Atomik ayırma (20261009120000): draft_generate satırı opus çağrısından
     ÖNCE yazılır, yani sınır (3) DENEMELERİ sayar — başarısız bir üretim
     yeniden denenebilir, eşzamanlı istekler sınırı aşamaz. Aynı anahtar
     create_contract_version'a geçer; oradaki kayıt bu satıra çarpıp no-op olur. */
  const draftRunKey = crypto.randomUUID();
  const quotaResult = await dbRpc(
    "contracts/draft:reserve",
    () =>
      supabase.rpc("reserve_contract_operation", {
        p_contract_id: contractId,
        p_operation: "draft_generate",
        p_idempotency_key: draftRunKey,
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

  // A revision-checked lease excludes guided edits and duplicate draft requests.
  let lockedRevision = row.revision;
  let draftSaved = false;
  if (state.guided) {
    const { data: lease, error } = await supabase.from("contract_interviews")
      .update({ state: { ...state, guided: { ...state.guided, draftLockUntil: Date.now() + 120_000 } }, revision: row.revision + 1 })
      .eq("contract_id", contractId).eq("revision", row.revision).select("revision").maybeSingle();
    if (error) return Response.json({ error: "generic" }, { status: 500 });
    if (!lease) return Response.json({ error: "stale_state" }, { status: 409 });
    lockedRevision = lease.revision;
  } else {
    // Eski görüşmede kilit alanı yok: revizyonu almak yeter, aynı revizyonla gelen ikinci istek 409 alır.
    const { data: lease, error } = await supabase.from("contract_interviews")
      .update({ revision: row.revision + 1 })
      .eq("contract_id", contractId).eq("revision", row.revision).select("revision").maybeSingle();
    if (error) throw new DbError("contracts/draft: lease", error);
    if (!lease) return Response.json({ error: "stale_state" }, { status: 409 });
    lockedRevision = lease.revision;
  }
  const draftFailure = (error: string) => Response.json({ error, ...(state.guided ? { revision: lockedRevision + 1 } : {}) }, { status: 500 });
  try {
    if (state.guided) {
      const { error } = await supabase.from("contracts").update({ title: state.guided.title, contract_type: state.contractType }).eq("id", contractId);
      if (error) return draftFailure("generic");
    }

    /* Ödeme kapısı YOK: bu işlem ücretsiz. Sağlayıcı harcamasının tek sınırı
       yukarıdaki sözleşme başına kota (operation_limits.per_contract_limit). */

    // `section_keys` DB'den okunuyor, TS'e kopyalanmıyor — `/suggest`in
    // yaptığının aynısı (suggest/route.ts). Şablondan doğan bir sözleşmede bu
    // liste şablonun madde anahtarlarıyla birebir aynı.
    let sectionKeys: string[] = [];
    if (code) {
      const { data: contractType } = await supabase
        .from("contract_types")
        .select("section_keys")
        .eq("code", code)
        .maybeSingle();
      sectionKeys = contractType?.section_keys ?? [];
    }

    let sections;
    try {
      const result = await getLlmProvider("draft").createMessage({
        system: buildDraftSystemBlocks({
          locale,
          code,
          sectionKeys,
          state,
          missingRequired: readiness.blockers.map((f) => f.id),
        }),
        tools: [DRAFT_TOOL],
        // Garanti prompt'un "HER ZAMAN aracı çağır" kuralı + aşağıdaki
        // toolCalls[0] kontrolü.
        maxTokens: 16000,
        messages: [
          {
            role: "user" as const,
            content:
              locale === "tr"
                ? "Yukarıdaki bilgilerle sözleşme taslağının tüm bölümlerini yaz."
                : "Write every section of the contract draft from the information above.",
          },
        ],
      });

      await recordLlmUsage(result.usage, {
        workspaceId: contract.workspace_id,
        contractId,
        operation: "draft",
      });

      const toolCall = result.toolCalls[0];
      if (!toolCall) {
        return draftFailure("generic");
      }
      const parsed = draftInputSchema.safeParse(toolCall.input);
      if (!parsed.success) {
        return draftFailure("generic");
      }
      // `lastEditedBy` istemciden/modelden GELMEZ, sunucu "ai" damgalar —
      // design.md §8: AI çıktısı asla "nihai" gösterilmez.
      // `status` da sunucuda "draft"a sabitlenir: sunucu şeması "approved"u kabul
      // ediyor, model bir bölümü onaylı işaretleyememeli.
      sections = upsertSections([], parsed.data.sections.map((s) => ({ ...s, status: "draft" as const })), "ai");
    } catch (error) {
      logAppError("contracts/draft", error);
      return draftFailure("generic");
    }

    const validSections = sectionsSchema.safeParse(sections);
    if (!validSections.success) {
      return draftFailure("generic");
    }

    // Üretim ~30 sn sürer; bu arada başka bir istek sürüm yazdıysa üstüne yazılmaz.
    const { count: savedMeanwhile, error: recheckError } = await supabase
      .from("contract_versions")
      .select("id", { count: "exact", head: true })
      .eq("contract_id", contractId);
    if (recheckError) return draftFailure("generic");
    if ((savedMeanwhile ?? 0) > 0) {
      return Response.json({ error: "stale_state" }, { status: 409 });
    }

    // Sayaç satırı yukarıda ayrıldı; aynı anahtar burada no-op olur.
    const versionResult = await dbRpc(
      "contracts/draft:create_contract_version",
      () =>
        supabase.rpc("create_contract_version", {
          p_contract_id: contractId,
          p_sections: validSections.data,
          p_source: "ai_draft",
          p_idempotency_key: draftRunKey,
        }),
      createContractVersionResultSchema,
    );
    if (!versionResult.ok) {
      const failure = dbResultToResponse(versionResult);
      return state.guided ? Response.json({ ...(await failure.json()), revision: lockedRevision + 1 }, { status: failure.status }) : failure;
    }
    const version = versionResult.data[0];
    draftSaved = true;

    // Görüşme kapandı. Ekran buradan sonra mevcut /turn sohbetine devrediyor.
    if (!state.guided) await supabase
      .from("contract_interviews")
      .update({ state: { ...state, status: "draft_ready" }, revision: lockedRevision })
      .eq("contract_id", contractId)
      .eq("revision", lockedRevision);

    return Response.json({
      versionId: version.version_id,
      versionNo: version.version_no,
      sections: validSections.data,
    });
  } finally {
    if (state.guided) {
      // Failed generation is retryable; a completed draft permanently closes the interview.
      const { error } = await supabase.from("contract_interviews")
        .update({ state: { ...state, status: draftSaved ? "draft_ready" : state.status, guided: { ...state.guided, draftLockUntil: undefined } }, revision: lockedRevision + 1 })
        .eq("contract_id", contractId).eq("revision", lockedRevision);
      if (error) logAppError("contracts/draft:release", error);
    } else if (!draftSaved) {
      // Revizyon geri verilir: ekran eski değeri tutuyor ve yeniden deneyebilmeli.
      const { error } = await supabase.from("contract_interviews")
        .update({ revision: row.revision })
        .eq("contract_id", contractId).eq("revision", lockedRevision);
      if (error) logAppError("contracts/draft:release", error);
    }
  }
});

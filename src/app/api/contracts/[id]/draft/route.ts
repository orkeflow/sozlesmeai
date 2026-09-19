import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { getLlmProvider } from "@/lib/ai/provider";
import { recordLlmUsage } from "@/lib/ai/usage";
import { DRAFT_TOOL, buildDraftSystemBlocks, draftInputSchema } from "@/lib/ai/draft-tool";
import {
  computeReadiness,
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
import { aiEnabledFor, toContractOrigin } from "@/lib/credits/operations";
import { dbRpc, dbResultToResponse, withApiErrors } from "@/lib/db/safe";
import { isBillingExempt } from "@/lib/credits/billing-exempt";
import { logAppError } from "@/lib/dev/error-log";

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
 *    olurdu: model eksik zorunlu alanla taslağa geçebilirdi.
 * 2. `draft_generate` sözleşme başına 1 (20260913190000). Sınır tam oturuyor
 *    çünkü `create_contract_version` `version_no = 1`i zaten `draft_generate`e
 *    eşliyor. Bu olmadan bir "yeniden üret" düğmesi sınırsız opus harcaması
 *    olurdu.
 * 3. `maxTokens: 16000` — 64000 DEĞİL. Opus'ta bu, çağrı başına sert bir
 *    çıktı maliyeti tavanı; 16k'ya sığmayan bir sözleşmeyi bu ürünün tek
 *    seferde üretmemesi gerekiyor.
 *
 * Kredi düşümü AYRI yapılmıyor: `create_contract_version` RPC'si
 * `consume_credits`i kendi transaction'ı içinde çağırıyor, yani "kredi
 * düşüldü ama sürüm yazılamadı" boşluğu yapısal olarak yok.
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
  if (!row) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }
  const parsedState = interviewStateSchema.safeParse(row.state);
  if (!parsedState.success) {
    return Response.json({ error: "state_unreadable" }, { status: 409 });
  }
  const state: InterviewState = parsedState.data;

  const code = toContractTypeCode(state.contractType ?? contract.contract_type);
  const readiness = computeReadiness(code, state);
  if (!readiness.requiredComplete) {
    return Response.json(
      {
        error: "not_ready",
        blockers: readiness.blockers.map((f) => ({ id: f.id, labelKey: f.labelKey })),
      },
      { status: 400 },
    );
  }

  const quotaResult = await dbRpc(
    "contracts/draft:quota",
    () =>
      supabase.rpc("contract_operation_quota", {
        p_contract_id: contractId,
        p_operation: "draft_generate",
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

  // Taslak üretimi 0 kredi; kapı yine PDF'in işlemini soruyor — turn/review/
  // suggest/interview ile aynı gerekçe. Yukarıdaki origin kapısından sonra
  // burada origin zorunlu olarak 'ai', o yüzden işlem adı sabit yazılabiliyor
  // (2026-09-15: pdf_generate iki koda bölündü).
  /* Platform yöneticisi ücret ödemediği için bu ön kapı ona kapanmaz
     (bkz. lib/credits/billing-exempt.ts). Kapının sorusu "kullanıcı PDF'in
     bedelini ödeyebilecek mi" — muaf kullanıcı için cevabı her zaman evet. */
  if (!(await isBillingExempt())) {
    const affordResult = await dbRpc(
      "contracts/draft:can_afford",
      () => supabase.rpc("can_afford", { p_workspace_id: contract.workspace_id, p_operation: "pdf_generate_ai" }),
      z.boolean(),
    );
    if (!affordResult.ok) return dbResultToResponse(affordResult);
    if (!affordResult.data) {
      return Response.json({ error: "insufficient_credits" }, { status: 402 });
    }
  }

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
      system: buildDraftSystemBlocks({ locale, code, sectionKeys, state }),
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
      return Response.json({ error: "generic" }, { status: 500 });
    }
    const parsed = draftInputSchema.safeParse(toolCall.input);
    if (!parsed.success) {
      return Response.json({ error: "generic" }, { status: 500 });
    }
    // `lastEditedBy` istemciden/modelden GELMEZ, sunucu "ai" damgalar —
    // design.md §8: AI çıktısı asla "nihai" gösterilmez.
    sections = upsertSections([], parsed.data.sections, "ai");
  } catch (error) {
    logAppError("contracts/draft", error);
    return Response.json({ error: "generic" }, { status: 500 });
  }

  const validSections = sectionsSchema.safeParse(sections);
  if (!validSections.success) {
    return Response.json({ error: "generic" }, { status: 500 });
  }

  // Kredi düşümü bu RPC'nin İÇİNDE, aynı transaction'da. `version_no = 1`
  // olduğu için işlem `draft_generate`e eşleniyor (0 kredi) — enum ya da RPC
  // değişikliği gerekmiyor.
  const versionResult = await dbRpc(
    "contracts/draft:create_contract_version",
    () =>
      supabase.rpc("create_contract_version", {
        p_contract_id: contractId,
        p_sections: validSections.data,
        p_source: "ai_draft",
        p_idempotency_key: crypto.randomUUID(),
      }),
    createContractVersionResultSchema,
  );
  if (!versionResult.ok) return dbResultToResponse(versionResult);
  const version = versionResult.data[0];

  // Görüşme kapandı. Ekran buradan sonra mevcut /turn sohbetine devrediyor.
  await supabase
    .from("contract_interviews")
    .update({ state: { ...state, status: "draft_ready" }, revision: row.revision + 1 })
    .eq("contract_id", contractId)
    .eq("revision", row.revision);

  return Response.json({
    versionId: version.version_id,
    versionNo: version.version_no,
    sections: validSections.data,
  });
});

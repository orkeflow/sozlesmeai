import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { getLlmProvider } from "@/lib/ai/provider";
import { recordLlmUsage } from "@/lib/ai/usage";
import { REVIEW_TOOL, buildReviewSystemPrompt, reviewFindingsInputSchema } from "@/lib/ai/review-tool";
import { sectionsSchema } from "@/lib/contracts/schema";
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
 * Vercel fonksiyon süresi. Varsayılan sınır bu iş için yetersiz: risk kontrolü tek ama uzun bir opus çağrısı (maxTokens 16000).
 * `maxDuration` ayarlanmazsa istek sağlayıcı cevap vermeden kesilir ve
 * kullanıcı sebebi anlaşılmayan bir hata görür.
 *
 * Vercel dışı bir ortamda (VPS/Docker) bu satırın hiçbir etkisi yoktur.
 */
export const maxDuration = 60;


/**
 * POST /api/contracts/[id]/review — FR-07 risk/tutarlılık kontrolü.
 * Akış GEREKTİRMEZ (plan B3): tek, sınırlı büyüklükte bir tool çağrısı.
 *
 * Güvenlik sertleştirmesi: kredi artık LLM çağrısından ÖNCE değil, LLM
 * BAŞARIYLA sonuçlandıktan SONRA düşülür (B7'nin bu rotadaki karşılığı —
 * başarısız bir LLM çağrısı için kredi harcanmaz). `contract_findings`
 * yazımı kredi düşümünden SONRAKİ adımda başarısız olursa `refund_credits`
 * ile telafi edilir (B6). `can_afford` ile ucuz bir ön kapı, gerçek düşüm
 * hâlâ `consume_credits`'te — idempotency anahtarı çift harcamayı önler (B5).
 */
export const POST = withApiErrors("contracts/review", async function POST(
  _request: Request,
  ctx: RouteContext<"/api/contracts/[id]/review">,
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

  const { data: contract } = await supabase
    .from("contracts")
    .select("id, workspace_id, origin")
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

  const { data: latestVersion } = await supabase
    .from("contract_versions")
    .select("id, sections")
    .eq("contract_id", contractId)
    .order("version_no", { ascending: false })
    .limit(1)
    .maybeSingle();

  const sections = latestVersion ? (sectionsSchema.safeParse(latestVersion.sections).data ?? []) : [];
  if (!latestVersion || sections.length === 0) {
    return Response.json({ error: "no_draft" }, { status: 400 });
  }

  // Risk kontrolünün kendisi 0 kredi (ücret PDF'te düşüyor), o yüzden kapı
  // PDF'in işlemini sorar — turn rotasındakiyle aynı gerekçe: sıfır bakiyeli
  // bir hesabın sınırsız LLM token'ı yakmasını engellemek. Origin kapısından
  // sonra bu rota yalnızca 'ai' sözleşmelerde çalışıyor, dolayısıyla sorulan
  // işlem sabit `pdf_generate_ai` (10 kredi).
  /* Sözleşme başına çalıştırma sınırı (20260913170000). can_afford ile aynı
     yerde ve aynı nedenle: sağlayıcı token'ı yanmadan ÖNCE. Fark şu — bu
     işlem 0 kredi olduğu için arkada telafi edici bir düşüm yok, yani bu
     kapı bir ön kontrol değil, sınırın KENDİSİ. */
  const quotaResult = await dbRpc(
    "contracts/review:quota",
    () =>
      supabase.rpc("contract_operation_quota", {
        p_contract_id: contractId,
        p_operation: "risk_check",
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

  /* Platform yöneticisi ücret ödemediği için bu ön kapı ona kapanmaz
     (bkz. lib/credits/billing-exempt.ts). Kapının sorusu "kullanıcı PDF'in
     bedelini ödeyebilecek mi" — muaf kullanıcı için cevabı her zaman evet. */
  if (!(await isBillingExempt())) {
    const affordResult = await dbRpc(
      "contracts/review:can_afford",
      () => supabase.rpc("can_afford", { p_workspace_id: contract.workspace_id, p_operation: "pdf_generate_ai" }),
      z.boolean(),
    );
    if (!affordResult.ok) return dbResultToResponse(affordResult);
    if (!affordResult.data) {
      return Response.json({ error: "insufficient_credits" }, { status: 402 });
    }
  }

  let findings: { code: string; severity: string; sectionKey: string | null; detail: string }[] = [];
  try {
    // Bu yol opus'ta çalışır (provider/index.ts → TASK_MODELS.review): çıktısı
    // kullanıcıya "risk" diye sunulduğu için yanılma maliyeti yüksek.
    //
    // `report_findings`in her koşulda çağrılmasını sistem promptu ("HER ZAMAN
    // report_findings çağır", bkz. buildReviewSystemPrompt) garanti eder;
    // aşağıdaki toolCalls kontrolü eksik çağrıyı zaten generic hataya çevirir.
    const result = await getLlmProvider("review").createMessage({
      system: [{ text: buildReviewSystemPrompt() }],
      tools: [REVIEW_TOOL],
      maxTokens: 16000,
      messages: [
        { role: "user", content: `Sözleşme bölümleri (JSON):\n${JSON.stringify(sections, null, 2)}` },
      ],
    });

    await recordLlmUsage(result.usage, {
      workspaceId: contract.workspace_id,
      contractId,
      operation: "review",
    });

    const toolCall = result.toolCalls[0];
    if (!toolCall) {
      return Response.json({ error: "generic" }, { status: 500 });
    }
    const parsed = reviewFindingsInputSchema.safeParse(toolCall.input);
    if (!parsed.success) {
      return Response.json({ error: "generic" }, { status: 500 });
    }
    findings = parsed.data.findings;
  } catch (error) {
    logAppError("contracts/review", error);
    return Response.json({ error: "generic" }, { status: 500 });
  }

  // LLM BAŞARILI oldu — kredi burada düşülür. idempotencyKey bu isteğe
  // özgü; bir sonraki adım (bulgu yazımı) başarısız olursa aynı anahtarla
  // refund_credits çağrılır.
  const idempotencyKey = crypto.randomUUID();
  const consumeResult = await dbRpc(
    "contracts/review:consume_credits",
    () =>
      supabase.rpc("consume_credits", {
        p_workspace_id: contract.workspace_id,
        p_operation: "risk_check",
        p_contract_id: contractId,
        p_idempotency_key: idempotencyKey,
      }),
    consumeCreditsResultSchema,
  );
  if (!consumeResult.ok) return dbResultToResponse(consumeResult);

  // Önceki bulgular temizlenir — yeniden kontrol her zaman GÜNCEL durumu yansıtır.
  const { error: deleteError } = await supabase.from("contract_findings").delete().eq("contract_id", contractId);
  if (deleteError) {
    await supabase.rpc("refund_credits", {
      p_workspace_id: contract.workspace_id,
      p_idempotency_key: idempotencyKey,
      p_reason: "findings_delete_failed",
    });
    return Response.json({ error: "generic" }, { status: 500 });
  }

  if (findings.length > 0) {
    const { error: insertError } = await supabase.from("contract_findings").insert(
      findings.map((f) => ({
        contract_id: contractId,
        version_id: latestVersion.id,
        code: f.code,
        severity: f.severity as "info" | "warning" | "error",
        section_key: f.sectionKey,
        detail: f.detail,
      })),
    );
    if (insertError) {
      // Kredi düşüldü ama bulgular yazılamadı — telafi et (B6). `status`
      // bilerek "review"a çevrilmez: kullanıcı hiçbir güncel bulgu görmez.
      await supabase.rpc("refund_credits", {
        p_workspace_id: contract.workspace_id,
        p_idempotency_key: idempotencyKey,
        p_reason: "findings_insert_failed",
      });
      return Response.json({ error: "generic" }, { status: 500 });
    }
  }

  await supabase.from("contracts").update({ status: "review" }).eq("id", contractId);

  return Response.json({ findings });
});

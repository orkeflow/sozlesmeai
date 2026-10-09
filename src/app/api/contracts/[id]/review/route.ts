
import { createClient } from "@/lib/supabase/server";
import { getLlmProvider } from "@/lib/ai/provider";
import { recordLlmUsage } from "@/lib/ai/usage";
import { REVIEW_TOOL, buildReviewSystemPrompt, reviewFindingsInputSchema } from "@/lib/ai/review-tool";
import { sectionsSchema } from "@/lib/contracts/schema";
import {
  uuidSchema,
  contractOperationQuotaResultSchema,
  voidRpcResultSchema,
} from "@/lib/db/schemas";
import { dbRpc, dbResultToResponse, withApiErrors } from "@/lib/db/safe";
import { logAppError } from "@/lib/dev/error-log";

export const dynamic = "force-dynamic";
/**
 * Vercel fonksiyon süresi. Varsayılan sınır bu iş için yetersiz: tutarlılık kontrolü tek ama uzun bir opus çağrısı (maxTokens 16000).
 * `maxDuration` ayarlanmazsa istek sağlayıcı cevap vermeden kesilir ve
 * kullanıcı sebebi anlaşılmayan bir hata görür.
 *
 * Vercel dışı bir ortamda (VPS/Docker) bu satırın hiçbir etkisi yoktur.
 */
export const maxDuration = 60;

/**
 * POST /api/contracts/[id]/review — FR-07 tutarlılık kontrolü.
 * Akış GEREKTİRMEZ (plan B3): tek, sınırlı büyüklükte bir tool çağrısı.
 *
 * Sayaç satırı LLM BAŞARIYLA sonuçlandıktan SONRA yazılır (başarısız bir LLM
 * çağrısı kotadan düşmez). Bulgu yazımı sonradan başarısız olsa da satır
 * kalır: token'lar yanmıştır ve kota bir maliyet sınırıdır. Ödeme kapısı yok —
 * ödeme yalnızca sözleşmenin ilk PDF'inde.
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
    .select("id, workspace_id")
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

  /* Sözleşme başına çalıştırma sınırı (20260913170000). Sağlayıcı
     token'ı yanmadan ÖNCE. Bu kapı bir ön kontrol değil, sınırın KENDİSİ. */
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

  /* Ödeme kapısı YOK: bu işlem ücretsiz. Sağlayıcı harcamasının tek sınırı
     yukarıdaki sözleşme başına kota (operation_limits.per_contract_limit). */

  let findings: { code: string; severity: string; sectionKey: string | null; detail: string }[] = [];
  try {
    // Bu yol opus'ta çalışır (provider/index.ts → TASK_MODELS.review): çıktısı
    // kullanıcıya bulgu olarak sunulduğu için yanılma maliyeti yüksek.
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

  // LLM BAŞARILI oldu — kota sayacı burada yazılır (anahtar bu isteğe özgü).
  const runResult = await dbRpc(
    "contracts/review:record_contract_operation",
    () =>
      supabase.rpc("record_contract_operation", {
        p_contract_id: contractId,
        p_operation: "risk_check",
        p_idempotency_key: crypto.randomUUID(),
      }),
    voidRpcResultSchema,
  );
  if (!runResult.ok) return dbResultToResponse(runResult);

  // Önceki bulgular temizlenir — yeniden kontrol her zaman GÜNCEL durumu yansıtır.
  const { error: deleteError } = await supabase.from("contract_findings").delete().eq("contract_id", contractId);
  if (deleteError) {
    return Response.json({ error: "generic" }, { status: 500 });
  }

  // Satır id'leri istemciye döner: "AI ile onar" bulguyu `/suggest`e id ile
  // gösterir ve rota satırı sunucudan yeniden okur.
  let saved: { id: number; code: string; severity: string; sectionKey: string | null; detail: string }[] = [];
  if (findings.length > 0) {
    const { data: inserted, error: insertError } = await supabase
      .from("contract_findings")
      .insert(
        findings.map((f) => ({
          contract_id: contractId,
          version_id: latestVersion.id,
          code: f.code,
          severity: f.severity as "info" | "warning" | "error",
          section_key: f.sectionKey,
          detail: f.detail,
        })),
      )
      .select("id, code, severity, section_key, detail");
    if (insertError || !inserted) {
      // `status` bilerek "review"a çevrilmez: kullanıcı hiçbir güncel bulgu görmez.
      return Response.json({ error: "generic" }, { status: 500 });
    }
    saved = inserted.map((f) => ({
      id: f.id,
      code: f.code,
      severity: f.severity,
      sectionKey: f.section_key,
      detail: f.detail,
    }));
  }

  await supabase.from("contracts").update({ status: "review" }).eq("id", contractId);

  return Response.json({ findings: saved });
});

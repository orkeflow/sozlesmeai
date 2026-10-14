import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import {
  uuidSchema,
  recordPdfConsentResultSchema,
  spendPackDocumentResultSchema,
} from "@/lib/db/schemas";
import { toPublicError } from "@/lib/db/errors";
import { dbRpc, dbResultToResponse, withApiErrors } from "@/lib/db/safe";
import { PDF_CONSENT_POLICY_VERSION } from "@/lib/payments/consent";

export const dynamic = "force-dynamic";
/** Tüm API rotaları gibi (CLAUDE.md "PDF"). */
export const maxDuration = 60;

/** Checkout'taki onay kapısının aynısı: onay ve yayındaki politika sürümü. */
const spendRequestSchema = z.object({
  consent: z.literal(true),
  policyVersion: z.literal(PDF_CONSENT_POLICY_VERSION),
});

/**
 * POST /api/contracts/[id]/spend-document — çalışma alanının belge
 * havuzundan bir belgeyi bu sözleşmenin ilk PDF'ine harcar (belge paketleri,
 * 20261014120000).
 *
 * Kapılar checkout rotasıyla AYNI (auth → sözleşme → `ready` → admin/editor →
 * zaten ödenmişse 409). Ardından onay KAYDEDİLİR (`record_pdf_consent`) ve
 * `spend_pack_document` aynı onayı tüketerek bir `contract_payments` satırı
 * yazar. Bu rota PDF üretmez: ekran 200'den sonra PDF'i yeniden ister ve PDF
 * rotasının kapısı ("paid satır var mı") artık açıktır.
 *
 *   200 { remaining } — belge harcandı (ya da sözleşme bu arada ödendi).
 *   402 { error: "payment_required", balance: 0 } — havuz bu arada bitti;
 *       ekran ödeme adımına geçer.
 */
export const POST = withApiErrors("contracts/spend-document", async function POST(
  request: Request,
  ctx: RouteContext<"/api/contracts/[id]/spend-document">,
) {
  const { id: rawContractId } = await ctx.params;
  const parsedId = uuidSchema.safeParse(rawContractId);
  if (!parsedId.success) {
    return Response.json({ error: "invalid_input" }, { status: 400 });
  }
  const contractId = parsedId.data;

  let body: z.infer<typeof spendRequestSchema>;
  try {
    const parsed = spendRequestSchema.safeParse(await request.json());
    if (!parsed.success) return Response.json({ error: "consent_required" }, { status: 400 });
    body = parsed.data;
  } catch {
    return Response.json({ error: "consent_required" }, { status: 400 });
  }

  const supabase = await createClient();

  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub as string | undefined;
  if (!userId) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const { data: contract } = await supabase
    .from("contracts")
    .select("id, status, workspace_id")
    .eq("id", contractId)
    .maybeSingle();
  if (!contract) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }
  if (contract.status !== "ready") {
    return Response.json({ error: "not_ready" }, { status: 400 });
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

  const { data: payment } = await supabase
    .from("contract_payments")
    .select("id")
    .eq("contract_id", contractId)
    .eq("status", "paid")
    .limit(1)
    .maybeSingle();
  if (payment) {
    return Response.json({ error: "already_paid" }, { status: 409 });
  }

  /* Havuz boşsa onay KAYDEDİLMEDEN 402: aksi hâlde tüketilmemiş bir onay satırı
     kalır ve close:account onu 24 saat "devam eden ödeme" sayar. (Arada biten
     havuz yine RPC'de yakalanır; o dar yarışta onay 30 gün sonra imha edilir.) */
  const { data: balance } = await supabase.rpc("workspace_document_balance", {
    p_workspace_id: contract.workspace_id,
  });
  if (typeof balance !== "number" || balance < 1) {
    return Response.json({ error: "payment_required", balance: 0 }, { status: 402 });
  }

  const consentResult = await dbRpc(
    "contracts/spend-document:record_pdf_consent",
    () =>
      supabase.rpc("record_pdf_consent", {
        p_contract_id: contractId,
        p_policy_version: body.policyVersion,
      }),
    recordPdfConsentResultSchema,
  );
  if (!consentResult.ok) return dbResultToResponse(consentResult);

  const { data, error } = await supabase.rpc("spend_pack_document", {
    p_contract_id: contractId,
    p_consent_id: consentResult.data,
  });
  if (error?.message === "insufficient_documents") {
    return Response.json({ error: "payment_required", balance: 0 }, { status: 402 });
  }
  if (error) {
    return dbResultToResponse({ ok: false, ...toPublicError("contracts/spend-document:spend_pack_document", error) });
  }
  const spent = spendPackDocumentResultSchema.safeParse(data);
  if (!spent.success) {
    return dbResultToResponse({
      ok: false,
      ...toPublicError("contracts/spend-document:result_shape", { code: "", message: spent.error.message, details: "", hint: "" }),
    });
  }

  return Response.json({ remaining: spent.data[0].remaining });
});

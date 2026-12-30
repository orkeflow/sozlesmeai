import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import {
  uuidSchema,
  recordPdfConsentResultSchema,
  spendContractRightResultSchema,
  workspaceBillingStateResultSchema,
} from "@/lib/db/schemas";
import { DbError, toPublicError } from "@/lib/db/errors";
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
 * POST /api/contracts/[id]/spend-right — çalışma alanının hak havuzundan bir
 * sözleşme hakkını bu sözleşmenin ilk PDF'ine harcar (20261015120000).
 *
 * Kapılar checkout rotasıyla AYNI (auth → sözleşme → `ready` → admin/editor →
 * zaten ödenmişse 409). Ardından onay KAYDEDİLİR (`record_pdf_consent`; anında
 * ifaya onay, MSY m. 15/1-h) ve `spend_contract_right` aynı onayı tüketerek
 * bir `contract_payments` satırı yazar. Bu rota PDF üretmez: ekran 200'den
 * sonra PDF'i yeniden ister ve PDF rotasının kapısı artık açıktır.
 *
 *   200 { remaining } — hak harcandı (ya da sözleşme bu arada ödendi).
 *   402 { error: "payment_required", balance: 0 } — havuz bu arada bitti;
 *       ekran satın alma adımına geçer.
 */
export const POST = withApiErrors("contracts/spend-right", async function POST(
  request: Request,
  ctx: RouteContext<"/api/contracts/[id]/spend-right">,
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

  const { data: contract, error: contractError } = await supabase
    .from("contracts")
    .select("id, status, workspace_id")
    .eq("id", contractId)
    .maybeSingle();
  if (contractError) throw new DbError("contracts/spend-right: contract read", contractError);
  if (!contract) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }
  if (contract.status !== "ready") {
    return Response.json({ error: "not_ready" }, { status: 400 });
  }

  const { data: membership, error: membershipError } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", contract.workspace_id)
    .eq("user_id", userId)
    .maybeSingle();
  if (membershipError) throw new DbError("contracts/spend-right: membership read", membershipError);
  if (!membership || !["admin", "editor"].includes(membership.role)) {
    return Response.json({ error: "unauthorized" }, { status: 403 });
  }

  const { data: payment, error: paymentError } = await supabase
    .from("contract_payments")
    .select("id")
    .eq("contract_id", contractId)
    .eq("status", "paid")
    .limit(1)
    .maybeSingle();
  if (paymentError) throw new DbError("contracts/spend-right: payment read", paymentError);
  if (payment) {
    return Response.json({ error: "already_paid" }, { status: 409 });
  }

  /* Havuz boşsa onay KAYDEDİLMEDEN 402: aksi hâlde tüketilmemiş bir onay satırı
     kalır ve close:account onu 24 saat "devam eden ödeme" sayar. (Arada biten
     havuz yine RPC'de yakalanır; o dar yarışta onay 30 gün sonra imha edilir.) */
  const state = await dbRpc(
    "contracts/spend-right:workspace_billing_state",
    () => supabase.rpc("workspace_billing_state", { p_workspace_id: contract.workspace_id }),
    workspaceBillingStateResultSchema,
  );
  if (!state.ok) return dbResultToResponse(state);
  if (state.data[0].balance < 1) {
    return Response.json({ error: "payment_required", balance: 0 }, { status: 402 });
  }

  const consentResult = await dbRpc(
    "contracts/spend-right:record_pdf_consent",
    () =>
      supabase.rpc("record_pdf_consent", {
        p_contract_id: contractId,
        p_policy_version: body.policyVersion,
      }),
    recordPdfConsentResultSchema,
  );
  if (!consentResult.ok) return dbResultToResponse(consentResult);

  const { data, error } = await supabase.rpc("spend_contract_right", {
    p_contract_id: contractId,
    p_consent_id: consentResult.data,
  });
  if (error?.message === "insufficient_rights") {
    return Response.json({ error: "payment_required", balance: 0 }, { status: 402 });
  }
  if (error) {
    return dbResultToResponse({ ok: false, ...toPublicError("contracts/spend-right:spend_contract_right", error) });
  }
  const spent = spendContractRightResultSchema.safeParse(data);
  if (!spent.success) {
    return dbResultToResponse({
      ok: false,
      ...toPublicError("contracts/spend-right:result_shape", { code: "", message: spent.error.message, details: "", hint: "" }),
    });
  }

  return Response.json({ remaining: spent.data[0].remaining });
});

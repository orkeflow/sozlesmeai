import { z } from "zod";

import { intentResultSchema, uuidSchema } from "@/lib/db/schemas";
import { dbRpc, dbResultToResponse, withApiErrors } from "@/lib/db/safe";
import { logAppError } from "@/lib/dev/error-log";
import { RIGHTS_MAX_PER_ORDER } from "@/lib/billing/price";
import { billingRequestContext, billingReturnUrl, requestLocale } from "@/lib/payments/billing-request";
import { PDF_CONSENT_POLICY_VERSION } from "@/lib/payments/consent";
import { createRightsCheckout } from "@/lib/payments/lemonsqueezy/api";
import { lemonSqueezyCheckoutConfigured } from "@/lib/payments/lemonsqueezy/config";

export const dynamic = "force-dynamic";
/** Tüm API rotaları gibi (CLAUDE.md "PDF"): Lemon Squeezy API çağrısı + bir RPC. */
export const maxDuration = 60;

/** Satın alma öncesi bilgilendirme onayı (MSY m. 7/1): kutu + yayındaki sürüm. */
const rightsCheckoutRequestSchema = z.object({
  workspaceId: uuidSchema,
  quantity: z.number().int().min(1).max(RIGHTS_MAX_PER_ORDER),
  consent: z.literal(true),
  policyVersion: z.literal(PDF_CONSENT_POLICY_VERSION),
  locale: z.string().optional(),
});

/**
 * POST /api/billing/rights/checkout — sözleşme hakkı satın alma (2026-10-14),
 * /billing sayfasından. Haklar havuza girer; ilk PDF'lerde birer birer düşer.
 * (Sözleşme ekranından alım `/api/contracts/[id]/checkout` — o, birini hemen
 * o sözleşmeye harcar.)
 *
 * Niyet satırı checkout'tan ÖNCE yazılır ve kimliği `custom` verisine girer;
 * webhook hakkı bu satıra bağlar ve siparişteki adedin niyetle aynı olmasını
 * şart koşar. Aynı satır satın alma öncesi bilgilendirme onayının kaydıdır.
 */
export const POST = withApiErrors("billing/rights/checkout", async function POST(request: Request) {
  let body: z.infer<typeof rightsCheckoutRequestSchema>;
  try {
    const parsed = rightsCheckoutRequestSchema.safeParse(await request.json());
    if (!parsed.success) {
      const consentIssue = parsed.error.issues.some((issue) => issue.path[0] === "consent" || issue.path[0] === "policyVersion");
      return Response.json({ error: consentIssue ? "consent_required" : "invalid_input" }, { status: 400 });
    }
    body = parsed.data;
  } catch {
    return Response.json({ error: "invalid_input" }, { status: 400 });
  }
  const locale = requestLocale(body.locale);

  const ctx = await billingRequestContext(body.workspaceId);
  if (!ctx.ok) return ctx.response;

  if (!lemonSqueezyCheckoutConfigured()) {
    logAppError("billing/rights/checkout", "Lemon Squeezy yapılandırılmamış");
    return Response.json({ error: "payment_unavailable" }, { status: 503 });
  }

  const intent = await dbRpc(
    "billing/rights/checkout:create_rights_intent",
    () =>
      ctx.supabase.rpc("create_rights_intent", {
        p_workspace_id: body.workspaceId,
        p_quantity: body.quantity,
        p_policy_version: body.policyVersion,
      }),
    intentResultSchema,
  );
  if (!intent.ok) return dbResultToResponse(intent);

  let checkoutUrl: string;
  try {
    checkoutUrl = await createRightsCheckout({
      quantity: body.quantity,
      customData: { purchase_id: intent.data, user_id: ctx.userId, locale },
      email: ctx.userEmail,
      redirectUrl: billingReturnUrl(request, locale),
    });
  } catch (error) {
    logAppError("billing/rights/checkout: lemonsqueezy", error);
    return Response.json({ error: "payment_unavailable" }, { status: 503 });
  }

  return Response.json({ checkoutUrl });
});

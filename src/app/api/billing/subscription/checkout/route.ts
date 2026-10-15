import { z } from "zod";

import { intentResultSchema, uuidSchema } from "@/lib/db/schemas";
import { dbRpc, dbResultToResponse, withApiErrors } from "@/lib/db/safe";
import { logAppError } from "@/lib/dev/error-log";
import { billingRequestContext, billingReturnUrl, requestLocale } from "@/lib/payments/billing-request";
import { PDF_CONSENT_POLICY_VERSION } from "@/lib/payments/consent";
import { createSubscriptionCheckout } from "@/lib/payments/lemonsqueezy/api";
import { lemonSqueezySubscriptionConfigured } from "@/lib/payments/lemonsqueezy/config";

export const dynamic = "force-dynamic";
/** Tüm API rotaları gibi (CLAUDE.md "PDF"): Lemon Squeezy API çağrısı + bir RPC. */
export const maxDuration = 60;

/**
 * Satın alma öncesi bilgilendirme + anında başlama onayı (kutu + yayındaki
 * sürüm). `contractId` yalnızca dönüş adresi içindir: abonelik bir sözleşme
 * ekranından başladıysa oraya dönülür.
 */
const subscriptionCheckoutRequestSchema = z.object({
  workspaceId: uuidSchema,
  consent: z.literal(true),
  policyVersion: z.literal(PDF_CONSENT_POLICY_VERSION),
  contractId: uuidSchema.optional(),
  locale: z.string().optional(),
});

/**
 * POST /api/billing/subscription/checkout — Aylık Sınırsız (2026-10-14).
 *
 * Abonelik satılabilir değilse (varyant, fiyat ya da indirim kodu eksik) 503.
 * Çalışma alanında etkin abonelik varsa RPC 'already_subscribed' (409).
 * Niyet satırı checkout'tan ÖNCE yazılır; webhook aboneliği bu satıra bağlar.
 */
export const POST = withApiErrors("billing/subscription/checkout", async function POST(request: Request) {
  let body: z.infer<typeof subscriptionCheckoutRequestSchema>;
  try {
    const parsed = subscriptionCheckoutRequestSchema.safeParse(await request.json());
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

  if (!lemonSqueezySubscriptionConfigured()) {
    logAppError("billing/subscription/checkout", "abonelik yapılandırılmamış (varyant/fiyat/indirim kodu)");
    return Response.json({ error: "payment_unavailable" }, { status: 503 });
  }

  const intent = await dbRpc(
    "billing/subscription/checkout:create_subscription_intent",
    () =>
      ctx.supabase.rpc("create_subscription_intent", {
        p_workspace_id: body.workspaceId,
        p_policy_version: body.policyVersion,
      }),
    intentResultSchema,
  );
  if (!intent.ok) {
    // Bu RPC'nin tek 'conflict'i 'already_subscribed' (errors.ts narrow).
    if (intent.code === "conflict") {
      return Response.json({ error: "already_subscribed" }, { status: 409 });
    }
    return dbResultToResponse(intent);
  }

  let checkoutUrl: string;
  try {
    checkoutUrl = await createSubscriptionCheckout({
      customData: { subscription_intent_id: intent.data, user_id: ctx.userId, locale },
      email: ctx.userEmail,
      redirectUrl: billingReturnUrl(request, locale, body.contractId),
    });
  } catch (error) {
    logAppError("billing/subscription/checkout: lemonsqueezy", error);
    return Response.json({ error: "payment_unavailable" }, { status: 503 });
  }

  return Response.json({ checkoutUrl });
});

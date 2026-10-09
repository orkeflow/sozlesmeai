import { hasLocale } from "next-intl";
import { z } from "zod";

import { routing } from "@/i18n/routing";
import { createClient } from "@/lib/supabase/server";
import { uuidSchema, recordPdfConsentResultSchema } from "@/lib/db/schemas";
import { dbRpc, dbResultToResponse, withApiErrors } from "@/lib/db/safe";
import { logAppError } from "@/lib/dev/error-log";
import { PDF_CONSENT_POLICY_VERSION } from "@/lib/payments/consent";
import { createPdfCheckout } from "@/lib/payments/lemonsqueezy/api";
import { lemonSqueezyCheckoutConfigured } from "@/lib/payments/lemonsqueezy/config";

export const dynamic = "force-dynamic";
/** Tüm API rotaları gibi (CLAUDE.md "PDF"): Lemon Squeezy API çağrısı + 3-4 Supabase gidiş-gelişi. */
export const maxDuration = 60;

/**
 * Onay kutusunun SUNUCU tarafı kapısı: `consent: true` ve yayındaki politika
 * sürümü gelmeden ödeme sayfası açılmaz. İstemcideki devre dışı düğme
 * yalnızca bir kolaylık; kural burada.
 */
const checkoutRequestSchema = z.object({
  consent: z.literal(true),
  policyVersion: z.literal(PDF_CONSENT_POLICY_VERSION),
  locale: z.string().optional(),
});

/**
 * POST /api/contracts/[id]/checkout — bir sözleşmenin ilk PDF'i için ödeme.
 *
 * Kapılar PDF rotasıyla AYNI sırada (auth → sözleşme → `ready` → admin/editor),
 * artı iki tane:
 *   - sözleşmenin ödenmiş (iade edilmemiş) bir ödemesi varsa 409 — aynı
 *     sözleşme için ikinci kez para alınmaz;
 *   - Lemon Squeezy yapılandırılmamışsa 503 — ekran "ödeme şu an
 *     kullanılamıyor" der.
 *
 * Sıra bilinçli: önce onay KAYDEDİLİR (`record_pdf_consent`), sonra checkout
 * oluşturulur ve onay kimliği checkout'un `custom` verisine yazılır. Webhook
 * ödeme gelince sipariş kimliğini o onaya bağlar — kayıt "kim, hangi
 * sözleşme, ne zaman, hangi metin, hangi ödeme" sorusunun tamamını cevaplar.
 * Ödeme yapılmazsa onay satırı siparişsiz kalır; zararsız.
 *
 * Yanıt barındırılan ödeme sayfasının adresidir; istemci oraya yönlenir ve
 * ödeme bitince `redirect_url` ile sözleşme ekranına `?payment=return` ile
 * döner (bkz. contract-workspace.tsx).
 */
export const POST = withApiErrors("contracts/checkout", async function POST(
  request: Request,
  ctx: RouteContext<"/api/contracts/[id]/checkout">,
) {
  const { id: rawContractId } = await ctx.params;
  const parsedId = uuidSchema.safeParse(rawContractId);
  if (!parsedId.success) {
    return Response.json({ error: "invalid_input" }, { status: 400 });
  }
  const contractId = parsedId.data;

  let body: z.infer<typeof checkoutRequestSchema>;
  try {
    const parsed = checkoutRequestSchema.safeParse(await request.json());
    if (!parsed.success) return Response.json({ error: "consent_required" }, { status: 400 });
    body = parsed.data;
  } catch {
    return Response.json({ error: "consent_required" }, { status: 400 });
  }
  const locale = body.locale && hasLocale(routing.locales, body.locale) ? body.locale : routing.defaultLocale;

  const supabase = await createClient();

  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub as string | undefined;
  const userEmail = typeof claims?.claims?.email === "string" ? claims.claims.email : null;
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

  if (!lemonSqueezyCheckoutConfigured()) {
    logAppError(
      "contracts/checkout",
      "Lemon Squeezy yapılandırılmamış (LEMONSQUEEZY_API_KEY / LEMONSQUEEZY_STORE_ID / LEMONSQUEEZY_VARIANT_ID)",
    );
    return Response.json({ error: "payment_unavailable" }, { status: 503 });
  }

  const consentResult = await dbRpc(
    "contracts/checkout:record_pdf_consent",
    () =>
      supabase.rpc("record_pdf_consent", {
        p_contract_id: contractId,
        p_policy_version: body.policyVersion,
      }),
    recordPdfConsentResultSchema,
  );
  if (!consentResult.ok) return dbResultToResponse(consentResult);

  /* Dönüş adresi isteğin kendi kökeninden: yerelde localhost'a, Preview'da
     o deployment'a, canlıda sozlesmeai.com'a döner. Bu bir e-posta bağlantısı
     değil (orada `siteOrigin()` şart); kullanıcının kendi tarayıcısı izliyor. */
  const redirectUrl = `${new URL(request.url).origin}/${locale}/contracts/${contractId}?payment=return`;

  let checkoutUrl: string;
  try {
    checkoutUrl = await createPdfCheckout({
      customData: {
        contract_id: contractId,
        consent_id: consentResult.data,
        user_id: userId,
        locale,
      },
      email: userEmail,
      redirectUrl,
    });
  } catch (error) {
    logAppError("contracts/checkout: lemonsqueezy", error);
    return Response.json({ error: "payment_unavailable" }, { status: 503 });
  }

  return Response.json({ checkoutUrl });
});

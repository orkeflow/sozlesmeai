import { hasLocale } from "next-intl";
import { z } from "zod";

import { routing } from "@/i18n/routing";
import { createClient } from "@/lib/supabase/server";
import { createPackIntentResultSchema, uuidSchema } from "@/lib/db/schemas";
import { dbRpc, dbResultToResponse, withApiErrors } from "@/lib/db/safe";
import { logAppError } from "@/lib/dev/error-log";
import { createPackCheckout } from "@/lib/payments/lemonsqueezy/api";
import { lemonSqueezyPacksConfigured } from "@/lib/payments/lemonsqueezy/config";
import { PDF_CONSENT_POLICY_VERSION } from "@/lib/payments/consent";

export const dynamic = "force-dynamic";
/** Tüm API rotaları gibi (CLAUDE.md "PDF"): Lemon Squeezy API çağrısı + bir RPC. */
export const maxDuration = 60;

/** Satın alma öncesi bilgilendirme onayı (MSY m. 7/1): kutu + yayındaki sürüm. */
const packCheckoutRequestSchema = z.object({
  workspaceId: uuidSchema,
  pack: z.enum(["starter", "pro"]),
  consent: z.literal(true),
  policyVersion: z.literal(PDF_CONSENT_POLICY_VERSION),
  locale: z.string().optional(),
});

/**
 * POST /api/document-packs/checkout — belge paketi satın alma (2026-10-14).
 * Ayarlar'daki "Belgelerin" kartı çağırır.
 *
 * Yetki RPC'de: `create_pack_intent` çağıranın çalışma alanında admin/editor
 * olmasını şart koşar (değilse 403). Niyet satırı checkout'tan ÖNCE yazılır ve
 * kimliği `custom` verisine girer; webhook hakkı bu satıra bağlar. Aynı satır
 * satın alma öncesi bilgilendirme onayının kaydıdır: gövdede `consent: true` ve
 * yayındaki `PDF_CONSENT_POLICY_VERSION` yoksa 400 `consent_required` — kart
 * kutu işaretlenmeden düğmeyi zaten açmaz. Ödeme
 * yapılmazsa satır `pending` kalır ve 30 gün sonra aylık imhada silinir.
 *
 * Paket varyantları tanımlı değilse 503 — kart "şu an alınamıyor" der; tek
 * belge (PDF ekranı) bundan etkilenmez.
 */
export const POST = withApiErrors("document-packs/checkout", async function POST(request: Request) {
  let body: z.infer<typeof packCheckoutRequestSchema>;
  try {
    const parsed = packCheckoutRequestSchema.safeParse(await request.json());
    if (!parsed.success) {
      const consentIssue = parsed.error.issues.some((issue) => issue.path[0] === "consent" || issue.path[0] === "policyVersion");
      return Response.json({ error: consentIssue ? "consent_required" : "invalid_input" }, { status: 400 });
    }
    body = parsed.data;
  } catch {
    return Response.json({ error: "invalid_input" }, { status: 400 });
  }
  const locale = body.locale && hasLocale(routing.locales, body.locale) ? body.locale : routing.defaultLocale;

  const supabase = await createClient();

  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub as string | undefined;
  const userEmail = typeof claims?.claims?.email === "string" ? claims.claims.email : null;
  if (!userId) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  if (!lemonSqueezyPacksConfigured()) {
    logAppError(
      "document-packs/checkout",
      "Lemon Squeezy paket varyantları yapılandırılmamış (LEMONSQUEEZY_VARIANT_STARTER / LEMONSQUEEZY_VARIANT_PRO)",
    );
    return Response.json({ error: "payment_unavailable" }, { status: 503 });
  }

  const intent = await dbRpc(
    "document-packs/checkout:create_pack_intent",
    () =>
      supabase.rpc("create_pack_intent", {
        p_workspace_id: body.workspaceId,
        p_pack_code: body.pack,
        p_policy_version: body.policyVersion,
      }),
    createPackIntentResultSchema,
  );
  if (!intent.ok) return dbResultToResponse(intent);

  /* Dönüş adresi isteğin kendi kökeninden (bkz. contracts/checkout). */
  const redirectUrl = `${new URL(request.url).origin}/${locale}/settings?pack=return#documents`;

  let checkoutUrl: string;
  try {
    checkoutUrl = await createPackCheckout({
      pack: body.pack,
      customData: {
        pack_id: intent.data,
        workspace_id: body.workspaceId,
        user_id: userId,
        locale,
      },
      email: userEmail,
      redirectUrl,
    });
  } catch (error) {
    logAppError("document-packs/checkout: lemonsqueezy", error);
    return Response.json({ error: "payment_unavailable" }, { status: 503 });
  }

  return Response.json({ checkoutUrl });
});

import { getTranslations } from "next-intl/server";
import { z } from "zod";

import { routing } from "@/i18n/routing";
import { EmailConfigError } from "@/lib/email/config";
import { sendEmail } from "@/lib/email/send";
import { buildSubscriptionEndEmail } from "@/lib/email/templates";
import { uuidSchema } from "@/lib/db/schemas";
import { dbRpc, dbResultToResponse, withApiErrors } from "@/lib/db/safe";
import { logAppError } from "@/lib/dev/error-log";
import { billingRequestContext } from "@/lib/payments/billing-request";
import {
  cancelSubscription,
  subscriptionIdFromRef,
  subscriptionPortalUrl,
} from "@/lib/payments/lemonsqueezy/api";
import { lemonSqueezyCheckoutConfigured } from "@/lib/payments/lemonsqueezy/config";

export const dynamic = "force-dynamic";
/** Tüm API rotaları gibi (CLAUDE.md "PDF"): bir Lemon Squeezy API çağrısı. */
export const maxDuration = 60;

const requestSchema = z.object({
  workspaceId: uuidSchema,
  /** Yalnızca `cancel`: dönem sonunda (varsayılan) ya da hemen + kalan gün iadesi. */
  mode: z.enum(["period_end", "now"]).optional(),
});

/**
 * POST /api/billing/subscription/cancel — aboneliği sona erdirir.
 * POST /api/billing/subscription/portal — Lemon Squeezy müşteri portalının
 * imzalı adresini döner (ödeme yöntemi, faturalar).
 *
 * İptal uygulamanın içinde (Abonelik Sözleşmeleri Yön. m. 23/3: fesih,
 * kurulduğu kadar kolay olmalı) ve İKİ seçenekli (6502 m. 52/5; Yön. 24/1,
 * 25/3 — /lawyer hak-ve-abonelik R1):
 *   - `period_end`: Lemon Squeezy'de iptal; durum `cancelled`, `ends_at`
 *     dönemin sonu, erişim o ana kadar sürer. Yerel satırı webhook yazar.
 *   - `now`: önce `request_subscription_end_now` aboneliği YEREL olarak hemen
 *     bitirir (ended_early_at), sonra Lemon Squeezy'de yenileme iptal edilir.
 *     Webhook'un iptal olayı "hemen" e-postasını aboneye ve operatöre (gizli
 *     kopya) atar; operatör kalan günlerin ücretini 15 gün içinde iade eder.
 *     Lemon Squeezy iptali düşerse abonelik yine yerelde bitmiştir; hata
 *     günlüğe yazılır ve operatör iptali elle yapar.
 *
 * İşlem yapılacak abonelik çalışma alanının en yeni canlı satırıdır (RLS:
 * yalnızca üye görür). Yoksa 404.
 */
export const POST = withApiErrors("billing/subscription", async function POST(
  request: Request,
  ctx: RouteContext<"/api/billing/subscription/[action]">,
) {
  const { action } = await ctx.params;
  if (action !== "cancel" && action !== "portal") {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  let workspaceId: string;
  let mode: "period_end" | "now";
  try {
    const parsed = requestSchema.safeParse(await request.json());
    if (!parsed.success) return Response.json({ error: "invalid_input" }, { status: 400 });
    workspaceId = parsed.data.workspaceId;
    mode = parsed.data.mode ?? "period_end";
  } catch {
    return Response.json({ error: "invalid_input" }, { status: 400 });
  }

  const auth = await billingRequestContext(workspaceId);
  if (!auth.ok) return auth.response;

  if (!lemonSqueezyCheckoutConfigured()) {
    return Response.json({ error: "payment_unavailable" }, { status: 503 });
  }

  if (action === "cancel" && mode === "now") {
    const ended = await dbRpc(
      "billing/subscription:request_subscription_end_now",
      () => auth.supabase.rpc("request_subscription_end_now", { p_workspace_id: workspaceId }),
      z.string(),
    );
    if (!ended.ok) {
      // 'subscription_inactive': bitirilecek abonelik yok. Diğer her hata kendi koduyla döner.
      return ended.code === "conflict"
        ? Response.json({ error: "not_found" }, { status: 404 })
        : dbResultToResponse(ended);
    }
    const lsId = subscriptionIdFromRef(ended.data);
    try {
      if (!lsId) throw new Error(`abonelik ref'i çözülemedi: ${ended.data}`);
      await cancelSubscription(lsId);
    } catch (err) {
      // Yerelde bitti; yenileme iptali operatörde (günlükten izlenir).
      logAppError("billing/subscription: hemen sona erdirildi ama Lemon Squeezy iptali düştü", {
        ref: ended.data,
        error: String(err),
      });
    }
    await sendEndedNowEmail(auth.userEmail, ended.data);
    return Response.json({ ok: true });
  }

  const liveStatuses = action === "cancel"
    ? ["on_trial", "active", "past_due", "paused", "unpaid"]
    : ["on_trial", "active", "past_due", "paused", "unpaid", "cancelled"];
  const { data: row, error } = await auth.supabase
    .from("workspace_subscriptions")
    .select("subscription_ref")
    .eq("workspace_id", workspaceId)
    .in("status", liveStatuses)
    .not("subscription_ref", "is", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) {
    logAppError("billing/subscription: read", error.message);
    return Response.json({ error: "generic" }, { status: 500 });
  }
  const subscriptionId = row?.subscription_ref ? subscriptionIdFromRef(row.subscription_ref) : null;
  if (!subscriptionId) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  try {
    if (action === "cancel") {
      await cancelSubscription(subscriptionId);
      return Response.json({ ok: true });
    }
    return Response.json({ url: await subscriptionPortalUrl(subscriptionId) });
  } catch (err) {
    logAppError(`billing/subscription: ${action}`, err);
    return Response.json({ error: "payment_unavailable" }, { status: 503 });
  }
});

/**
 * "Aboneliğin sona erdi" (Abonelik Yön. 25/1) — aboneye, destek kutusu gizli
 * kopyada: kalan günlerin ücretini operatör 15 gün içinde Lemon Squeezy'den
 * iade eder ve bu e-posta onun iş kaydıdır. Fırlatmaz; e-posta yapılandırılmamışsa
 * ya da düşerse hata günlüğe yazılır (operatör günlükten de görür).
 */
async function sendEndedNowEmail(to: string | null, ref: string): Promise<void> {
  try {
    const tEntity = await getTranslations({ locale: routing.defaultLocale, namespace: "legal.entity" });
    const support = tEntity("email");
    const email = await buildSubscriptionEndEmail({ locale: routing.defaultLocale, mode: "now", endsAt: new Date() });
    await sendEmail({
      to: to ?? support,
      bcc: to ? support : undefined,
      ...email,
    });
  } catch (error) {
    if (error instanceof EmailConfigError) {
      logAppError("billing/subscription: e-posta yapılandırılmamış, hemen sona erdirme bildirimi gitmedi", { ref });
      return;
    }
    logAppError("billing/subscription: hemen sona erdirme e-postası gönderilemedi", {
      ref,
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

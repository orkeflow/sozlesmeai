import "server-only";

import { hasLocale } from "next-intl";

import { routing, type AppLocale } from "@/i18n/routing";
import { DbError } from "@/lib/db/errors";
import { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/**
 * /api/billing/* rotalarının ortak girişi (2026-10-14): oturum, e-posta ve
 * çalışma alanındaki rol. Ödeme işlemleri (alım, abonelik, iptal) admin/editor
 * işidir — PDF ve checkout rotalarıyla aynı kural. Asıl kapı yine RPC'lerde
 * (`create_*_intent` rolü kendisi denetler); bu, RPC'ye inmeden açık bir
 * 401/403 vermek için.
 */
export async function billingRequestContext(
  workspaceId: string,
): Promise<
  | { ok: true; supabase: Supabase; userId: string; userEmail: string | null }
  | { ok: false; response: Response }
> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub as string | undefined;
  const userEmail = typeof claims?.claims?.email === "string" ? claims.claims.email : null;
  if (!userId) {
    return { ok: false, response: Response.json({ error: "unauthorized" }, { status: 401 }) };
  }

  const { data: membership, error: membershipError } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", userId)
    .maybeSingle();
  if (membershipError) throw new DbError("billing: membership read", membershipError);
  if (!membership || !["admin", "editor"].includes(membership.role)) {
    return { ok: false, response: Response.json({ error: "unauthorized" }, { status: 403 }) };
  }
  return { ok: true, supabase, userId, userEmail };
}

export function requestLocale(value: string | undefined): AppLocale {
  return value && hasLocale(routing.locales, value) ? value : routing.defaultLocale;
}

/**
 * Ödeme sayfasından dönüş adresi: isteğin kendi kökeninden (yerelde
 * localhost, Preview'da o deployment, canlıda sozlesmeai.com). Bu bir e-posta
 * bağlantısı değil (orada `siteOrigin()` şart); kullanıcının kendi tarayıcısı
 * izliyor. Sözleşme ekranından başlayan alım o sözleşmeye döner.
 */
export function billingReturnUrl(request: Request, locale: AppLocale, contractId?: string): string {
  const origin = new URL(request.url).origin;
  return contractId
    ? `${origin}/${locale}/contracts/${contractId}?payment=return`
    : `${origin}/${locale}/billing?payment=return`;
}

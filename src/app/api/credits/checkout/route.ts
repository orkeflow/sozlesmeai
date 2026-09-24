import { hasLocale } from "next-intl";

import { createClient } from "@/lib/supabase/server";
import { getMembershipRole, getWorkspaceContext } from "@/lib/dal";
import { withApiErrors } from "@/lib/db/safe";
import { getBaseUrl } from "@/lib/site-url";
import { routing } from "@/i18n/routing";
import { CreemConfigError, isCreditPackId, type CreditPackId } from "@/lib/payments/creem/config";
import { createCreditCheckout } from "@/lib/payments/creem/checkout";
import { logAppError } from "@/lib/dev/error-log";

export const dynamic = "force-dynamic";

/**
 * POST /api/credits/checkout — kredi satın alma akışını başlatır.
 *
 * Krediyi BU ROUTE YAZMAZ. Buradan dönen tek şey Creem'in barındırdığı ödeme
 * sayfasının adresi; bakiye yalnızca `checkout.completed` webhook'u geldiğinde
 * (src/app/api/credits/webhook) değişir. Ayrım bilinçli: kullanıcı ödeme
 * sayfasına gidip vazgeçebilir, kartı reddedilebilir, ya da ödeyip geri
 * dönmeyebilir — üçünde de doğru davranış "istemcinin dönüşüne göre kredi
 * yazmamak"tır.
 *
 * `src/proxy.ts` matcher'ı `/api`'yi dışlıyor (proxy.ts:109), yani bu yol
 * locale ön ekine uğramaz; oturum kontrolü route'un kendi işidir.
 */
export const POST = withApiErrors("credits/checkout", async function POST(request: Request) {
  const supabase = await createClient();

  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub as string | undefined;
  if (!userId) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  // Dönüş adresinin dili istemciden gelir: bu route `[locale]` segmentinin
  // DIŞINDA, dolayısıyla next-intl'in istek dili burada kurulu değil.
  // `hasLocale` doğrulaması, açık yönlendirme (open redirect) yüzeyini
  // kapatır — gövdeden gelen değer doğrudan URL'e yazılmaz.
  let locale: string = routing.defaultLocale;
  let pack: CreditPackId | null = null;
  try {
    const body: unknown = await request.json();
    const requested = (body as { locale?: unknown } | null)?.locale;
    if (typeof requested === "string" && hasLocale(routing.locales, requested)) {
      locale = requested;
    }
    const requestedPack = (body as { pack?: unknown } | null)?.pack;
    if (isCreditPackId(requestedPack)) {
      pack = requestedPack;
    }
  } catch {
    // Gövdesiz istek `locale` için geçerli (varsayılan dile düşülür) ama
    // `pack` için DEĞİL — aşağıya bkz.
  }

  /* Paket ZORUNLU ve varsayılanı YOK (2026-09-15). `locale`in aksine burada
     sessizce bir varsayılana düşmek, kullanıcının SEÇMEDİĞİ bir tutarı ödeme
     sayfasına taşımak olurdu. Tanınmayan değer de aynı kapıdan döner:
     `isCreditPackId` bir izin listesi, ürün kimliği istemciden gelmiyor. */
  if (pack === null) {
    return Response.json({ error: "invalid_input" }, { status: 400 });
  }

  const { workspace } = await getWorkspaceContext();

  /* Satın alma cüzdanı DEĞİŞTİRDİĞİ için yalnızca workspace admini yapabilir —
     `admin_add_credits`'in platform admini araması ile aynı mantık, bir
     seviye aşağıda. Ekip workspace'inde editor/viewer, bedeli tüm ekibe
     yansıyan bir ödeme başlatamaz. Kişisel workspace'te sahip zaten admin
     (tg_workspace_add_owner_membership). */
  const role = await getMembershipRole(workspace.id);
  if (role !== "admin") {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("email")
    .eq("id", userId)
    .maybeSingle();

  const baseUrl = await getBaseUrl();

  try {
    const checkout = await createCreditCheckout({
      pack,
      workspaceId: workspace.id,
      userId,
      email: profile?.email ?? undefined,
      successUrl: `${baseUrl}/${locale}/settings`,
      requestId: crypto.randomUUID(),
    });

    return Response.json({ url: checkout.checkoutUrl });
  } catch (error) {
    if (error instanceof CreemConfigError) {
      // Kurulum eksiği, kod hatası değil: 503 "şu an kullanılamıyor" demek.
      logAppError("credits/checkout: creem yapılandırması eksik", error.message);
      return Response.json({ error: "unavailable" }, { status: 503 });
    }
    throw error;
  }
});

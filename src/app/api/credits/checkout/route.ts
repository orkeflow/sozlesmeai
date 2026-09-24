import { createClient } from "@/lib/supabase/server";
import { getMembershipRole, getWorkspaceContext } from "@/lib/dal";
import { withApiErrors } from "@/lib/db/safe";
import { CreemConfigError, isCreditPackId, type CreditPackId } from "@/lib/payments/creem/config";
import { createCreditCheckout } from "@/lib/payments/creem/checkout";
import { logAppError } from "@/lib/dev/error-log";

export const dynamic = "force-dynamic";

/**
 * POST /api/credits/checkout — kredi satın alma akışını başlatır.
 *
 * Krediyi BU ROUTE YAZMAZ. Buradan dönen tek şey bir Creem checkout oturumunun
 * adresi; bakiye yalnızca `checkout.completed` webhook'u geldiğinde
 * (src/app/api/credits/webhook) değişir. Ayrım bilinçli: kullanıcı ödeme
 * formunu kapatabilir, kartı reddedilebilir, ya da ödeyip ekranı terk
 * edebilir — üçünde de doğru davranış "istemcinin dediğine göre kredi
 * yazmamak"tır. Gömülü çerçeve (aşağı bkz.) bunu değiştirmiyor: Creem'in
 * kendi dokümanı da `onComplete`i "yalnızca ekran içindir" diye işaretliyor.
 *
 * Dönen adres ARTIK BİR YÖNLENDİRME HEDEFİ DEĞİL — `buy-credits-button.tsx`
 * onu `@creem_io/react`'in gömülü çerçevesine veriyor, kullanıcı creem.io'ya
 * çıkmıyor. Bu yüzden burada `locale` de okunmuyor: tek kullanıcısı dönüş
 * adresiydi, o da artık üretilmiyor (gerekçe: creem/checkout.ts'te
 * `success_url` yorumu). Çerçevenin dili istemcide `useLocale()`ten geliyor.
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

  let pack: CreditPackId | null = null;
  try {
    const body: unknown = await request.json();
    const requestedPack = (body as { pack?: unknown } | null)?.pack;
    if (isCreditPackId(requestedPack)) {
      pack = requestedPack;
    }
  } catch {
    // Gövdesiz/bozuk istek: `pack` okunamadı, aşağıdaki kapı 400 döndürecek.
  }

  /* Paket ZORUNLU ve varsayılanı YOK (2026-09-15). Sessizce bir varsayılana
     düşmek, kullanıcının SEÇMEDİĞİ bir tutarı ödeme formuna taşımak olurdu.
     Tanınmayan değer de aynı kapıdan döner:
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

  try {
    const checkout = await createCreditCheckout({
      pack,
      workspaceId: workspace.id,
      userId,
      email: profile?.email ?? undefined,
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

import { hasLocale } from "next-intl";
import { z } from "zod";

import { routing } from "@/i18n/routing";
import { createClient } from "@/lib/supabase/server";
import { dbRpc, dbResultToResponse, withApiErrors } from "@/lib/db/safe";
import { uuidSchema } from "@/lib/db/schemas";
import { PDF_OPERATION } from "@/lib/credits/operations";
import { CreemConfigError } from "@/lib/payments/creem/config";
import { createPdfCheckout } from "@/lib/payments/creem/checkout";
import { logAppError } from "@/lib/dev/error-log";
import { getBaseUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

/**
 * POST /api/credits/checkout — bir sözleşmenin PDF'i için ödeme başlatır.
 *
 * PDF'TE ÖDEME (2026-09-26). Paket seçimi yok; tek ürün, tek sözleşme.
 * İstemci bunu yalnızca PDF rotası 402 döndüğünde çağırıyor
 * (contract-workspace.tsx → handleDownloadPdf) ve gövdede o sözleşmenin
 * kimliğini gönderiyor.
 *
 * Krediyi BU ROUTE YAZMAZ. Buradan dönen tek şey bir Creem checkout oturumunun
 * adresi; bakiye yalnızca `checkout.completed` webhook'u geldiğinde
 * (src/app/api/credits/webhook) değişir. Kullanıcı formu kapatabilir, kartı
 * reddedilebilir, ya da ödeyip ekranı terk edebilir — üçünde de doğru
 * davranış "istemcinin dediğine göre kredi yazmamak"tır. Dönüş adresindeki
 * `checkout_id` de yalnızca ekran içindir; krediyi o değil webhook yazar.
 *
 * YETKİ PDF rotasıyla AYNI: sözleşmenin workspace'inde admin ya da editor.
 * Ödemenin tek amacı o PDF'i almak; PDF'i alabilen herkes onun parasını
 * ödeyebilmeli, yoksa ekip alanındaki bir editor PDF düğmesine basıp
 * açılamayan bir ödeme ekranıyla karşılaşırdı.
 *
 * ÇİFT ÖDEME KAPISI: bakiye bu PDF'e zaten yetiyorsa ya da sözleşmenin
 * ücreti daha önce alındıysa ödeme BAŞLATILMAZ (409). İstemci bu durumda
 * PDF'i doğrudan yeniden ister.
 */
const checkoutRequestSchema = z.object({ contractId: uuidSchema, locale: z.string().optional() });

export const POST = withApiErrors("credits/checkout", async function POST(request: Request) {
  const supabase = await createClient();

  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub as string | undefined;
  if (!userId) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    // Gövdesiz/bozuk istek: aşağıdaki şema 400 döndürecek.
  }
  const parsed = checkoutRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "invalid_input" }, { status: 400 });
  }
  const { contractId } = parsed.data;
  // "Ödemen alındı" e-postasının ve dönüş adresinin dili; pdf/route.ts'teki desen.
  const locale =
    parsed.data.locale && hasLocale(routing.locales, parsed.data.locale)
      ? parsed.data.locale
      : routing.defaultLocale;

  // RLS sözleşmeyi yalnızca üyesi olunan workspace'lerde gösterir; workspace
  // kimliği İSTEMCİDEN değil, bu satırdan geliyor.
  const { data: contract } = await supabase
    .from("contracts")
    .select("id, workspace_id")
    .eq("id", contractId)
    .maybeSingle();
  if (!contract) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  const { data: membership } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", contract.workspace_id)
    .eq("user_id", userId)
    .maybeSingle();
  if (!membership || !["admin", "editor"].includes(membership.role)) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }

  const { data: chargeRow } = await supabase
    .from("credit_ledger")
    .select("id")
    .eq("workspace_id", contract.workspace_id)
    .eq("idempotency_key", `pdf:${contractId}`)
    .limit(1)
    .maybeSingle();
  if (chargeRow) {
    return Response.json({ error: "already_paid" }, { status: 409 });
  }

  const affordResult = await dbRpc(
    "credits/checkout:can_afford",
    () => supabase.rpc("can_afford", { p_workspace_id: contract.workspace_id, p_operation: PDF_OPERATION }),
    z.boolean(),
  );
  if (!affordResult.ok) return dbResultToResponse(affordResult);
  if (affordResult.data) {
    return Response.json({ error: "already_paid" }, { status: 409 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("email")
    .eq("id", userId)
    .maybeSingle();

  try {
    const checkout = await createPdfCheckout({
      workspaceId: contract.workspace_id,
      contractId,
      locale,
      userId,
      email: profile?.email ?? undefined,
      requestId: crypto.randomUUID(),
      // Ödemeden sonra sözleşmenin kendi sayfasına dönülür; istemci oradaki
      // `checkout_id` parametresini görüp PDF'i bekler (contract-workspace.tsx).
      successUrl: `${await getBaseUrl()}/${locale}/contracts/${contractId}`,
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

/* Webhook'u Creem çağırır: ortada kullanıcı oturumu YOKTUR, dolayısıyla
   RLS'li istemciyle kredi yazılamaz. Yazma yüzeyi bu dosyada tek bir SECURITY
   DEFINER RPC ile sınırlı (grant_purchased_credits, yalnızca service_role'e
   grant edilmiş) — service role burada "her şeyi yapabilen istemci" değil,
   "o tek fonksiyonu çağırabilen kimlik" olarak kullanılıyor. İkinci gerekçeli
   çağrı yeri; birincisi s/[token] (paylaşım bağlantısının imzalı URL'i). */
// eslint-disable-next-line no-restricted-imports -- gerekçe yukarıda
import { createAdminClient } from "@/lib/supabase/admin";
import { hasLocale } from "next-intl";

import { routing } from "@/i18n/routing";
import { creditsForProductId, creemWebhookSecret, CreemConfigError } from "@/lib/payments/creem/config";
import { EmailConfigError } from "@/lib/email/config";
import { sendEmail } from "@/lib/email/send";
import { buildPdfReadyEmail } from "@/lib/email/templates";
import { parseWebhookEvent, productIdOf, verifyWebhookSignature } from "@/lib/payments/creem/webhook";
import { logAppError } from "@/lib/dev/error-log";

export const dynamic = "force-dynamic";

/**
 * POST /api/credits/webhook — Creem olay alıcısı. Bakiyeyi artıran TEK yer.
 *
 * Yanıt kodları Creem'in yeniden deneme davranışına göre seçilir (5 deneme:
 * 30 sn, 5 dk, 30 dk, 6 saat; 24 saat sonra bırakır):
 *
 *   400  — imza tutmadı / gövde bozuk. Yeniden denemenin faydası yok, ama
 *          asıl mesele bunun bir SALDIRI olabilmesi: hiçbir şey yazılmaz.
 *   200  — ilgilenmediğimiz olay türü (abonelik olayları vb.). "Aldım,
 *          işim yok" demek; 4xx dönmek Creem'i 5 kez boşuna tekrarlatırdı.
 *   500  — bizim tarafımızda geçici hata. Creem'in tekrar denemesini
 *          İSTİYORUZ, çünkü ödeme alındı ama kredi yazılamadı.
 *
 * İdempotency veritabanında: `grant_purchased_credits` defterde aynı
 * `idempotency_key`'i görürse bakiyeyi değiştirmeden döner. Anahtar olarak
 * Creem'in SİPARİŞ kimliği kullanılır (checkout kimliği değil) — tekrar
 * teslimlerde sabit kalan ve ödemeyi tekilleştiren değer odur.
 */
export async function POST(request: Request) {
  let secret: string;
  try {
    secret = creemWebhookSecret();
  } catch (error) {
    if (error instanceof CreemConfigError) {
      logAppError("credits/webhook", "CREEM_WEBHOOK_SECRET tanımlı değil");
      return Response.json({ error: "unavailable" }, { status: 503 });
    }
    throw error;
  }

  // HAM gövde: imza baytların kendisi üzerinden hesaplanıyor. `request.json()`
  // ile ayrıştırıp yeniden stringify etmek farklı baytlar üretir ve imza
  // hiçbir zaman tutmaz (bkz. payments/creem/webhook.ts).
  const rawBody = await request.text();

  if (!verifyWebhookSignature(rawBody, request.headers.get("creem-signature"), secret)) {
    logAppError("credits/webhook", "imza doğrulanamadı");
    return Response.json({ error: "invalid_signature" }, { status: 400 });
  }

  const parsed = parseWebhookEvent(rawBody);

  if (parsed.kind === "invalid") {
    logAppError("credits/webhook", "gövde beklenen şekilde değil");
    return Response.json({ error: "invalid_body" }, { status: 400 });
  }

  if (parsed.kind === "ignored") {
    /* refund.created ve dispute.created BİLEREK işlenmiyor: harcanmış bir
       krediyi geri almak `workspace_credits.balance >= 0` CHECK'ine çarpar ve
       kısmi bir geri alma (bakiye yettiği kadar) sessizce yanlış bir defter
       üretir. İade akışı ayrı bir tasarım — şimdilik iz log'da kalıyor ve
       operatör admin panelinden düzeltiyor. */
    console.info(`[credits/webhook] işlenmeyen olay: ${parsed.eventType}`);
    return Response.json({ ok: true, ignored: parsed.eventType });
  }

  const { object } = parsed.event;

  /**
   * KAÇ KREDİ — Creem'in bildirdiği ÜRÜN KİMLİĞİNDEN çözülüyor, bizim
   * yazdığımız metadata'dan değil (gerekçe: creem/config.ts
   * → creditsForProductId).
   *
   * Eşleşmezse 500, 400 DEĞİL. Fark kritik: para tahsil edilmiş ve kredi
   * yazılamamış durumdayız. 400, Creem'i yeniden denemekten vazgeçirir ve
   * müşteri parasını ödeyip hiçbir şey almaz; 500 ise 5 denemeli / ~24 saatlik
   * pencereyi açık tutar — o pencere içinde eksik bir ürün env'i eklenip
   * dağıtım yapılırsa ödeme kendi kendini tamamlar.
   */
  const productId = productIdOf(parsed.event);
  const credits = productId === null ? null : creditsForProductId(productId);
  if (credits === null) {
    logAppError("credits/webhook: ürün kredi paketine eşlenemedi", {
      product_id: productId,
      workspace_id: object.metadata.workspace_id,
      order_id: object.order.id,
    });
    return Response.json({ error: "unknown_product" }, { status: 500 });
  }

  /* Çapraz kontrol: checkout'ta yazdığımız adet ile üründen çözülen adet
     ayrışıyorsa Creem panelinde bir şey elle değiştirilmiş demektir. KÜÇÜK
     olan yazılır (kullanıcının aleyhine değil, bizim aleyhimize hata yapma
     yönü) ve durum loglanır — sessiz kalmak, ürün kimliğinin fiyatından
     koptuğunu hiç fark etmemek olurdu. */
  const claimed = Number(object.metadata.credits);
  const amount = Number.isInteger(claimed) && claimed > 0 && claimed < credits ? claimed : credits;
  if (amount !== credits) {
    logAppError("credits/webhook: metadata ile ürün adedi ayrışıyor", {
      product_id: productId,
      from_product: credits,
      from_metadata: claimed,
      order_id: object.order.id,
    });
  }

  const supabase = createAdminClient();

  const { data, error } = await supabase.rpc("grant_purchased_credits", {
    p_workspace_id: object.metadata.workspace_id,
    p_amount: amount,
    p_idempotency_key: object.order.id,
    p_order_ref: object.order.id,
  });

  if (error) {
    // Ham hata yalnızca sunucu logunda; Creem'e giden gövdede detay yok.
    logAppError("credits/webhook: grant_purchased_credits başarısız", {
      code: error.code,
      message: error.message,
      workspace_id: object.metadata.workspace_id,
      order_id: object.order.id,
    });
    return Response.json({ error: "grant_failed" }, { status: 500 });
  }

  console.info("[credits/webhook] kredi yazıldı", {
    workspace_id: object.metadata.workspace_id,
    order_id: object.order.id,
    balance: data,
  });

  await sendPdfReadyEmail(supabase, {
    userId: object.metadata.user_id ?? null,
    contractId: object.metadata.contract_id ?? null,
    locale: object.metadata.locale ?? null,
    orderId: object.order.id,
  });

  return Response.json({ ok: true });
}

/**
 * "Ödemen alındı" e-postası (2026-09-26, Resend). Kredi YAZILDIKTAN sonra
 * çalışır ve HİÇBİR KOŞULDA fırlatmaz: e-posta bir bildirim, ödemenin parçası
 * değil. Burada hata 500 dönseydi Creem yeniden denerdi — kredi zaten yazılmış
 * olduğu için idempotency kısa devresiyle zararsız ama anlamsız bir tekrar.
 *
 * Tekrar teslimler çift e-posta üretmez: Resend `Idempotency-Key` aynı sipariş
 * için 24 saat içinde ikinci gönderimi yutuyor.
 *
 * Alıcı, checkout'ta sunucunun yazdığı `metadata.user_id`nin profil e-postası —
 * Creem formunda girilen e-posta değil: bildirim hesabın sahibine gider.
 */
async function sendPdfReadyEmail(
  supabase: ReturnType<typeof createAdminClient>,
  input: { userId: string | null; contractId: string | null; locale: string | null; orderId: string },
): Promise<void> {
  if (!input.userId || !input.contractId) return;
  try {
    const [{ data: profile }, { data: contract }] = await Promise.all([
      supabase.from("profiles").select("email").eq("id", input.userId).maybeSingle(),
      supabase.from("contracts").select("title").eq("id", input.contractId).maybeSingle(),
    ]);
    if (!profile?.email || !contract) return;

    const locale =
      input.locale && hasLocale(routing.locales, input.locale) ? input.locale : routing.defaultLocale;
    const email = await buildPdfReadyEmail({
      locale,
      contractId: input.contractId,
      contractTitle: contract.title,
    });
    await sendEmail({ to: profile.email, ...email, idempotencyKey: `pdf-ready:${input.orderId}` });
  } catch (error) {
    if (error instanceof EmailConfigError) {
      console.info("[credits/webhook] e-posta yapılandırılmamış, bildirim atlandı");
      return;
    }
    logAppError("credits/webhook: ödeme e-postası gönderilemedi", {
      order_id: input.orderId,
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

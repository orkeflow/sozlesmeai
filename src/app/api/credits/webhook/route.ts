/* Webhook'u Creem çağırır: ortada kullanıcı oturumu YOKTUR, dolayısıyla
   RLS'li istemciyle kredi yazılamaz. Yazma yüzeyi bu dosyada tek bir SECURITY
   DEFINER RPC ile sınırlı (grant_purchased_credits, yalnızca service_role'e
   grant edilmiş) — service role burada "her şeyi yapabilen istemci" değil,
   "o tek fonksiyonu çağırabilen kimlik" olarak kullanılıyor. İkinci gerekçeli
   çağrı yeri; birincisi s/[token] (paylaşım bağlantısının imzalı URL'i). */
// eslint-disable-next-line no-restricted-imports -- gerekçe yukarıda
import { createAdminClient } from "@/lib/supabase/admin";
import { CREDITS_PER_UNIT, creemWebhookSecret, CreemConfigError } from "@/lib/payments/creem/config";
import { parseWebhookEvent, verifyWebhookSignature } from "@/lib/payments/creem/webhook";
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
  const supabase = createAdminClient();

  const { data, error } = await supabase.rpc("grant_purchased_credits", {
    p_workspace_id: object.metadata.workspace_id,
    p_amount: CREDITS_PER_UNIT,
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

  return Response.json({ ok: true });
}

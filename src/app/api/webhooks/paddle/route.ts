/* Webhook'u Paddle çağırır: ortada kullanıcı oturumu YOKTUR, dolayısıyla
   RLS'li istemciyle ödeme yazılamaz. Yazma yüzeyi iki SECURITY DEFINER RPC ile
   sınırlı (`record_contract_payment`, `record_contract_refund` — yalnızca
   service_role'e grant edilmiş); service role burada "her şeyi yapabilen
   istemci" değil, "o iki fonksiyonu çağırabilen kimlik" olarak kullanılıyor.
   İkinci gerekçeli çağrı yeri; birincisi s/[token] (paylaşımın imzalı URL'i). */
// eslint-disable-next-line no-restricted-imports -- gerekçe yukarıda
import { createAdminClient } from "@/lib/supabase/admin";
import { hasLocale } from "next-intl";

import { routing } from "@/i18n/routing";
import { EmailConfigError } from "@/lib/email/config";
import { sendEmail } from "@/lib/email/send";
import { buildPdfReadyEmail } from "@/lib/email/templates";
import { logAppError } from "@/lib/dev/error-log";
import { PaddleConfigError, paddlePriceId, paddleWebhookSecret } from "@/lib/payments/paddle/config";
import {
  adjustmentRevokesPayment,
  paddleCustomDataSchema,
  parsePaddleEvent,
  verifyPaddleSignature,
  type PaddleCustomData,
} from "@/lib/payments/paddle/webhook";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * POST /api/webhooks/paddle — Paddle olay alıcısı. Bir sözleşmenin ödemesini
 * yazan ve kaldıran TEK yer.
 *
 * Yanıt kodları Paddle'ın yeniden deneme davranışına göre seçilir:
 *   400 — imza tutmadı / gövde bozuk. Hiçbir şey yazılmaz.
 *   200 — ilgilenmediğimiz olay, ya da işlendi. 4xx dönmek Paddle'ı boşuna
 *         tekrarlatırdı.
 *   500 — para alındı ama sözleşmeye yazılamadı. Paddle'ın tekrar denemesini
 *         İSTİYORUZ; eksik bir env eklenip dağıtılırsa ödeme kendi kendini
 *         tamamlar.
 *   503 — webhook sırrı tanımlı değil (kurulum eksiği).
 *
 * İdempotency veritabanında: `contract_payments.paddle_transaction_id` unique;
 * aynı olayın ikinci teslimi hiçbir satır yazmaz.
 */
export async function POST(request: Request) {
  let secret: string;
  try {
    secret = paddleWebhookSecret();
  } catch (error) {
    if (error instanceof PaddleConfigError) {
      logAppError("webhooks/paddle", "PADDLE_WEBHOOK_SECRET tanımlı değil");
      return Response.json({ error: "unavailable" }, { status: 503 });
    }
    throw error;
  }

  const rawBody = await request.text();
  if (!verifyPaddleSignature(rawBody, request.headers.get("paddle-signature"), secret)) {
    logAppError("webhooks/paddle", "imza doğrulanamadı");
    return Response.json({ error: "invalid_signature" }, { status: 400 });
  }

  const event = parsePaddleEvent(rawBody);
  if (event.kind === "invalid") {
    logAppError("webhooks/paddle", "gövde beklenen şekilde değil");
    return Response.json({ error: "invalid_body" }, { status: 400 });
  }
  if (event.kind === "ignored") {
    return Response.json({ ok: true, ignored: event.eventType });
  }

  const supabase = createAdminClient();

  if (event.kind === "adjustment") {
    const { adjustment } = event;
    if (!adjustmentRevokesPayment(adjustment)) {
      console.info("[webhooks/paddle] düzeltme hakkı değiştirmiyor", {
        adjustment_id: adjustment.id,
        action: adjustment.action,
        status: adjustment.status,
        type: adjustment.type,
      });
      return Response.json({ ok: true });
    }
    /* İade/ters ibraz: ödeme 'refunded' olur ve sözleşmenin ücretsiz sonraki
       PDF hakkı kapanır — yeni bir PDF yeni bir ödeme ister. Bilinmeyen bir
       işlem (bizim olmayan) false döner; o da 200. */
    const { error } = await supabase.rpc("record_contract_refund", {
      p_transaction_id: adjustment.transaction_id,
    });
    if (error) {
      logAppError("webhooks/paddle: record_contract_refund", {
        code: error.code,
        message: error.message,
        transaction_id: adjustment.transaction_id,
      });
      return Response.json({ error: "refund_failed" }, { status: 500 });
    }
    return Response.json({ ok: true });
  }

  const { transaction } = event;

  /* Ödemeyi sözleşmeye bağlayan kanıt: işlemin kalemlerinde BİZİM fiyatımız
     olmalı. `custom_data` checkout rotasının sunucuda yazdığı değer (istemci
     değiştiremez), ama ürün eşleşmesi ayrıca doğrulanır — panelde başka bir
     ürünün işlemi buraya düşerse sözleşmeye yazılmaz. */
  let priceId: string;
  try {
    priceId = paddlePriceId();
  } catch (error) {
    if (error instanceof PaddleConfigError) {
      // Para alınmış olabilir: 500 → Paddle tekrar dener, env eklenince tamamlanır.
      logAppError("webhooks/paddle", "PADDLE_PRICE_ID tanımlı değil", { transaction_id: transaction.id });
      return Response.json({ error: "unavailable" }, { status: 500 });
    }
    throw error;
  }
  if (!transaction.items.some((item) => item.price?.id === priceId)) {
    console.info("[webhooks/paddle] bu ürünün işlemi değil", { transaction_id: transaction.id });
    return Response.json({ ok: true, ignored: "other_price" });
  }

  const customData = paddleCustomDataSchema.safeParse(transaction.custom_data);
  if (!customData.success) {
    // Bizim fiyatımız ama bizim yazmadığımız veri: para alındı, sözleşme bilinmiyor.
    logAppError("webhooks/paddle: custom_data eksik ya da bozuk", { transaction_id: transaction.id });
    return Response.json({ error: "unknown_contract" }, { status: 500 });
  }

  const { data: inserted, error } = await supabase.rpc("record_contract_payment", {
    p_contract_id: customData.data.contract_id,
    p_transaction_id: transaction.id,
    p_consent_id: customData.data.consent_id,
  });
  if (error) {
    logAppError("webhooks/paddle: record_contract_payment", {
      code: error.code,
      message: error.message,
      transaction_id: transaction.id,
      contract_id: customData.data.contract_id,
    });
    return Response.json({ error: "payment_write_failed" }, { status: 500 });
  }

  // Tekrar teslimde (inserted = false) e-posta yeniden denenmez.
  if (inserted === true) {
    await sendPdfReadyEmail(supabase, customData.data, transaction.id);
  }
  return Response.json({ ok: true });
}

/**
 * "Ödemen alındı" e-postası (Resend). Ödeme YAZILDIKTAN sonra çalışır ve HİÇBİR
 * KOŞULDA fırlatmaz: e-posta bir bildirim, ödemenin parçası değil. Resend
 * `Idempotency-Key` aynı işlem için ikinci gönderimi yutar.
 *
 * Alıcı, checkout'ta sunucunun yazdığı `user_id`nin profil e-postası — Paddle
 * formunda girilen e-posta değil: bildirim hesabın sahibine gider (makbuzu
 * Paddle ayrıca gönderir).
 */
async function sendPdfReadyEmail(
  supabase: ReturnType<typeof createAdminClient>,
  data: PaddleCustomData,
  transactionId: string,
): Promise<void> {
  try {
    const [{ data: profile }, { data: contract }] = await Promise.all([
      supabase.from("profiles").select("email").eq("id", data.user_id).maybeSingle(),
      supabase.from("contracts").select("title").eq("id", data.contract_id).maybeSingle(),
    ]);
    if (!profile?.email || !contract) return;

    const locale = hasLocale(routing.locales, data.locale) ? data.locale : routing.defaultLocale;
    const email = await buildPdfReadyEmail({ locale, contractId: data.contract_id, contractTitle: contract.title });
    await sendEmail({ to: profile.email, ...email, idempotencyKey: `pdf-ready:${transactionId}` });
  } catch (error) {
    if (error instanceof EmailConfigError) {
      console.info("[webhooks/paddle] e-posta yapılandırılmamış, bildirim atlandı");
      return;
    }
    logAppError("webhooks/paddle: ödeme e-postası gönderilemedi", {
      transaction_id: transactionId,
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

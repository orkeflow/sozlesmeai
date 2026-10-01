/* Webhook'u Paddle çağırır: ortada kullanıcı oturumu YOKTUR, dolayısıyla
   RLS'li istemciyle ödeme yazılamaz. Yazma yüzeyi SECURITY DEFINER RPC'lerle
   sınırlı (`record_contract_payment`, `record_contract_refund`, olay kaydı için
   `paddle_webhook_event_seen` / `record_paddle_webhook_event` — hepsi yalnızca
   service_role'e grant edilmiş); service role burada "her şeyi yapabilen
   istemci" değil, "o fonksiyonları çağırabilen kimlik" olarak kullanılıyor.
   İkinci gerekçeli çağrı yeri; birincisi s/[token] (paylaşımın imzalı URL'i). */
// eslint-disable-next-line no-restricted-imports -- gerekçe yukarıda
import { createAdminClient } from "@/lib/supabase/admin";
import { hasLocale } from "next-intl";

import { routing } from "@/i18n/routing";
import { EmailConfigError } from "@/lib/email/config";
import { sendEmail } from "@/lib/email/send";
import { buildPdfReadyEmail } from "@/lib/email/templates";
import { logAppError } from "@/lib/dev/error-log";
import { clientIp } from "@/lib/request-ip";
import { PaddleConfigError, paddlePriceId, paddleWebhookSecret } from "@/lib/payments/paddle/config";
import { ipv4InCidrs, paddleWebhookCidrs } from "@/lib/payments/paddle/ip-allowlist";
import {
  adjustmentRevokesPayment,
  paddleCustomDataSchema,
  parsePaddleEvent,
  verifyPaddleSignature,
  type PaddleCustomData,
  type ParsedPaddleEvent,
} from "@/lib/payments/paddle/webhook";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * POST /api/paddle/webhook — Paddle olay alıcısı. Bir sözleşmenin ödemesini
 * yazan ve kaldıran TEK yer (istemcideki "checkout tamamlandı" olayı hiçbir
 * hak açmaz).
 *
 * Yanıt kodları Paddle'ın yeniden deneme davranışına göre seçilir:
 *   403 — istek Paddle'ın IP listesinden gelmiyor (`GET /ips`, ortama göre;
 *         bkz. ip-allowlist.ts). Gövde okunmaz, hiçbir şey yazılmaz.
 *   401 — imza yok ya da tutmadı. Hiçbir şey yazılmaz.
 *   400 — imza geçerli ama gövde bozuk. Hiçbir şey yazılmaz.
 *   200 — ilgilenmediğimiz olay, ya da işlendi. 4xx dönmek Paddle'ı boşuna
 *         tekrarlatırdı.
 *   500 — para alındı ama sözleşmeye yazılamadı. Paddle'ın tekrar denemesini
 *         İSTİYORUZ; eksik bir env eklenip dağıtılırsa ödeme kendi kendini
 *         tamamlar.
 *   503 — webhook sırrı tanımlı değil (kurulum eksiği), ya da Paddle'ın IP
 *         listesi alınamadı (Paddle tekrar dener; ödeme kaybolmaz).
 *
 * İdempotency iki katmanlı:
 *   - olay: `paddle_webhook_events.event_id`. Başarıyla işlenen olay kaydedilir;
 *     aynı `event_id` yeniden gelirse (Paddle'ın tekrar denemesi, panelden
 *     "Replay") hiçbir şey yapılmadan 200 döner. 5xx yolları olayı KAYDETMEZ,
 *     ki Paddle'ın tekrar denemesi işlesin.
 *   - ödeme: `contract_payments.paddle_transaction_id` unique — iki teslim aynı
 *     anda gelse bile ikinci satır yazılmaz.
 */
export async function POST(request: Request) {
  let secret: string;
  try {
    secret = paddleWebhookSecret();
  } catch (error) {
    if (error instanceof PaddleConfigError) {
      logAppError("paddle/webhook", "PADDLE_WEBHOOK_SECRET tanımlı değil");
      return Response.json({ error: "unavailable" }, { status: 503 });
    }
    throw error;
  }

  let cidrs: string[];
  try {
    cidrs = await paddleWebhookCidrs();
  } catch (error) {
    logAppError("paddle/webhook: IP listesi alınamadı", error instanceof Error ? error.message : String(error));
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  const ip = clientIp(request.headers);
  if (!ip || !ipv4InCidrs(ip, cidrs)) {
    logAppError("paddle/webhook", "IP Paddle listesinde değil", { ip });
    return Response.json({ error: "forbidden" }, { status: 403 });
  }

  const rawBody = await request.text();
  if (!verifyPaddleSignature(rawBody, request.headers.get("paddle-signature"), secret)) {
    logAppError("paddle/webhook", "imza doğrulanamadı");
    return Response.json({ error: "invalid_signature" }, { status: 401 });
  }

  const event = parsePaddleEvent(rawBody);
  if (event.kind === "invalid") {
    logAppError("paddle/webhook", "gövde beklenen şekilde değil");
    return Response.json({ error: "invalid_body" }, { status: 400 });
  }
  if (event.kind === "ignored") {
    return Response.json({ ok: true, ignored: event.eventType });
  }

  const supabase = createAdminClient();

  const { data: seen, error: seenError } = await supabase.rpc("paddle_webhook_event_seen", {
    p_event_id: event.eventId,
  });
  if (seenError) {
    logAppError("paddle/webhook: paddle_webhook_event_seen", { code: seenError.code, message: seenError.message });
    return Response.json({ error: "event_check_failed" }, { status: 500 });
  }
  if (seen === true) {
    console.info("[paddle/webhook] olay daha önce işlendi", { event_id: event.eventId });
    return Response.json({ ok: true, duplicate: true });
  }

  const response = await handleEvent(supabase, event);
  if (response.ok) {
    const eventType = event.kind === "transaction_completed" ? "transaction.completed" : event.eventType;
    const { error } = await supabase.rpc("record_paddle_webhook_event", {
      p_event_id: event.eventId,
      p_event_type: eventType,
    });
    /* İş zaten yapıldı; olay kaydı düşerse tekrar teslim yine zararsız
       (ödeme/iade RPC'leri işlem kimliğine göre idempotent). 500 dönmek
       yapılmış işi Paddle'a "olmadı" diye bildirirdi. */
    if (error) {
      logAppError("paddle/webhook: record_paddle_webhook_event", {
        code: error.code,
        message: error.message,
        event_id: event.eventId,
      });
    }
  }
  return response;
}

async function handleEvent(
  supabase: ReturnType<typeof createAdminClient>,
  event: Exclude<ParsedPaddleEvent, { kind: "invalid" } | { kind: "ignored" }>,
): Promise<Response> {
  if (event.kind === "payment_failed") {
    // Yalnızca log: hak açılmaz, kapanmaz. Kullanıcı overlay'de tekrar deneyebilir.
    console.warn("[paddle/webhook] ödeme başarısız", { event_id: event.eventId, transaction_id: event.transactionId });
    return Response.json({ ok: true });
  }

  if (event.kind === "adjustment") {
    const { adjustment } = event;
    if (!adjustmentRevokesPayment(adjustment)) {
      console.info("[paddle/webhook] düzeltme hakkı değiştirmiyor", {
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
      logAppError("paddle/webhook: record_contract_refund", {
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
      logAppError("paddle/webhook", "PADDLE_PRICE_ID_PDF tanımlı değil", { transaction_id: transaction.id });
      return Response.json({ error: "unavailable" }, { status: 500 });
    }
    throw error;
  }
  if (!transaction.items.some((item) => item.price?.id === priceId)) {
    console.info("[paddle/webhook] bu ürünün işlemi değil", { transaction_id: transaction.id });
    return Response.json({ ok: true, ignored: "other_price" });
  }

  const customData = paddleCustomDataSchema.safeParse(transaction.custom_data);
  if (!customData.success) {
    // Bizim fiyatımız ama bizim yazmadığımız veri: para alındı, sözleşme bilinmiyor.
    logAppError("paddle/webhook: custom_data eksik ya da bozuk", { transaction_id: transaction.id });
    return Response.json({ error: "unknown_contract" }, { status: 500 });
  }

  const { data: inserted, error } = await supabase.rpc("record_contract_payment", {
    p_contract_id: customData.data.contract_id,
    p_transaction_id: transaction.id,
    p_consent_id: customData.data.consent_id,
  });
  if (error) {
    logAppError("paddle/webhook: record_contract_payment", {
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
      console.info("[paddle/webhook] e-posta yapılandırılmamış, bildirim atlandı");
      return;
    }
    logAppError("paddle/webhook: ödeme e-postası gönderilemedi", {
      transaction_id: transactionId,
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

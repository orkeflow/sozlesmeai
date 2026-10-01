import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

/**
 * Paddle Billing webhook imzası.
 *
 * Başlık: `Paddle-Signature: ts=1671552777;h1=eb4d0dc8…` — sır döndürme
 * sırasında birden fazla `h1` gelebilir, biri tutması yeterli. İmzalanan
 * metin `${ts}:${rawBody}`, algoritma HMAC-SHA256 (hex).
 *
 * HAM gövde şart: `request.json()` ile ayrıştırıp yeniden stringify etmek
 * farklı baytlar üretir ve imza hiçbir zaman tutmaz.
 *
 * `ts` penceresi yeniden oynatmaya karşı: 5 dakikadan eski (ya da ileri
 * tarihli) bir imza reddedilir. İdempotency ayrıca veritabanında — olay
 * düzeyinde `paddle_webhook_events.event_id`, ödeme düzeyinde
 * `contract_payments.paddle_transaction_id` (ikisi de unique) — yani pencere
 * tek savunma değil.
 */
const MAX_SIGNATURE_AGE_SECONDS = 5 * 60;

export function verifyPaddleSignature(
  rawBody: string,
  header: string | null,
  secret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): boolean {
  if (!header) return false;

  let ts: string | null = null;
  const signatures: string[] = [];
  for (const part of header.split(";")) {
    const [key, value] = part.split("=", 2).map((s) => s?.trim());
    if (!key || !value) continue;
    if (key === "ts") ts = value;
    else if (key === "h1") signatures.push(value);
  }
  if (!ts || !/^\d+$/.test(ts) || signatures.length === 0) return false;
  if (Math.abs(nowSeconds - Number(ts)) > MAX_SIGNATURE_AGE_SECONDS) return false;

  const computed = Buffer.from(createHmac("sha256", secret).update(`${ts}:${rawBody}`, "utf8").digest("hex"), "utf8");
  return signatures.some((signature) => {
    const received = Buffer.from(signature, "utf8");
    // timingSafeEqual farklı uzunlukta fırlatır; uzunluk zaten gizli değil.
    return received.length === computed.length && timingSafeEqual(received, computed);
  });
}

/* ── Olaylar ────────────────────────────────────────────────────────────────
   Yalnızca kullandığımız alanlar doğrulanır; Paddle'ın eklediği yeni alanlar
   ayrıştırmayı bozmaz (zod varsayılanı: bilinmeyen anahtarlar atılır). */

const envelopeSchema = z.object({
  event_id: z.string(),
  event_type: z.string(),
  data: z.unknown(),
});

/** Checkout rotasının işleme yazdığı `custom_data` (bkz. api.ts). */
export const paddleCustomDataSchema = z.object({
  contract_id: z.uuid(),
  consent_id: z.uuid(),
  user_id: z.uuid(),
  locale: z.string().max(8),
});
export type PaddleCustomData = z.infer<typeof paddleCustomDataSchema>;

const transactionSchema = z.object({
  id: z.string().min(1),
  status: z.string(),
  custom_data: z.unknown(),
  items: z.array(z.object({ price: z.object({ id: z.string() }).nullable().optional() })),
});

const adjustmentSchema = z.object({
  id: z.string().min(1),
  action: z.string(),
  transaction_id: z.string().min(1),
  status: z.string(),
  type: z.string().optional(),
});

export type ParsedPaddleEvent =
  | { kind: "invalid" }
  | { kind: "ignored"; eventType: string }
  | { kind: "payment_failed"; eventId: string; eventType: string; transactionId: string | null }
  | { kind: "transaction_completed"; eventId: string; transaction: z.infer<typeof transactionSchema> }
  | { kind: "adjustment"; eventId: string; eventType: string; adjustment: z.infer<typeof adjustmentSchema> };

export function parsePaddleEvent(rawBody: string): ParsedPaddleEvent {
  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return { kind: "invalid" };
  }
  const envelope = envelopeSchema.safeParse(json);
  if (!envelope.success) return { kind: "invalid" };
  const { event_id: eventId, event_type: eventType, data } = envelope.data;

  if (eventType === "transaction.completed") {
    const transaction = transactionSchema.safeParse(data);
    return transaction.success
      ? { kind: "transaction_completed", eventId, transaction: transaction.data }
      : { kind: "invalid" };
  }
  if (eventType === "transaction.payment_failed") {
    // Yalnızca log'a düşer; hakka dokunmaz. Kimlik yoksa da olay geçerli sayılır.
    const id = z.object({ id: z.string().min(1) }).safeParse(data);
    return { kind: "payment_failed", eventId, eventType, transactionId: id.success ? id.data.id : null };
  }
  if (eventType === "adjustment.created" || eventType === "adjustment.updated") {
    const adjustment = adjustmentSchema.safeParse(data);
    return adjustment.success ? { kind: "adjustment", eventId, eventType, adjustment: adjustment.data } : { kind: "invalid" };
  }
  return { kind: "ignored", eventType };
}

/**
 * Bir düzeltme (adjustment) sözleşmenin ücretsiz PDF hakkını kapatır mı?
 *
 * Kapatır: onaylanmış TAM iade ve onaylanmış ters ibraz (chargeback). Kısmi
 * iade kapatmaz — tek kalemli, tek fiyatlı bir üründe kısmi iade bir
 * operatör kararıdır (ör. kur farkı) ve kullanıcıyı PDF'inden etmek için
 * sebep değildir; log'a düşer. Bekleyen (`pending_approval`) ya da reddedilen
 * iade hiçbir şeyi değiştirmez; `adjustment.updated` onayı ayrıca getirir.
 */
export function adjustmentRevokesPayment(adjustment: { action: string; status: string; type?: string }): boolean {
  if (adjustment.status !== "approved") return false;
  if (adjustment.action === "chargeback") return true;
  return adjustment.action === "refund" && adjustment.type !== "partial";
}

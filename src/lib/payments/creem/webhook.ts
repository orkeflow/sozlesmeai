import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

/**
 * Webhook imza doğrulaması ve gövde ayrıştırması.
 *
 * İmza HAM GÖVDE üzerinden hesaplanır — `await request.json()` ile ayrıştırılıp
 * yeniden `JSON.stringify` edilmiş bir dize AYNI BAYTLAR DEĞİLDİR (anahtar
 * sırası, boşluk, sayı biçimi) ve imza tutmaz. Route bu yüzden
 * `await request.text()` okur ve ayrıştırmayı buraya bırakır.
 */

export function verifyWebhookSignature(rawBody: string, signature: string | null, secret: string): boolean {
  if (!signature) return false;

  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");

  // timingSafeEqual farklı uzunlukta tamponlarda THROW eder; uzunluk kontrolü
  // önce yapılır. Uzunluk zaten gizli değil (hex sha256 her zaman 64 karakter),
  // sızdırdığı bir bilgi yok.
  const received = Buffer.from(signature.trim(), "utf8");
  const computed = Buffer.from(expected, "utf8");
  if (received.length !== computed.length) return false;

  return timingSafeEqual(received, computed);
}

/**
 * `checkout.completed` gövdesi — yalnızca KULLANDIĞIMIZ alanlar.
 *
 * `metadata.workspace_id` zorunlu: onu biz gönderdik (checkout.ts), geri
 * gelmiyorsa ortada bizim başlatmadığımız ya da eski bir checkout vardır ve
 * kredi yazılmamalıdır. `order.id` de zorunlu — defterin idempotency anahtarı
 * o; onsuz Creem'in 5 denemeli yeniden gönderimi aynı ödemeyi 5 kez
 * kredilendirirdi.
 */
const checkoutCompletedSchema = z.object({
  id: z.string().min(1),
  eventType: z.literal("checkout.completed"),
  object: z.object({
    id: z.string().min(1),
    request_id: z.string().nullish(),
    status: z.string().nullish(),
    order: z.object({
      id: z.string().min(1),
      status: z.string().nullish(),
    }),
    metadata: z.object({
      workspace_id: z.string().uuid(),
      user_id: z.string().uuid().nullish(),
    }),
  }),
});

/** Olay türünü önce tek başına okur: ilgilenmediğimiz olaylar (abonelik
 *  olayları vb.) tam şemadan geçmek zorunda kalmasın — geçemezlerdi ve
 *  geçersiz gövde sanılıp 400 dönerdi, Creem de 5 kez yeniden denerdi. */
const envelopeSchema = z.object({ eventType: z.string().min(1) });

export type CheckoutCompleted = z.infer<typeof checkoutCompletedSchema>;

export type ParsedEvent =
  | { kind: "checkout_completed"; event: CheckoutCompleted }
  | { kind: "ignored"; eventType: string }
  | { kind: "invalid" };

export function parseWebhookEvent(rawBody: string): ParsedEvent {
  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return { kind: "invalid" };
  }

  const envelope = envelopeSchema.safeParse(json);
  if (!envelope.success) return { kind: "invalid" };

  if (envelope.data.eventType !== "checkout.completed") {
    return { kind: "ignored", eventType: envelope.data.eventType };
  }

  const parsed = checkoutCompletedSchema.safeParse(json);
  if (!parsed.success) return { kind: "invalid" };

  return { kind: "checkout_completed", event: parsed.data };
}

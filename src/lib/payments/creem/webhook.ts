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
 *
 * ÜRÜN ALANI (2026-09-15, paketlerle birlikte): kaç kredi yazılacağını bu
 * belirliyor. `nullish` ve iki yerde birden aranıyor (`object.product` ve
 * `order.product`), çünkü Creem'in gövdesinde alanın yeri sürüme/olaya göre
 * değişebiliyor ve dizeyle nesne biçimlerinin ikisi de belgelenmiş. Yokluğu
 * şemayı düşürmüyor: onun yerine `productIdOf` null döner ve route parayı
 * alınmış/kredisi yazılmamış bir durum olarak 500'le işaretler — Creem
 * yeniden dener, biz de eksik env'i o pencerede tamamlayabiliriz.
 */
const productRefSchema = z.union([z.string().min(1), z.object({ id: z.string().min(1) })]);
const checkoutCompletedSchema = z.object({
  id: z.string().min(1),
  eventType: z.literal("checkout.completed"),
  object: z.object({
    id: z.string().min(1),
    request_id: z.string().nullish(),
    status: z.string().nullish(),
    product: productRefSchema.nullish(),
    order: z.object({
      id: z.string().min(1),
      status: z.string().nullish(),
      product: productRefSchema.nullish(),
    }),
    metadata: z.object({
      workspace_id: z.string().uuid(),
      user_id: z.string().uuid().nullish(),
      /* İz için: hangi sözleşmenin PDF'i ödendi (2026-09-26). Paket
         döneminin `pack` alanı eski checkout'larda gelebilir; zod fazla
         alanı yok sayıyor. */
      contract_id: z.string().uuid().nullish(),
      /* "Ödemen alındı" e-postasının dili (2026-09-26); checkout'ta
         `hasLocale` ile doğrulanıp yazılıyor, burada yine de doğrulanır. */
      locale: z.string().nullish(),
      /* Çapraz kontrol için; kredi adedinin KAYNAĞI değil (config.ts). */
      credits: z.string().nullish(),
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

/** Olaydaki ürün kimliği — iki olası konum, iki olası biçim. Bulunamazsa
 *  `null` ve çağıran kredi YAZMAZ. */
export function productIdOf(event: CheckoutCompleted): string | null {
  const ref = event.object.product ?? event.object.order.product ?? null;
  if (ref === null) return null;
  return typeof ref === "string" ? ref : ref.id;
}

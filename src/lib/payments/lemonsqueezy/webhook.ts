import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

/**
 * Lemon Squeezy webhook imzası.
 *
 * Başlık: `X-Signature: <hex>` — HAM gövdenin, webhook oluşturulurken girilen
 * sırla HMAC-SHA256 özeti. HAM gövde şart: `request.json()` ile ayrıştırıp
 * yeniden stringify etmek farklı baytlar üretir ve imza hiçbir zaman tutmaz.
 *
 * YENİDEN OYNATMA PENCERESİ YOK: Lemon Squeezy imzaya zaman damgası koymuyor
 * ve olay kimliği göndermiyor (Paddle'ın `ts`/`event_id`sinin karşılığı yok).
 * İdempotency bu yüzden sipariş düzeyinde: sipariş kimliği
 * `contract_payments.paddle_transaction_id`de unique (kolon adı Paddle'dan
 * kaldı) ve iki RPC de ona göre idempotent — aynı olayı yeniden oynatmak ne
 * ikinci bir ödeme yazar ne de iade edilmiş bir ödemeyi geri açar
 * (`record_contract_payment` çakışmada hiçbir şey yapmaz).
 */
export function verifyLemonSqueezySignature(rawBody: string, header: string | null, secret: string): boolean {
  if (!header || !/^[0-9a-f]+$/i.test(header.trim())) return false;
  const computed = Buffer.from(createHmac("sha256", secret).update(rawBody, "utf8").digest("hex"), "utf8");
  const received = Buffer.from(header.trim().toLowerCase(), "utf8");
  // timingSafeEqual farklı uzunlukta fırlatır; uzunluk zaten gizli değil.
  return received.length === computed.length && timingSafeEqual(received, computed);
}

/* ── Olaylar ────────────────────────────────────────────────────────────────
   Yalnızca kullandığımız alanlar doğrulanır; Lemon Squeezy'nin eklediği yeni
   alanlar ayrıştırmayı bozmaz (zod varsayılanı: bilinmeyen anahtarlar atılır). */

/** Checkout rotasının yazdığı `custom` (bkz. api.ts) — webhook'ta `meta.custom_data`. */
export const lemonSqueezyCustomDataSchema = z.object({
  contract_id: z.uuid(),
  consent_id: z.uuid(),
  user_id: z.uuid(),
  locale: z.string().max(8),
});
export type LemonSqueezyCustomData = z.infer<typeof lemonSqueezyCustomDataSchema>;

/** Paket checkout'unun yazdığı `custom` (2026-10-14) — `pack_id` niyet satırı. */
export const lemonSqueezyPackCustomDataSchema = z.object({
  pack_id: z.uuid(),
  workspace_id: z.uuid(),
  user_id: z.uuid(),
  locale: z.string().max(8),
});
export type LemonSqueezyPackCustomData = z.infer<typeof lemonSqueezyPackCustomDataSchema>;

const envelopeSchema = z.object({
  meta: z.object({
    event_name: z.string(),
    test_mode: z.boolean().optional(),
    custom_data: z.unknown().optional(),
  }),
  data: z.unknown(),
});

const orderSchema = z.object({
  type: z.literal("orders"),
  id: z.union([z.string(), z.number()]).transform(String),
  attributes: z.object({
    status: z.string(),
    refunded: z.boolean().optional(),
    first_order_item: z.object({ variant_id: z.union([z.string(), z.number()]).transform(String) }),
  }),
});
export type LemonSqueezyOrder = z.infer<typeof orderSchema>;

export type ParsedLemonSqueezyEvent =
  | { kind: "invalid" }
  | { kind: "ignored"; eventName: string }
  | { kind: "order_created"; order: LemonSqueezyOrder; customData: unknown; testMode: boolean }
  | { kind: "order_refunded"; order: LemonSqueezyOrder; customData: unknown; testMode: boolean };

/**
 * `eventName` başlıktan (`X-Event-Name`) değil gövdeden (`meta.event_name`)
 * okunur: imzalı olan gövde.
 */
export function parseLemonSqueezyEvent(rawBody: string): ParsedLemonSqueezyEvent {
  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return { kind: "invalid" };
  }
  const envelope = envelopeSchema.safeParse(json);
  if (!envelope.success) return { kind: "invalid" };
  const { meta, data } = envelope.data;
  const testMode = meta.test_mode === true;

  if (meta.event_name === "order_created" || meta.event_name === "order_refunded") {
    const order = orderSchema.safeParse(data);
    if (!order.success) return { kind: "invalid" };
    return meta.event_name === "order_created"
      ? { kind: "order_created", order: order.data, customData: meta.custom_data, testMode }
      : { kind: "order_refunded", order: order.data, customData: meta.custom_data, testMode };
  }
  return { kind: "ignored", eventName: meta.event_name };
}

/**
 * Bir iade sözleşmenin ücretsiz PDF hakkını kapatır mı?
 *
 * Kapatır: TAM iade (`status = "refunded"`). Kısmi iade (`partial_refund`)
 * kapatmaz — tek kalemli, tek fiyatlı bir üründe kısmi iade bir operatör
 * kararıdır ve kullanıcıyı PDF'inden etmek için sebep değildir; log'a düşer.
 * (Belge PAKETİNDE kısmi iade işlenir: orantılı iadenin normal yolu odur ve
 * paketin kullanılmamış belgelerini kapatır — bkz. webhook rotası.)
 *
 * Ters ibraz (chargeback) için Lemon Squeezy'nin ayrı bir webhook olayı yok;
 * panelde kaybedilen bir itiraz siparişi iade durumuna çekerse bu yoldan
 * kapanır, çekmezse elle `record_contract_refund` gerekir (bkz. docs/billing.md).
 */
export function refundRevokesPayment(order: LemonSqueezyOrder): boolean {
  return order.attributes.status === "refunded";
}

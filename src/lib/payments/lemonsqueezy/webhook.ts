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

/**
 * ESKİ biçim: 2026-10-14 öncesi tek sözleşme checkout'unun `custom`'ı. Geçişten
 * önce açılmış (24 saat geçerli) checkout'ların siparişleri ve o siparişlerin
 * iadeleri için okunur; yeni checkout bu biçimi yazmaz.
 */
export const lemonSqueezyCustomDataSchema = z.object({
  contract_id: z.uuid(),
  consent_id: z.uuid(),
  user_id: z.uuid(),
  locale: z.string().max(8),
});
export type LemonSqueezyCustomData = z.infer<typeof lemonSqueezyCustomDataSchema>;

/**
 * Sözleşme hakkı alımı (2026-10-14). `purchase_id` checkout'tan ÖNCE yazılan
 * niyet satırıdır (`create_rights_intent`); webhook hakkı custom_data'ya değil
 * o satıra bağlar ('purchase_mismatch'). Alım bir sözleşme ekranından
 * başladıysa sözleşme niyet satırındadır, burada değil.
 */
export const lemonSqueezyRightsCustomDataSchema = z.object({
  purchase_id: z.uuid(),
  user_id: z.uuid(),
  locale: z.string().max(8),
});
export type LemonSqueezyRightsCustomData = z.infer<typeof lemonSqueezyRightsCustomDataSchema>;

/** Aylık Sınırsız abonelik (2026-10-14) — `subscription_intent_id` niyet satırı. */
export const lemonSqueezySubscriptionCustomDataSchema = z.object({
  subscription_intent_id: z.uuid(),
  user_id: z.uuid(),
  locale: z.string().max(8),
});
export type LemonSqueezySubscriptionCustomData = z.infer<typeof lemonSqueezySubscriptionCustomDataSchema>;

const envelopeSchema = z.object({
  meta: z.object({
    event_name: z.string(),
    test_mode: z.boolean().optional(),
    custom_data: z.unknown().optional(),
  }),
  data: z.unknown(),
});

const idSchema = z.union([z.string(), z.number()]).transform(String);

const orderSchema = z.object({
  type: z.literal("orders"),
  id: idSchema,
  attributes: z.object({
    status: z.string(),
    refunded: z.boolean().optional(),
    /**
     * Siparişe uygulanan indirim (en küçük birim). İmzalı gövdeden okunur.
     * Hak ve eski tek sözleşme siparişlerinde 0 olmalı: tek indirim kodu
     * aboneliğin ilk ay fiyatıdır, hak siparişi indirimliyse hak açılmaz
     * (güvenlik incelemesi 2026-10-15; bkz. webhook rotası).
     */
    discount_total: z.number().int().nonnegative(),
    first_order_item: z.object({ variant_id: idSchema }),
  }),
});
export type LemonSqueezyOrder = z.infer<typeof orderSchema>;

/**
 * Abonelik nesnesi. `status`: on_trial | active | paused | past_due | unpaid |
 * cancelled | expired. `renews_at` dönemin sonu; `ends_at` iptal edilmiş/sona
 * ermiş aboneliğin bittiği an (yoksa null). `updated_at` olaylar sırasız
 * gelirse eskisini ayırmak için (`record_subscription_state`).
 */
const subscriptionSchema = z.object({
  type: z.literal("subscriptions"),
  id: idSchema,
  attributes: z.object({
    status: z.enum(["on_trial", "active", "paused", "past_due", "unpaid", "cancelled", "expired"]),
    variant_id: idSchema,
    renews_at: z.string().nullable(),
    ends_at: z.string().nullable(),
    updated_at: z.string(),
  }),
});
export type LemonSqueezySubscription = z.infer<typeof subscriptionSchema>;

/** Durumu taşıyan abonelik olayları; hepsinin `data`sı abonelik nesnesidir. */
const SUBSCRIPTION_STATE_EVENTS = new Set([
  "subscription_created",
  "subscription_updated",
  "subscription_cancelled",
  "subscription_resumed",
  "subscription_expired",
  "subscription_paused",
  "subscription_unpaused",
]);

export type ParsedLemonSqueezyEvent =
  | { kind: "invalid" }
  | { kind: "ignored"; eventName: string }
  | { kind: "order_created"; order: LemonSqueezyOrder; customData: unknown; testMode: boolean }
  | { kind: "order_refunded"; order: LemonSqueezyOrder; customData: unknown; testMode: boolean }
  | {
      kind: "subscription_state";
      eventName: string;
      subscription: LemonSqueezySubscription;
      customData: unknown;
      testMode: boolean;
    }
  | { kind: "subscription_payment_refunded"; customData: unknown; testMode: boolean };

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
  if (SUBSCRIPTION_STATE_EVENTS.has(meta.event_name)) {
    const subscription = subscriptionSchema.safeParse(data);
    if (!subscription.success) return { kind: "invalid" };
    return {
      kind: "subscription_state",
      eventName: meta.event_name,
      subscription: subscription.data,
      customData: meta.custom_data,
      testMode,
    };
  }
  if (meta.event_name === "subscription_payment_refunded") {
    return { kind: "subscription_payment_refunded", customData: meta.custom_data, testMode };
  }
  return { kind: "ignored", eventName: meta.event_name };
}

/**
 * Bir iade TAM iade mi (`status = "refunded"`)?
 *
 * ESKİ tek sözleşme siparişinde yalnızca tam iade sözleşmenin ücretsiz PDF
 * hakkını kapatır; kısmi iade (`partial_refund`) log'a düşer. HAK ALIMINDA
 * kısmi iade orantılı iadenin normal yoludur: kullanılmamış haklar kapanır,
 * harcananlar kalır (`record_rights_refund`).
 *
 * Ters ibraz (chargeback) için Lemon Squeezy'nin ayrı bir webhook olayı yok;
 * panelde kaybedilen bir itiraz siparişi iade durumuna çekerse bu yoldan
 * kapanır, çekmezse elle `record_contract_refund` gerekir (bkz. docs/billing.md).
 */
export function refundRevokesPayment(order: LemonSqueezyOrder): boolean {
  return order.attributes.status === "refunded";
}

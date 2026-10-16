import "server-only";

import { z } from "zod";

import {
  LEMONSQUEEZY_API_BASE_URL,
  LemonSqueezyConfigError,
  lemonSqueezyApiKey,
  lemonSqueezyFirstMonthDiscountCode,
  lemonSqueezyStoreId,
  lemonSqueezySubscriptionVariantId,
  lemonSqueezyVariantId,
} from "@/lib/payments/lemonsqueezy/config";
import type {
  LemonSqueezyRightsCustomData,
  LemonSqueezySubscriptionCustomData,
} from "@/lib/payments/lemonsqueezy/webhook";

/** Barındırılan ödeme sayfasının ne kadar süre açık kalacağı. */
const CHECKOUT_TTL_MS = 24 * 60 * 60 * 1000;

const createdCheckoutSchema = z.object({
  data: z.object({ attributes: z.object({ url: z.url() }) }),
});

function headers(): HeadersInit {
  return {
    Authorization: `Bearer ${lemonSqueezyApiKey()}`,
    Accept: "application/vnd.api+json",
    "Content-Type": "application/vnd.api+json",
  };
}

async function failure(response: Response, what: string): Promise<Error> {
  // Gövde (Lemon Squeezy'nin hata ayrıntısı) çağıranın log'una gider, istemciye değil.
  const detail = await response.text().catch(() => "");
  return new Error(`lemonsqueezy: ${what} ${response.status} ${detail.slice(0, 500)}`);
}

/**
 * Ödeme sayfasını SUNUCUDA oluşturur ve adresini döner.
 *
 * Neden istemcideki bir "Satın al" bağlantısı değil: bağlantıya sorgu
 * parametresiyle eklenen `checkout[custom]` ve adet tarayıcıda
 * değiştirilebilir. Checkout burada yaratılınca `custom` (niyet satırı,
 * kullanıcı) bizim yazdığımız değerdir ve webhook'ta `meta.custom_data` olarak
 * geri gelir. Webhook yine de siparişin varyantını ve adedini ayrıca doğrular.
 *
 * E-posta yalnızca ön doldurma — kullanıcı ödeme formunda değiştirebilir;
 * bildirim e-postası yine hesabın profil adresine gider (bkz. webhook).
 */
async function createCheckout(input: {
  variantId: string;
  checkoutData: Record<string, unknown>;
  /** `checkout_options`e eklenir (`embed: false` her zaman). */
  checkoutOptions?: Record<string, unknown>;
  customData: Record<string, string>;
  email: string | null;
  redirectUrl: string;
}): Promise<string> {
  const response = await fetch(`${LEMONSQUEEZY_API_BASE_URL}/checkouts`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({
      data: {
        type: "checkouts",
        attributes: {
          checkout_data: {
            ...(input.email ? { email: input.email } : {}),
            ...input.checkoutData,
            custom: input.customData,
          },
          product_options: {
            enabled_variants: [Number(input.variantId)],
            redirect_url: input.redirectUrl,
          },
          checkout_options: { embed: false, ...input.checkoutOptions },
          expires_at: new Date(Date.now() + CHECKOUT_TTL_MS).toISOString(),
        },
        relationships: {
          store: { data: { type: "stores", id: lemonSqueezyStoreId() } },
          variant: { data: { type: "variants", id: input.variantId } },
        },
      },
    }),
    cache: "no-store",
  });

  if (!response.ok) throw await failure(response, "checkout create");
  const parsed = createdCheckoutSchema.safeParse(await response.json());
  if (!parsed.success) throw new Error("lemonsqueezy: checkout create response shape");
  return parsed.data.data.attributes.url;
}

/**
 * Sözleşme hakkı ödeme sayfası (2026-10-14). Adet sitede seçilir ve hem niyet
 * satırına hem `variant_quantities`e yazılır; webhook siparişteki adedin
 * niyetle aynı olmasını şart koşar (`record_rights_purchase`).
 *
 * İndirim kodu alanı GİZLİ (`discount: false`): haklar indirimsiz satılır,
 * mağazadaki tek kod aboneliğin ilk ay fiyatıdır. Bu yalnızca alanı gizler —
 * yetkili kontrol webhook'ta (`discount_total > 0` → hak açılmaz).
 */
export async function createRightsCheckout(input: {
  quantity: number;
  customData: LemonSqueezyRightsCustomData;
  email: string | null;
  redirectUrl: string;
}): Promise<string> {
  const variantId = lemonSqueezyVariantId();
  return createCheckout({
    variantId,
    checkoutData: { variant_quantities: [{ variant_id: Number(variantId), quantity: input.quantity }] },
    checkoutOptions: { discount: false },
    customData: input.customData,
    email: input.email,
    redirectUrl: input.redirectUrl,
  });
}

/**
 * Aylık Sınırsız ödeme sayfası (2026-10-14). İlk ay indirim kodu tanımlıysa
 * önceden doldurulur (`duration: once` — yalnızca ilk ödeme).
 */
export async function createSubscriptionCheckout(input: {
  customData: LemonSqueezySubscriptionCustomData;
  email: string | null;
  redirectUrl: string;
}): Promise<string> {
  const variantId = lemonSqueezySubscriptionVariantId();
  if (!variantId) throw new LemonSqueezyConfigError("LEMONSQUEEZY_SUBSCRIPTION_VARIANT_ID tanımlı değil");
  const discountCode = lemonSqueezyFirstMonthDiscountCode();
  return createCheckout({
    variantId,
    checkoutData: discountCode ? { discount_code: discountCode } : {},
    customData: input.customData,
    email: input.email,
    redirectUrl: input.redirectUrl,
  });
}

const orderItemsSchema = z.object({
  data: z.array(
    z.object({
      attributes: z.object({
        variant_id: z.union([z.string(), z.number()]).transform(String),
        quantity: z.number().int().positive(),
        price: z.number().int().positive(),
      }),
    }),
  ),
});

/**
 * Siparişin kalemi: adet ve birim fiyat (kuruş). Webhook'un `first_order_item`
 * nesnesi adedi TAŞIMIYOR (Lemon Squeezy belgesi), o yüzden sipariş kalemleri
 * API'den okunur. Tek kalem beklenir (checkout tek varyant açar).
 */
export async function fetchOrderItem(orderId: string): Promise<{ variantId: string; quantity: number; unitPriceKurus: number }> {
  const url = `${LEMONSQUEEZY_API_BASE_URL}/order-items?filter[order_id]=${encodeURIComponent(orderId)}`;
  const response = await fetch(url, { headers: headers(), cache: "no-store" });
  if (!response.ok) throw await failure(response, "order-items");
  const parsed = orderItemsSchema.safeParse(await response.json());
  if (!parsed.success || parsed.data.data.length !== 1) throw new Error("lemonsqueezy: order-items response shape");
  const item = parsed.data.data[0].attributes;
  return { variantId: item.variant_id, quantity: item.quantity, unitPriceKurus: item.price };
}

/** `workspace_subscriptions.subscription_ref` ↔ Lemon Squeezy abonelik kimliği. */
export function subscriptionRef(subscriptionId: string): string {
  return `ls:sub:${subscriptionId}`;
}
export function subscriptionIdFromRef(ref: string): string | null {
  const match = /^ls:sub:(\d+)$/.exec(ref);
  return match ? match[1] : null;
}

/**
 * Aboneliği iptal eder (`DELETE /v1/subscriptions/:id`). Lemon Squeezy durumu
 * `cancelled` yapar ve `ends_at`i dönemin sonuna koyar; erişim o ana kadar
 * sürer. Yerel satırı webhook (`subscription_cancelled`) günceller.
 * Abonelik Sözleşmeleri Yön. m. 23/3: fesih, kurulduğu kadar kolay olmalı —
 * düğme uygulamanın içinde.
 */
export async function cancelSubscription(subscriptionId: string): Promise<void> {
  const response = await fetch(`${LEMONSQUEEZY_API_BASE_URL}/subscriptions/${encodeURIComponent(subscriptionId)}`, {
    method: "DELETE",
    headers: headers(),
    cache: "no-store",
  });
  if (!response.ok) throw await failure(response, "subscription cancel");
}

const subscriptionUrlsSchema = z.object({
  data: z.object({ attributes: z.object({ urls: z.object({ customer_portal: z.url() }) }) }),
});

/**
 * Müşteri portalının imzalı adresi (ödeme yöntemi, faturalar). Adres süreli —
 * her tıklamada API'den taze okunur, saklanmaz.
 */
export async function subscriptionPortalUrl(subscriptionId: string): Promise<string> {
  const response = await fetch(`${LEMONSQUEEZY_API_BASE_URL}/subscriptions/${encodeURIComponent(subscriptionId)}`, {
    headers: headers(),
    cache: "no-store",
  });
  if (!response.ok) throw await failure(response, "subscription read");
  const parsed = subscriptionUrlsSchema.safeParse(await response.json());
  if (!parsed.success) throw new Error("lemonsqueezy: subscription response shape");
  return parsed.data.data.attributes.urls.customer_portal;
}

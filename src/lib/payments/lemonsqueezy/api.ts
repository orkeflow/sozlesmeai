import "server-only";

import { z } from "zod";

import {
  LEMONSQUEEZY_API_BASE_URL,
  lemonSqueezyApiKey,
  lemonSqueezyPackVariantId,
  lemonSqueezyStoreId,
  lemonSqueezyVariantId,
} from "@/lib/payments/lemonsqueezy/config";
import type { LemonSqueezyCustomData, LemonSqueezyPackCustomData } from "@/lib/payments/lemonsqueezy/webhook";
import type { DocumentPackCode } from "@/lib/billing/price";

/** Barındırılan ödeme sayfasının ne kadar süre açık kalacağı. */
const CHECKOUT_TTL_MS = 24 * 60 * 60 * 1000;

const createdCheckoutSchema = z.object({
  data: z.object({ attributes: z.object({ url: z.url() }) }),
});

/**
 * Ödeme sayfasını SUNUCUDA oluşturur ve adresini döner.
 *
 * Neden istemcideki bir "Satın al" bağlantısı değil: bağlantıya sorgu
 * parametresiyle eklenen `checkout[custom]` tarayıcıda değiştirilebilir.
 * Checkout burada yaratılınca `custom` (sözleşme, onay kaydı, kullanıcı)
 * bizim yazdığımız değerdir ve webhook'ta `meta.custom_data` olarak geri gelir.
 * Webhook yine de siparişin varyantını ayrıca doğrular.
 *
 * E-posta yalnızca ön doldurma — kullanıcı ödeme formunda değiştirebilir;
 * bildirim e-postası yine hesabın profil adresine gider (bkz. webhook).
 */
export async function createPdfCheckout(input: {
  customData: LemonSqueezyCustomData;
  email: string | null;
  redirectUrl: string;
}): Promise<string> {
  return createCheckout({ ...input, variantId: lemonSqueezyVariantId() });
}

/**
 * Belge paketi ödeme sayfası (2026-10-14). `custom` paket NİYET satırını
 * taşır; webhook hakkı custom_data'ya değil o satıra bağlar
 * (`record_pack_purchase`, 'pack_mismatch').
 */
export async function createPackCheckout(input: {
  pack: DocumentPackCode;
  customData: LemonSqueezyPackCustomData;
  email: string | null;
  redirectUrl: string;
}): Promise<string> {
  return createCheckout({
    customData: input.customData,
    email: input.email,
    redirectUrl: input.redirectUrl,
    variantId: lemonSqueezyPackVariantId(input.pack),
  });
}

async function createCheckout(input: {
  variantId: string;
  customData: LemonSqueezyCustomData | LemonSqueezyPackCustomData;
  email: string | null;
  redirectUrl: string;
}): Promise<string> {
  const { variantId } = input;
  const response = await fetch(`${LEMONSQUEEZY_API_BASE_URL}/checkouts`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${lemonSqueezyApiKey()}`,
      Accept: "application/vnd.api+json",
      "Content-Type": "application/vnd.api+json",
    },
    body: JSON.stringify({
      data: {
        type: "checkouts",
        attributes: {
          checkout_data: {
            ...(input.email ? { email: input.email } : {}),
            custom: input.customData,
          },
          product_options: {
            enabled_variants: [Number(variantId)],
            redirect_url: input.redirectUrl,
          },
          checkout_options: { embed: false },
          expires_at: new Date(Date.now() + CHECKOUT_TTL_MS).toISOString(),
        },
        relationships: {
          store: { data: { type: "stores", id: lemonSqueezyStoreId() } },
          variant: { data: { type: "variants", id: variantId } },
        },
      },
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    // Gövde (Lemon Squeezy'nin hata ayrıntısı) çağıranın log'una gider, istemciye değil.
    const detail = await response.text().catch(() => "");
    throw new Error(`lemonsqueezy: checkout create ${response.status} ${detail.slice(0, 500)}`);
  }

  const parsed = createdCheckoutSchema.safeParse(await response.json());
  if (!parsed.success) throw new Error("lemonsqueezy: checkout create response shape");
  return parsed.data.data.attributes.url;
}

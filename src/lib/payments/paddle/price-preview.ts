import "server-only";

import { z } from "zod";

import { paddleApiBaseUrl, paddleApiKey, paddleCheckoutConfigured, paddlePriceId } from "@/lib/payments/paddle/config";

/**
 * Landing fiyat kartı İÇİN: Paddle'ın REST `/pricing-preview`'i, sunucuda.
 * Ödeme adımının aksine burada istemciye Paddle.js YÜKLENMİYOR — ziyaretçinin
 * çoğu hiç ödeme adımına gelmiyor, marketing sayfasına üçüncü taraf betik
 * eklemek bunun karşılığında gereksiz (bkz. plan: checkout adımı ayrı,
 * client.ts → previewPdfPrice).
 *
 * REST yanıtı snake_case — Paddle.js'in camelCase'inden FARKLI.
 */
const pricePreviewResponseSchema = z.object({
  data: z.object({
    details: z.object({
      line_items: z.array(z.object({ formatted_totals: z.object({ total: z.string().min(1) }) })).min(1),
    }),
  }),
});

export async function fetchPdfPricePreview(countryCode?: string): Promise<string | null> {
  if (!paddleCheckoutConfigured()) return null;

  try {
    const response = await fetch(`${paddleApiBaseUrl()}/pricing-preview`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${paddleApiKey()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        items: [{ price_id: paddlePriceId(), quantity: 1 }],
        ...(countryCode ? { address: { country_code: countryCode } } : {}),
      }),
      cache: "no-store",
    });
    if (!response.ok) return null;

    const parsed = pricePreviewResponseSchema.safeParse(await response.json());
    if (!parsed.success) return null;
    return parsed.data.data.details.line_items[0].formatted_totals.total;
  } catch {
    return null;
  }
}

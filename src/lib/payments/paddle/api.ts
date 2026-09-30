import "server-only";

import { z } from "zod";

import { paddleApiBaseUrl, paddleApiKey, paddlePriceId } from "@/lib/payments/paddle/config";
import type { PaddleCustomData } from "@/lib/payments/paddle/webhook";

const createdTransactionSchema = z.object({
  data: z.object({ id: z.string().min(1) }),
});

/**
 * Ödeme penceresinin açacağı işlemi SUNUCUDA oluşturur.
 *
 * Neden istemcide `items` + `customData` ile açılmıyor: Paddle.js'e istemciden
 * verilen `customData` tarayıcıda değiştirilebilir. İşlem burada yaratılınca
 * `custom_data` (sözleşme, onay kaydı, kullanıcı) bizim yazdığımız değerdir ve
 * webhook ona güvenebilir. İstemci yalnızca işlem kimliğini açar.
 *
 * Müşteri/adres verilmiyor: işlem `draft` doğar, Paddle.js e-posta ve ülkeyi
 * kendi formunda toplar (vergi Paddle'ın hesabı — kayıtlı satıcı o).
 */
export async function createPdfTransaction(customData: PaddleCustomData): Promise<string> {
  const response = await fetch(`${paddleApiBaseUrl()}/transactions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${paddleApiKey()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      items: [{ price_id: paddlePriceId(), quantity: 1 }],
      custom_data: customData,
      collection_mode: "automatic",
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    // Gövde (Paddle'ın hata ayrıntısı) çağıranın log'una gider, istemciye değil.
    const detail = await response.text().catch(() => "");
    throw new Error(`paddle: transaction create ${response.status} ${detail.slice(0, 500)}`);
  }

  const parsed = createdTransactionSchema.safeParse(await response.json());
  if (!parsed.success) throw new Error("paddle: transaction create response shape");
  return parsed.data.data.id;
}

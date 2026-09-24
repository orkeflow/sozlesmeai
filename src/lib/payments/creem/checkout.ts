import "server-only";

import { z } from "zod";

import { CREDIT_PACKS, creemApiKey, creemBaseUrl, creemProductIdFor, type CreditPackId } from "./config";

/**
 * Creem checkout oturumu oluşturur ve kullanıcının yönlendirileceği barındırılan
 * ödeme adresini döndürür.
 *
 * `metadata` BURADA, sunucuda set edilir ve webhook'ta aynen geri gelir —
 * webhook'un "hangi cüzdana yazacağım" sorusunu cevaplamasının tek yolu bu.
 * İstemciden gelen hiçbir değer buraya konmaz: `workspace_id`'yi istemci
 * seçebilseydi, kendi ödemesini başkasının cüzdanına değil, başkasının
 * ödemesini kendi cüzdanına yazdırabilirdi.
 */

/** Yanıtın yalnızca KULLANDIĞIMIZ alanları. Creem'in eklediği başka alanlar
 *  yok sayılır (zod varsayılanı) — sağlayıcı yeni alan eklediğinde çökmeyiz. */
const checkoutResponseSchema = z.object({
  id: z.string().min(1),
  checkout_url: z.string().url(),
});

export type CreemCheckout = { checkoutId: string; checkoutUrl: string };

export async function createCreditCheckout(input: {
  /** Satın alınan kredi paketi. İSTEMCİDEN gelebilir ve bu bir açık değil:
   *  bu bir ÜRÜN SEÇİMİ, tutarı o ürün için Creem tahsil ediyor — kullanıcı
   *  "150'lik seçip 3'lük ödeyemez". İstemciden gelemeyecek olan `workspaceId`
   *  ve o aşağıda, sunucuda okunuyor. */
  pack: CreditPackId;
  /** Webhook'ta geri gelecek — krediyi bu workspace'e yazacağız. */
  workspaceId: string;
  /** Yalnızca iz amaçlı; kredi kullanıcıya değil workspace'e yazılır. */
  userId: string;
  /** Creem ödeme formunu bu adresle ön-doldurur; kullanıcı değiştirebilir. */
  email?: string;
  /** Ödeme sonrası dönülecek uygulama adresi. */
  successUrl: string;
  /** Bizim ürettiğimiz istek kimliği — Creem bunu hem dönüş adresinde hem
   *  webhook'ta geri verir. Defter idempotency'si order id'ye bağlı olduğu için
   *  bu alan izleme/log amaçlıdır, çift harcama koruması DEĞİL. */
  requestId: string;
}): Promise<CreemCheckout> {
  const response = await fetch(`${creemBaseUrl()}/checkouts`, {
    method: "POST",
    headers: {
      "x-api-key": creemApiKey(),
      "content-type": "application/json",
    },
    body: JSON.stringify({
      product_id: creemProductIdFor(input.pack),
      request_id: input.requestId,
      // Adet hep 1: kaç kredi verileceğini ÜRÜN belirliyor, `units` değil.
      units: 1,
      success_url: input.successUrl,
      ...(input.email ? { customer: { email: input.email } } : {}),
      metadata: {
        workspace_id: input.workspaceId,
        user_id: input.userId,
        /* Yalnızca ÇAPRAZ KONTROL ve iz için. Webhook kredi adedini buradan
           DEĞİL, Creem'in bildirdiği product_id'den çözüyor — gerekçe
           config.ts → creditsForProductId. */
        pack: input.pack,
        credits: String(CREDIT_PACKS[input.pack].credits),
      },
    }),
    // Ödeme oluşturma asla önbelleğe alınmaz.
    cache: "no-store",
  });

  if (!response.ok) {
    // Gövde sağlayıcının ham hatası — istemciye ASLA gitmez, yalnızca sunucu
    // logunda kalır (src/lib/db/errors.ts'deki aynı disiplin).
    const body = await response.text().catch(() => "");
    throw new Error(`creem: checkout ${response.status} ${body.slice(0, 500)}`);
  }

  const parsed = checkoutResponseSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error("creem: checkout yanıtı beklenen şekilde değil");
  }

  return { checkoutId: parsed.data.id, checkoutUrl: parsed.data.checkout_url };
}

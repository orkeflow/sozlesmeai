import "server-only";

import { z } from "zod";

import { PDF_PRODUCT, creemApiKey, creemBaseUrl, creemProductId } from "./config";

/**
 * Creem checkout oturumu oluşturur ve ödeme formunun adresini döndürür.
 *
 * Bu adres artık BİR YERE YÖNLENDİRME DEĞİL: `pdf-checkout-dialog.tsx` onu
 * Creem'in gömülü çerçevesine (`@creem_io/react`) veriyor ve form bizim
 * modalımızın içinde çiziliyor. Sunucu tarafı yine de değişmiyor — oturumu
 * gizli anahtarla burada üretmek, fiyat bütünlüğünü sunucuda tutan şey.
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

export async function createPdfCheckout(input: {
  /** Webhook'ta geri gelecek — krediyi bu workspace'e yazacağız. Sunucuda,
   *  sözleşmenin kendi satırından okunuyor; istemciden gelmiyor. */
  workspaceId: string;
  /** Hangi sözleşmenin PDF'i için ödendiği — iz amaçlı. Kredi workspace'e
   *  yazılır, PDF rotası onu `pdf:<contract_id>` anahtarıyla harcar. */
  contractId: string;
  /** "Ödemen alındı" e-postasının dili — webhook'ta isteğin dili bilinmiyor. */
  locale: string;
  /** Yalnızca iz amaçlı; kredi kullanıcıya değil workspace'e yazılır. */
  userId: string;
  /** Creem ödeme formunu bu adresle ön-doldurur; kullanıcı değiştirebilir. */
  email?: string;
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
      product_id: creemProductId(),
      request_id: input.requestId,
      // Adet hep 1: kaç kredi verileceğini ÜRÜN belirliyor, `units` değil.
      units: 1,
      /* `success_url` KASITLI OLARAK GÖNDERİLMİYOR (2026-09-23) ve bu bir
         eksiklik değil, gömülü çerçevenin çalışma şartı. `@creem_io/embed`'in
         `subscribe()`'ı, ödeme bittiğinde gelen mesajda `redirectUrl` varsa
         3 sn sonra `window.location.href = url` diyor — yani bir dönüş adresi
         verdiğimiz anda SDK üst pencereyi kendi gezdiriyor ve modal da,
         bakiyeyi bekleyen yoklama da havaya uçuyor. Adres yoksa zamanlayıcı
         hiç kurulmuyor; ödeme sonrası ekranı tamamen biz yönetiyoruz.
         Kullanıcıyı bir sayfaya taşımadığımız için zaten dönecek yer de yok. */
      ...(input.email ? { customer: { email: input.email } } : {}),
      metadata: {
        workspace_id: input.workspaceId,
        user_id: input.userId,
        contract_id: input.contractId,
        locale: input.locale,
        /* Yalnızca ÇAPRAZ KONTROL ve iz için. Webhook kredi adedini buradan
           DEĞİL, Creem'in bildirdiği product_id'den çözüyor — gerekçe
           config.ts → creditsForProductId. */
        credits: String(PDF_PRODUCT.credits),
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

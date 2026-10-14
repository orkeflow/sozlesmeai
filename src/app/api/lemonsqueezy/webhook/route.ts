/* Webhook'u Lemon Squeezy çağırır: ortada kullanıcı oturumu YOKTUR, dolayısıyla
   RLS'li istemciyle ödeme yazılamaz. Yazma yüzeyi SECURITY DEFINER RPC'lerle
   sınırlı (`record_contract_payment`, `record_contract_refund`,
   `record_pack_purchase`, `record_pack_refund` — hepsi yalnızca service_role'e
   grant edilmiş); service role burada "her şeyi
   yapabilen istemci" değil, "o fonksiyonları çağırabilen kimlik" olarak
   kullanılıyor. İkinci gerekçeli çağrı yeri; birincisi s/[token]. */
// eslint-disable-next-line no-restricted-imports -- gerekçe yukarıda
import { createAdminClient } from "@/lib/supabase/admin";
import { hasLocale } from "next-intl";

import { routing } from "@/i18n/routing";
import { EmailConfigError } from "@/lib/email/config";
import { sendEmail } from "@/lib/email/send";
import { buildPdfReadyEmail } from "@/lib/email/templates";
import { logAppError } from "@/lib/dev/error-log";
import { documentPack, type DocumentPackCode } from "@/lib/billing/price";
import {
  LemonSqueezyConfigError,
  productForVariant,
  lemonSqueezyWebhookSecret,
  type LemonSqueezyProduct,
} from "@/lib/payments/lemonsqueezy/config";
import {
  lemonSqueezyCustomDataSchema,
  lemonSqueezyPackCustomDataSchema,
  parseLemonSqueezyEvent,
  refundRevokesPayment,
  verifyLemonSqueezySignature,
  type LemonSqueezyCustomData,
  type LemonSqueezyOrder,
} from "@/lib/payments/lemonsqueezy/webhook";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * `contract_payments.paddle_transaction_id`e yazılan değer (kolon adı
 * Paddle'dan kaldı). Önek, sipariş numarasını eski Paddle (`txn_…`) ve taşınan
 * (`legacy:…`) kimliklerinden ayırır; iade aynı değerle eşleşir.
 */
function paymentRef(order: LemonSqueezyOrder): string {
  return `ls:${order.id}`;
}

/**
 * POST /api/lemonsqueezy/webhook — Lemon Squeezy olay alıcısı. Bir sözleşmenin
 * ödemesini ve bir belge paketini yazan ve kaldıran TEK yer (kullanıcının ödeme
 * sayfasından geri dönmesi hiçbir hak açmaz; ekran yalnızca yeniden dener).
 *
 * Ürünü siparişin varyantı belirler (`productForVariant`): "single" = tek
 * belge (bir sözleşmenin ilk PDF'i), "starter"/"pro" = belge paketi.
 *
 * Panelde abone olunacak olaylar: `order_created`, `order_refunded`.
 *
 * Yanıt kodları Lemon Squeezy'nin yeniden deneme davranışına göre seçilir
 * (2xx dışı her yanıt birkaç kez tekrar denenir):
 *   401 — imza yok ya da tutmadı. Hiçbir şey yazılmaz.
 *   400 — imza geçerli ama gövde bozuk. Hiçbir şey yazılmaz.
 *   200 — ilgilenmediğimiz olay, başka bir ürünün siparişi, ya da işlendi.
 *   500 — para alındı ama sözleşmeye yazılamadı. Tekrar denemesini
 *         İSTİYORUZ; eksik bir env eklenip dağıtılırsa ödeme kendini tamamlar.
 *   503 — webhook sırrı tanımlı değil (kurulum eksiği).
 *
 * İdempotency sipariş düzeyinde (Lemon Squeezy olay kimliği göndermiyor):
 * `contract_payments.paddle_transaction_id` unique ve iki RPC de ona göre
 * idempotent; tekrar teslim ne ikinci satır yazar ne de e-postayı yeniden atar.
 */
export async function POST(request: Request) {
  let secret: string;
  try {
    secret = lemonSqueezyWebhookSecret();
  } catch (error) {
    if (error instanceof LemonSqueezyConfigError) {
      logAppError("lemonsqueezy/webhook", "LEMONSQUEEZY_WEBHOOK_SECRET tanımlı değil");
      return Response.json({ error: "unavailable" }, { status: 503 });
    }
    throw error;
  }

  const rawBody = await request.text();
  if (!verifyLemonSqueezySignature(rawBody, request.headers.get("x-signature"), secret)) {
    logAppError("lemonsqueezy/webhook", "imza doğrulanamadı");
    return Response.json({ error: "invalid_signature" }, { status: 401 });
  }

  const event = parseLemonSqueezyEvent(rawBody);
  if (event.kind === "invalid") {
    logAppError("lemonsqueezy/webhook", "gövde beklenen şekilde değil");
    return Response.json({ error: "invalid_body" }, { status: 400 });
  }
  if (event.kind === "ignored") {
    return Response.json({ ok: true, ignored: event.eventName });
  }

  /* Ödemeyi bağlayan ilk kanıt: siparişin kalemi BİZİM varyantlarımızdan biri
     olmalı. Test modunun varyant kimliği canlıdakinden farklı olduğu için bu
     kontrol, canlıya düşen bir test siparişinin hak açmasını da engeller. */
  let product: LemonSqueezyProduct | null;
  try {
    product = productForVariant(event.order.attributes.first_order_item.variant_id);
  } catch (error) {
    if (error instanceof LemonSqueezyConfigError) {
      // Para alınmış olabilir: 500 → Lemon Squeezy tekrar dener, env eklenince tamamlanır.
      logAppError("lemonsqueezy/webhook", "LEMONSQUEEZY_VARIANT_ID tanımlı değil", { order_id: event.order.id });
      return Response.json({ error: "unavailable" }, { status: 500 });
    }
    throw error;
  }
  if (product === null) {
    console.info("[lemonsqueezy/webhook] bu ürünün siparişi değil", {
      order_id: event.order.id,
      test_mode: event.testMode,
    });
    return Response.json({ ok: true, ignored: "other_variant" });
  }

  const supabase = createAdminClient();

  if (product !== "single") {
    return handlePackEvent(supabase, event, product);
  }

  if (event.kind === "order_refunded") {
    if (!refundRevokesPayment(event.order)) {
      console.info("[lemonsqueezy/webhook] kısmi iade, hak değişmiyor", {
        order_id: event.order.id,
        status: event.order.attributes.status,
      });
      return Response.json({ ok: true });
    }
    /* Tam iade: ödeme 'refunded' olur ve sözleşmenin ücretsiz sonraki PDF
       hakkı kapanır — yeni bir PDF yeni bir ödeme ister. Bilinmeyen bir
       sipariş (bizim olmayan) false döner; o da 200.

       Ödeme satırı henüz yoksa (ilk order_created 5xx aldı, tekrar denenecek)
       RPC custom_data'daki sözleşme için 'refunded' bir iz bırakır: sonradan
       gelen order_created unique ref'e çarpar ve iade edilmiş siparişe hak
       açmaz (güvenlik denetimi 2026-10-09). */
    const refundCustomData = lemonSqueezyCustomDataSchema.safeParse(event.customData);
    const { error } = await supabase.rpc("record_contract_refund", {
      p_transaction_id: paymentRef(event.order),
      p_contract_id: refundCustomData.success ? refundCustomData.data.contract_id : undefined,
    });
    if (error) {
      logAppError("lemonsqueezy/webhook: record_contract_refund", {
        code: error.code,
        message: error.message,
        order_id: event.order.id,
      });
      return Response.json({ error: "refund_failed" }, { status: 500 });
    }
    return Response.json({ ok: true });
  }

  const { order } = event;
  if (order.attributes.refunded === true) {
    // Tekrar teslim edilen bir order_created, sipariş bu arada iade edildiyse hak açmaz.
    console.info("[lemonsqueezy/webhook] sipariş iade edilmiş, hak açılmaz", { order_id: order.id });
    return Response.json({ ok: true, ignored: "refunded" });
  }
  if (order.attributes.status !== "paid") {
    // `pending` / `failed` hak açmaz. Ödeme sonradan tamamlanırsa Lemon Squeezy
    // `order_created`ı yeniden göndermez; bu durum log'dan izlenir.
    console.warn("[lemonsqueezy/webhook] sipariş ödenmiş değil", { order_id: order.id, status: order.attributes.status });
    return Response.json({ ok: true, ignored: "not_paid" });
  }

  const customData = lemonSqueezyCustomDataSchema.safeParse(event.customData);
  if (!customData.success) {
    // Bizim ürünümüz ama bizim yazmadığımız veri: para alındı, sözleşme bilinmiyor.
    logAppError("lemonsqueezy/webhook: custom_data eksik ya da bozuk", { order_id: order.id });
    return Response.json({ error: "unknown_contract" }, { status: 500 });
  }

  /* Ödeme custom_data'ya değil, checkout rotasının yazdığı ONAY satırına
     bağlanır: RPC onayın bu sözleşmeye VE bu kullanıcıya ait olmasını, başka
     bir siparişe bağlanmamış olmasını şart koşar ('consent_mismatch' aksi
     hâlde). Uymayan custom_data (ör. alıcının kendisinin eklediği) hak açmaz
     (güvenlik denetimi 2026-10-09). Bu KALICI bir hata — yeniden deneme sonucu
     değiştirmez — o yüzden 200 + hata günlüğü; para alındı ama hak açılmadı,
     sipariş elle incelenir (sahip kararı 2026-10-10). */
  const { data: inserted, error } = await supabase.rpc("record_contract_payment", {
    p_contract_id: customData.data.contract_id,
    p_transaction_id: paymentRef(order),
    p_consent_id: customData.data.consent_id,
    p_user_id: customData.data.user_id,
  });
  if (error?.message.includes("already_paid")) {
    /* Sözleşme bu arada paketten bir belgeyle (ya da başka bir siparişle)
       ödenmiş: bu sipariş mükerrer ödemedir. Kalıcı — tekrar deneme sonucu
       değiştirmez; operatör iade eder (/refunds "mükerrer ödeme"). */
    logAppError("lemonsqueezy/webhook: sözleşme zaten ödenmiş, mükerrer ödeme", {
      order_id: order.id,
      contract_id: customData.data.contract_id,
    });
    return Response.json({ ok: true, ignored: "already_paid" });
  }
  if (error?.message.includes("consent_mismatch")) {
    logAppError("lemonsqueezy/webhook: onay eşleşmedi, hak açılmadı", {
      order_id: order.id,
      contract_id: customData.data.contract_id,
    });
    return Response.json({ ok: true, ignored: "consent_mismatch" });
  }
  if (error) {
    logAppError("lemonsqueezy/webhook: record_contract_payment", {
      code: error.code,
      message: error.message,
      order_id: order.id,
      contract_id: customData.data.contract_id,
    });
    return Response.json({ error: "payment_write_failed" }, { status: 500 });
  }

  // Tekrar teslimde (inserted = false) e-posta yeniden denenmez.
  if (inserted === true) {
    await sendPdfReadyEmail(supabase, customData.data, paymentRef(order));
  }
  return Response.json({ ok: true });
}

/**
 * Belge paketi siparişi (2026-10-14). Hak custom_data'ya değil, paket
 * checkout'unun yazdığı NİYET satırına bağlanır: RPC satırın bu kullanıcıya ve
 * bu paket koduna ait, başka siparişe bağlanmamış olmasını şart koşar
 * ('pack_mismatch' — kalıcı, 200 + hata günlüğü; para alındı, hak açılmadı,
 * sipariş elle incelenir). Belge adedi `DOCUMENT_PACKS`ten, alım anında yazılır.
 *
 * İade: tam iade paketi ve ondan açılmış PDF haklarını kapatır; KISMİ iade
 * (orantılı iadenin normal yolu) kullanılmamış belgeleri kapatır, harcananlar
 * kalır. Sipariş henüz yazılmamışsa niyet satırı iz olur.
 *
 * Paket alımında e-posta gitmez — makbuzu Lemon Squeezy gönderir.
 */
async function handlePackEvent(
  supabase: ReturnType<typeof createAdminClient>,
  event: Extract<ReturnType<typeof parseLemonSqueezyEvent>, { kind: "order_created" | "order_refunded" }>,
  pack: DocumentPackCode,
): Promise<Response> {
  const { order } = event;
  const customData = lemonSqueezyPackCustomDataSchema.safeParse(event.customData);

  if (event.kind === "order_refunded") {
    const { error } = await supabase.rpc("record_pack_refund", {
      p_order_ref: paymentRef(order),
      p_pack_id: customData.success ? customData.data.pack_id : undefined,
      p_full: refundRevokesPayment(order),
    });
    if (error) {
      logAppError("lemonsqueezy/webhook: record_pack_refund", {
        code: error.code,
        message: error.message,
        order_id: order.id,
      });
      return Response.json({ error: "refund_failed" }, { status: 500 });
    }
    return Response.json({ ok: true });
  }

  if (order.attributes.refunded === true) {
    console.info("[lemonsqueezy/webhook] paket siparişi iade edilmiş, hak açılmaz", { order_id: order.id });
    return Response.json({ ok: true, ignored: "refunded" });
  }
  if (order.attributes.status !== "paid") {
    console.warn("[lemonsqueezy/webhook] paket siparişi ödenmiş değil", { order_id: order.id, status: order.attributes.status });
    return Response.json({ ok: true, ignored: "not_paid" });
  }
  if (!customData.success) {
    logAppError("lemonsqueezy/webhook: paket custom_data eksik ya da bozuk", { order_id: order.id });
    return Response.json({ error: "unknown_pack" }, { status: 500 });
  }

  const { error } = await supabase.rpc("record_pack_purchase", {
    p_order_ref: paymentRef(order),
    p_pack_id: customData.data.pack_id,
    p_user_id: customData.data.user_id,
    p_pack_code: pack,
    p_documents: documentPack(pack).documents,
  });
  if (error?.message.includes("pack_mismatch")) {
    logAppError("lemonsqueezy/webhook: paket niyeti eşleşmedi, hak açılmadı", {
      order_id: order.id,
      pack_id: customData.data.pack_id,
    });
    return Response.json({ ok: true, ignored: "pack_mismatch" });
  }
  if (error) {
    logAppError("lemonsqueezy/webhook: record_pack_purchase", {
      code: error.code,
      message: error.message,
      order_id: order.id,
    });
    return Response.json({ error: "pack_write_failed" }, { status: 500 });
  }
  return Response.json({ ok: true });
}

/**
 * "Ödemen alındı" e-postası (Resend). Ödeme YAZILDIKTAN sonra çalışır ve HİÇBİR
 * KOŞULDA fırlatmaz: e-posta bir bildirim, ödemenin parçası değil. Resend
 * `Idempotency-Key` aynı sipariş için ikinci gönderimi yutar.
 *
 * Alıcı, checkout'ta sunucunun yazdığı `user_id`nin profil e-postası — ödeme
 * formunda girilen e-posta değil: bildirim hesabın sahibine gider (makbuzu
 * Lemon Squeezy ayrıca gönderir). `user_id` custom_data'dan okunur ama buraya
 * yalnızca `record_contract_payment` onu onay satırının `user_id`siyle
 * eşleştirdikten sonra gelinir (20261009120000) — sahte bir user_id e-postayı
 * başkasına yönlendiremez.
 */
async function sendPdfReadyEmail(
  supabase: ReturnType<typeof createAdminClient>,
  data: LemonSqueezyCustomData,
  ref: string,
): Promise<void> {
  try {
    const [{ data: profile }, { data: contract }] = await Promise.all([
      supabase.from("profiles").select("email").eq("id", data.user_id).maybeSingle(),
      supabase.from("contracts").select("title").eq("id", data.contract_id).maybeSingle(),
    ]);
    if (!profile?.email || !contract) return;

    const locale = hasLocale(routing.locales, data.locale) ? data.locale : routing.defaultLocale;
    const email = await buildPdfReadyEmail({ locale, contractId: data.contract_id, contractTitle: contract.title });
    await sendEmail({ to: profile.email, ...email, idempotencyKey: `pdf-ready:${ref}` });
  } catch (error) {
    if (error instanceof EmailConfigError) {
      console.info("[lemonsqueezy/webhook] e-posta yapılandırılmamış, bildirim atlandı");
      return;
    }
    logAppError("lemonsqueezy/webhook: ödeme e-postası gönderilemedi", {
      ref,
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

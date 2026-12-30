/* Webhook'u Lemon Squeezy çağırır: ortada kullanıcı oturumu YOKTUR, dolayısıyla
   RLS'li istemciyle ödeme yazılamaz. Yazma yüzeyi SECURITY DEFINER RPC'lerle
   sınırlı (`record_contract_payment`, `record_contract_refund`,
   `record_rights_purchase`, `record_rights_refund`, `record_subscription_state`
   — hepsi yalnızca service_role'e grant edilmiş); service role burada "her
   şeyi yapabilen istemci" değil, "o fonksiyonları çağırabilen kimlik" olarak
   kullanılıyor. İkinci gerekçeli çağrı yeri; birincisi s/[token]. */
// eslint-disable-next-line no-restricted-imports -- gerekçe yukarıda
import { createAdminClient } from "@/lib/supabase/admin";
import { hasLocale } from "next-intl";

import { routing } from "@/i18n/routing";
import { EmailConfigError } from "@/lib/email/config";
import { sendEmail, type EmailMessage } from "@/lib/email/send";
import {
  buildPdfReadyEmail,
  buildSubscriptionEndEmail,
  buildSubscriptionStartedEmail,
} from "@/lib/email/templates";
import { logAppError } from "@/lib/dev/error-log";
import { recordRightsPurchaseResultSchema, recordSubscriptionStateResultSchema } from "@/lib/db/schemas";
import { fetchOrderItem, subscriptionRef } from "@/lib/payments/lemonsqueezy/api";
import {
  LemonSqueezyConfigError,
  lemonSqueezySubscriptionVariantId,
  lemonSqueezyVariantId,
  lemonSqueezyWebhookSecret,
} from "@/lib/payments/lemonsqueezy/config";
import {
  lemonSqueezyCustomDataSchema,
  lemonSqueezyRightsCustomDataSchema,
  lemonSqueezySubscriptionCustomDataSchema,
  parseLemonSqueezyEvent,
  refundRevokesPayment,
  verifyLemonSqueezySignature,
  type LemonSqueezyOrder,
  type ParsedLemonSqueezyEvent,
} from "@/lib/payments/lemonsqueezy/webhook";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type AdminClient = ReturnType<typeof createAdminClient>;

/**
 * Bir bildirimi anahtar başına EN FAZLA BİR KEZ gönderir. Gmail'de idempotency
 * başlığı yok; Lemon Squeezy ise olayları yeniden teslim eder. Anahtar
 * gönderimden önce alınır (`claim_email_delivery`, yalnızca service_role);
 * gönderim düşerse bırakılır ki bir sonraki teslim yeniden denesin.
 */
async function sendOnce(supabase: AdminClient, key: string, message: EmailMessage): Promise<void> {
  const { data: claimed, error } = await supabase.rpc("claim_email_delivery", { p_key: key });
  if (error) throw new Error(`claim_email_delivery: ${error.message}`);
  if (!claimed) return;
  try {
    await sendEmail(message);
  } catch (sendError) {
    await supabase.rpc("release_email_delivery", { p_key: key });
    throw sendError;
  }
}

/**
 * `paddle_transaction_id` / `order_ref`e yazılan değer (kolon adı Paddle'dan
 * kaldı). Önek, sipariş numarasını eski Paddle (`txn_…`) ve taşınan
 * (`legacy:…`) kimliklerinden ayırır; iade aynı değerle eşleşir.
 */
function paymentRef(order: LemonSqueezyOrder): string {
  return `ls:${order.id}`;
}

/**
 * POST /api/lemonsqueezy/webhook — Lemon Squeezy olay alıcısı. Hak alımını,
 * aboneliği ve (eski) tek sözleşme ödemesini yazan ve kaldıran TEK yer
 * (kullanıcının ödeme sayfasından geri dönmesi hiçbir hak açmaz; ekran
 * yalnızca durumu yeniden okur).
 *
 * Panelde abone olunacak olaylar: `order_created`, `order_refunded`,
 * `subscription_created`, `subscription_updated`, `subscription_cancelled`,
 * `subscription_resumed`, `subscription_expired`, `subscription_paused`,
 * `subscription_unpaused`, `subscription_payment_refunded`.
 *
 * Ürün VARYANTLA ayrılır (custom_data'yla değil): hak varyantı
 * (`LEMONSQUEEZY_VARIANT_ID`) ya da abonelik varyantı
 * (`LEMONSQUEEZY_SUBSCRIPTION_VARIANT_ID`). Test modunun varyant kimlikleri
 * canlıdakinden farklı olduğu için bu, canlıya düşen bir test siparişinin hak
 * açmasını da engeller.
 *
 * Yanıt kodları Lemon Squeezy'nin yeniden deneme davranışına göre seçilir
 * (2xx dışı her yanıt birkaç kez tekrar denenir):
 *   401 — imza yok ya da tutmadı. Hiçbir şey yazılmaz.
 *   400 — imza geçerli ama gövde bozuk. Hiçbir şey yazılmaz.
 *   200 — ilgilenmediğimiz olay, başka bir ürün, kalıcı bir uyuşmazlık
 *         (günlüğe yazılır, operatör inceler) ya da işlendi.
 *   500 — para alındı ama yazılamadı ya da zorunlu abonelik e-postası gitmedi. Tekrar denemesini İSTİYORUZ; eksik bir
 *         env eklenip dağıtılırsa ödeme kendini tamamlar.
 *   503 — webhook sırrı tanımlı değil (kurulum eksiği).
 *
 * İdempotency sipariş/abonelik düzeyinde (Lemon Squeezy olay kimliği
 * göndermiyor): ref'ler unique ve RPC'ler ona göre idempotent; tekrar teslim
 * ne ikinci satır yazar ne de e-postayı yeniden atar.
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
  if (event.kind === "subscription_payment_refunded") {
    /* Abonelik ödemesinin iadesi: açılmış sözleşmeler AÇIK KALIR (sözleşme
       ödeme satırları abonelik olayına bağlı değil). Abonelik durumu
       ayrıca `subscription_*` olaylarıyla gelir. Yalnızca kayıt. */
    console.info("[lemonsqueezy/webhook] abonelik ödemesi iade edildi", { test_mode: event.testMode });
    return Response.json({ ok: true });
  }

  let rightsVariantId: string;
  try {
    rightsVariantId = lemonSqueezyVariantId();
  } catch (error) {
    if (error instanceof LemonSqueezyConfigError) {
      // Para alınmış olabilir: 500 → Lemon Squeezy tekrar dener, env eklenince tamamlanır.
      logAppError("lemonsqueezy/webhook", "LEMONSQUEEZY_VARIANT_ID tanımlı değil");
      return Response.json({ error: "unavailable" }, { status: 500 });
    }
    throw error;
  }
  const subscriptionVariantId = lemonSqueezySubscriptionVariantId();
  const supabase = createAdminClient();

  if (event.kind === "subscription_state") {
    if (!subscriptionVariantId || event.subscription.attributes.variant_id !== subscriptionVariantId) {
      console.info("[lemonsqueezy/webhook] bu ürünün aboneliği değil", { test_mode: event.testMode });
      return Response.json({ ok: true, ignored: "other_variant" });
    }
    return handleSubscriptionState(supabase, event);
  }

  const variant = event.order.attributes.first_order_item.variant_id;
  if (variant === subscriptionVariantId) {
    /* Aboneliğin ilk ve yenileme siparişleri: hakkı abonelik olayları açar,
       sipariş değil. İadesi `subscription_payment_refunded` ile de gelir. */
    return Response.json({ ok: true, ignored: "subscription_order" });
  }
  if (variant !== rightsVariantId) {
    console.info("[lemonsqueezy/webhook] bu ürünün siparişi değil", {
      order_id: event.order.id,
      test_mode: event.testMode,
    });
    return Response.json({ ok: true, ignored: "other_variant" });
  }

  const rights = lemonSqueezyRightsCustomDataSchema.safeParse(event.customData);
  if (event.kind === "order_refunded") {
    return rights.success
      ? handleRightsRefund(supabase, event.order, rights.data.purchase_id)
      : handleLegacyRefund(supabase, event.order, event.customData);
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
  if (order.attributes.discount_total > 0) {
    /* Hak ve eski tek sözleşme siparişleri İNDİRİMSİZ satılır. Mağazadaki tek
       kod aboneliğin ilk ay fiyatıdır (abonelik siparişleri yukarıda ayrıldı).
       O kod hak siparişine girilirse adet × birim fiyat ödenmeden hak açılırdı
       (güvenlik incelemesi 2026-10-15). KALICI — 200 + hata günlüğü; para
       alındı ama hak açılmadı, operatör iade eder ('purchase_mismatch' kalıbı).
       Toplam/ara toplam karşılaştırılmaz: USD yuvarlaması birkaç kuruş sapar
       (docs/billing.md); saldırı yolu indirim kodu ve bu alan onu kesin yakalar. */
    logAppError("lemonsqueezy/webhook: indirimli sipariş, hak açılmadı", {
      order_id: order.id,
      discount_total: order.attributes.discount_total,
    });
    return Response.json({ ok: true, ignored: "discounted_order" });
  }

  if (rights.success) {
    return handleRightsPurchase(supabase, order, rights.data);
  }
  return handleLegacyPayment(supabase, order, event.customData);
}

/* ── Sözleşme hakkı ──────────────────────────────────────────────────────── */

/**
 * Hak alımı ödendi. Adet ve birim fiyat sipariş kaleminden okunur (webhook
 * gövdesindeki `first_order_item` adedi taşımaz). RPC niyet satırını şart
 * koşar: kullanıcı ve adet tutmazsa 'purchase_mismatch' — KALICI, 200 + hata
 * günlüğü; para alındı ama hak açılmadı, operatör iade eder.
 * Niyet bir sözleşme taşıyorsa RPC aynı transaction'da ona bir hak harcar ve
 * "PDF hazır" e-postası o sözleşme için gider.
 */
async function handleRightsPurchase(
  supabase: AdminClient,
  order: LemonSqueezyOrder,
  data: { purchase_id: string; user_id: string; locale: string },
): Promise<Response> {
  let item: Awaited<ReturnType<typeof fetchOrderItem>>;
  try {
    item = await fetchOrderItem(order.id);
  } catch (error) {
    logAppError("lemonsqueezy/webhook: sipariş kalemi okunamadı", { order_id: order.id, error: String(error) });
    return Response.json({ error: "order_item_unavailable" }, { status: 500 });
  }

  const { data: rows, error } = await supabase.rpc("record_rights_purchase", {
    p_order_ref: paymentRef(order),
    p_purchase_id: data.purchase_id,
    p_user_id: data.user_id,
    p_quantity: item.quantity,
    p_unit_price_kurus: item.unitPriceKurus,
  });
  if (error?.message.includes("purchase_mismatch")) {
    logAppError("lemonsqueezy/webhook: hak alımı niyetle eşleşmedi, hak açılmadı", {
      order_id: order.id,
      purchase_id: data.purchase_id,
      quantity: item.quantity,
    });
    return Response.json({ ok: true, ignored: "purchase_mismatch" });
  }
  if (error) {
    logAppError("lemonsqueezy/webhook: record_rights_purchase", {
      code: error.code,
      message: error.message,
      order_id: order.id,
    });
    return Response.json({ error: "purchase_write_failed" }, { status: 500 });
  }

  const parsed = recordRightsPurchaseResultSchema.safeParse(rows);
  const spentContractId = parsed.success ? parsed.data[0].spent_contract_id : null;
  if (spentContractId) {
    await sendPdfReadyEmail(
      supabase,
      { userId: data.user_id, contractId: spentContractId, locale: data.locale },
      paymentRef(order),
    );
  }
  return Response.json({ ok: true });
}

/**
 * Hak alımının iadesi. Tam iade: alım ve ondan açılmış PDF hakları kapanır.
 * Kısmi iade (14 gün içindeki orantılı iadenin normal yolu): kullanılmamış
 * haklar kapanır, harcananlar kalır. Sipariş henüz yazılmamışken gelen kısmi
 * iade 'order_not_found' → 500 (Lemon Squeezy tekrar dener; order_created önce
 * yazılır).
 */
async function handleRightsRefund(supabase: AdminClient, order: LemonSqueezyOrder, purchaseId: string): Promise<Response> {
  const { error } = await supabase.rpc("record_rights_refund", {
    p_order_ref: paymentRef(order),
    p_full: refundRevokesPayment(order),
    p_purchase_id: purchaseId,
  });
  if (error) {
    logAppError("lemonsqueezy/webhook: record_rights_refund", {
      code: error.code,
      message: error.message,
      order_id: order.id,
    });
    return Response.json({ error: "refund_failed" }, { status: 500 });
  }
  return Response.json({ ok: true });
}

/* ── Abonelik ────────────────────────────────────────────────────────────── */

/**
 * Abonelik durumunu yerel satıra yansıtır. Bilinmeyen abonelik niyet satırına
 * bağlanır (custom_data); niyet de yoksa 'subscription_not_found' → 500
 * (olaylar sırasız gelebilir, yeniden deneme çözer). Kullanıcı tutmazsa
 * 'purchase_mismatch' — kalıcı, 200 + hata günlüğü.
 */
async function handleSubscriptionState(
  supabase: AdminClient,
  event: Extract<ParsedLemonSqueezyEvent, { kind: "subscription_state" }>,
): Promise<Response> {
  const { subscription } = event;
  const custom = lemonSqueezySubscriptionCustomDataSchema.safeParse(event.customData);
  const { data: rows, error } = await supabase.rpc("record_subscription_state", {
    p_subscription_ref: subscriptionRef(subscription.id),
    p_intent_id: custom.success ? custom.data.subscription_intent_id : null,
    p_user_id: custom.success ? custom.data.user_id : null,
    p_status: subscription.attributes.status,
    p_renews_at: subscription.attributes.renews_at,
    p_ends_at: subscription.attributes.ends_at,
    p_ls_updated_at: subscription.attributes.updated_at,
  });
  if (error?.message.includes("purchase_mismatch")) {
    logAppError("lemonsqueezy/webhook: abonelik niyetle eşleşmedi", {
      subscription_id: subscription.id,
      event: event.eventName,
    });
    return Response.json({ ok: true, ignored: "purchase_mismatch" });
  }
  if (error) {
    logAppError("lemonsqueezy/webhook: record_subscription_state", {
      code: error.code,
      message: error.message,
      subscription_id: subscription.id,
      event: event.eventName,
    });
    return Response.json({ error: "subscription_write_failed" }, { status: 500 });
  }

  /* Abonelik e-postaları (Abonelik Yön. 5/1, 25/1). YASAL olarak zorunlular:
     gönderim düşerse 500 → Lemon Squeezy olayı yeniden teslim eder (sahip
     kararı 2026-12-31). Yeniden teslimde durum artık "geçiş" değildir, bu
     yüzden koşul olay ADINA da bakar; `sendOnce` ikinci kopyayı engeller.
     Durum YAZILDIKTAN sonra: niyetten etkine → "başladı" (sözleşmenin kalıcı
     kopyası); iptale → "iptal edildi" (dönem sonu). "Hemen" sona erdirmenin
     e-postasını iptal rotası atar (ended_early) — burada tekrar gönderilmez. */
  const parsed = recordSubscriptionStateResultSchema.safeParse(rows);
  let emailed = true;
  if (parsed.success) {
    const row = parsed.data[0];
    const status = subscription.attributes.status;
    const ref = subscriptionRef(subscription.id);
    const locale = custom.success && hasLocale(routing.locales, custom.data.locale) ? custom.data.locale : routing.defaultLocale;
    // `subscription_created` bayat kalsa da (arada yeni olay geldi) sözleşmenin kopyası borçtur.
    const started = event.eventName === "subscription_created" || (row.changed && row.previous_status === "pending");
    if (started && (status === "active" || status === "on_trial")) {
      emailed = await sendSubscriptionEmail(supabase, row.subscriber_id, `subscription-started:${ref}`, () =>
        buildSubscriptionStartedEmail({ locale, startedAt: new Date(subscription.attributes.updated_at), renewsAt: subscription.attributes.renews_at }),
      );
    } else if (
      row.changed &&
      status === "cancelled" &&
      (row.previous_status !== "cancelled" || event.eventName === "subscription_cancelled") &&
      !row.ended_early &&
      subscription.attributes.ends_at
    ) {
      const endsAt = subscription.attributes.ends_at;
      emailed = await sendSubscriptionEmail(supabase, row.subscriber_id, `subscription-cancelled:${ref}:${endsAt}`, () =>
        buildSubscriptionEndEmail({ locale, mode: "period_end", endsAt }),
      );
    }
  }
  if (!emailed) return Response.json({ error: "email_failed" }, { status: 500 });
  return Response.json({ ok: true });
}

/**
 * Abonelik e-postası — aboneye (niyet satırındaki kullanıcının profil
 * adresi). Fırlatmaz; `false` = gönderilemedi, yeniden denenmeli. E-postanın hiç
 * yapılandırılmamış olması yeniden denemeyle çözülmez, `true` döner.
 * `sendOnce` tekrar teslimleri tek e-postaya indirir.
 */
async function sendSubscriptionEmail(
  supabase: AdminClient,
  userId: string,
  idempotencyKey: string,
  build: () => Promise<Awaited<ReturnType<typeof buildSubscriptionStartedEmail>>>,
): Promise<boolean> {
  try {
    const { data: profile, error } = await supabase.from("profiles").select("email").eq("id", userId).maybeSingle();
    if (error) throw new Error(`profiles: ${error.message}`);
    if (!profile?.email) return true;
    await sendOnce(supabase, idempotencyKey, { to: profile.email, ...(await build()) });
    return true;
  } catch (error) {
    if (error instanceof EmailConfigError) {
      console.info("[lemonsqueezy/webhook] e-posta yapılandırılmamış, abonelik bildirimi atlandı");
      return true;
    }
    logAppError("lemonsqueezy/webhook: abonelik e-postası gönderilemedi", {
      key: idempotencyKey,
      message: error instanceof Error ? error.message : String(error),
    });
    return false;
  }
}

/* ── Eski tek sözleşme siparişi (2026-10-14 öncesi checkout'lar) ──────────── */

/**
 * Ödeme custom_data'ya değil, eski checkout rotasının yazdığı ONAY satırına
 * bağlanır: RPC onayın bu sözleşmeye VE bu kullanıcıya ait olmasını, başka bir
 * siparişe bağlanmamış olmasını şart koşar ('consent_mismatch'). Sözleşme bu
 * arada başka yoldan açıldıysa 'already_paid' (mükerrer ödeme). İkisi de
 * KALICI — 200 + hata günlüğü; para alındı ama hak açılmadı, sipariş elle
 * incelenir (sahip kararı 2026-10-10).
 */
async function handleLegacyPayment(supabase: AdminClient, order: LemonSqueezyOrder, rawCustom: unknown): Promise<Response> {
  const customData = lemonSqueezyCustomDataSchema.safeParse(rawCustom);
  if (!customData.success) {
    // Bizim ürünümüz ama bizim yazmadığımız veri: para alındı, sahibi bilinmiyor.
    logAppError("lemonsqueezy/webhook: custom_data eksik ya da bozuk", { order_id: order.id });
    return Response.json({ error: "unknown_order" }, { status: 500 });
  }

  const { data: inserted, error } = await supabase.rpc("record_contract_payment", {
    p_contract_id: customData.data.contract_id,
    p_transaction_id: paymentRef(order),
    p_consent_id: customData.data.consent_id,
    p_user_id: customData.data.user_id,
  });
  const permanent = ["consent_mismatch", "already_paid"].find((label) => error?.message.includes(label));
  if (permanent) {
    logAppError(`lemonsqueezy/webhook: ${permanent}, hak açılmadı`, {
      order_id: order.id,
      contract_id: customData.data.contract_id,
    });
    return Response.json({ ok: true, ignored: permanent });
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
    await sendPdfReadyEmail(
      supabase,
      { userId: customData.data.user_id, contractId: customData.data.contract_id, locale: customData.data.locale },
      paymentRef(order),
    );
  }
  return Response.json({ ok: true });
}

/**
 * Eski siparişin iadesi: yalnızca TAM iade sözleşmenin hakkını kapatır.
 * Ödeme satırı henüz yoksa RPC custom_data'daki sözleşme için 'refunded' bir
 * iz bırakır: sonradan gelen order_created unique ref'e çarpar ve iade
 * edilmiş siparişe hak açmaz (güvenlik denetimi 2026-10-09).
 */
async function handleLegacyRefund(supabase: AdminClient, order: LemonSqueezyOrder, rawCustom: unknown): Promise<Response> {
  if (!refundRevokesPayment(order)) {
    console.info("[lemonsqueezy/webhook] kısmi iade, hak değişmiyor", {
      order_id: order.id,
      status: order.attributes.status,
    });
    return Response.json({ ok: true });
  }
  const refundCustomData = lemonSqueezyCustomDataSchema.safeParse(rawCustom);
  const { error } = await supabase.rpc("record_contract_refund", {
    p_transaction_id: paymentRef(order),
    p_contract_id: refundCustomData.success ? refundCustomData.data.contract_id : undefined,
  });
  if (error) {
    logAppError("lemonsqueezy/webhook: record_contract_refund", {
      code: error.code,
      message: error.message,
      order_id: order.id,
    });
    return Response.json({ error: "refund_failed" }, { status: 500 });
  }
  return Response.json({ ok: true });
}

/* ── E-posta ─────────────────────────────────────────────────────────────── */

/**
 * "Ödemen alındı" e-postası. Ödeme YAZILDIKTAN sonra çalışır ve HİÇBİR
 * KOŞULDA fırlatmaz: e-posta bir bildirim, ödemenin parçası değil.
 * `sendOnce` aynı sipariş için ikinci gönderimi yutar.
 *
 * Alıcı, checkout'ta sunucunun yazdığı `user_id`nin profil e-postası — ödeme
 * formunda girilen e-posta değil. Buraya yalnızca RPC kullanıcıyı onay/niyet
 * satırıyla eşleştirdikten sonra gelinir — sahte bir user_id e-postayı
 * başkasına yönlendiremez. Sözleşmesiz hak alımında e-posta yok (makbuzu
 * Lemon Squeezy gönderir).
 */
async function sendPdfReadyEmail(
  supabase: AdminClient,
  data: { userId: string; contractId: string; locale: string },
  ref: string,
): Promise<void> {
  try {
    const [{ data: profile }, { data: contract }] = await Promise.all([
      supabase.from("profiles").select("email").eq("id", data.userId).maybeSingle(),
      supabase.from("contracts").select("title").eq("id", data.contractId).maybeSingle(),
    ]);
    if (!profile?.email || !contract) return;

    const locale = hasLocale(routing.locales, data.locale) ? data.locale : routing.defaultLocale;
    const email = await buildPdfReadyEmail({ locale, contractId: data.contractId, contractTitle: contract.title });
    await sendOnce(supabase, `pdf-ready:${ref}`, { to: profile.email, ...email });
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

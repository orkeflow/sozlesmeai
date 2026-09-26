import "server-only";

/**
 * Creem yapılandırması — LLM sağlayıcılarındaki disiplinin aynısı: hiçbir değer
 * MODÜL IMPORT'unda okunmaz, yalnızca ilk çağrıda. Anahtar yokken uygulamanın
 * boot olabilmesi gerekiyor; ödeme henüz yapılandırılmamışken `/dashboard`'ın
 * açılmaması kabul edilemez bir bağımlılık olurdu.
 *
 * SDK KULLANILMIYOR. `creem` npm paketi var ama bu entegrasyonun tamamı iki
 * uç nokta (checkout oluştur) ve bir imza doğrulaması; bunun için bir bağımlılık
 * eklemek, sürüm yükseltmelerinde taşınacak bir yüzey yaratır. REST API
 * snake_case, SDK camelCase kullanıyor — doğrudan fetch ederken referans,
 * SDK'nın kendi çevirisi değil, API dokümanının kendisi olur.
 */

const TEST_BASE_URL = "https://test-api.creem.io/v1";
const LIVE_BASE_URL = "https://api.creem.io/v1";

/** Ödeme yapılandırması eksik/bozuk. Route'lar bunu 503'e çevirir — 500 değil,
 *  çünkü bu bir kod hatası değil, kurulum eksiği. */
export class CreemConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CreemConfigError";
  }
}

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new CreemConfigError(`${name} tanımlı değil`);
  return value;
}

/**
 * `live` YALNIZCA açıkça yazıldığında seçilir. Varsayılanın test olması
 * bilinçli: yanlış yapılandırılmış bir ortamın sessizce GERÇEK para tahsil
 * etmesindense, test modunda kalıp hiç tahsil etmemesi yeğdir.
 */
export function creemBaseUrl(): string {
  return process.env.CREEM_MODE?.trim() === "live" ? LIVE_BASE_URL : TEST_BASE_URL;
}

export function creemIsLive(): boolean {
  return process.env.CREEM_MODE?.trim() === "live";
}

/** Checkout oluşturmak ve dönüş adresi imzasını doğrulamak için. */
export function creemApiKey(): string {
  return required("CREEM_API_KEY");
}

/** Webhook imzası için — API anahtarından FARKLI bir sır. */
export function creemWebhookSecret(): string {
  return required("CREEM_WEBHOOK_SECRET");
}

/**
 * SATILAN TEK ÜRÜN (2026-09-26): bir sözleşmenin PDF'i.
 *
 * Paketler (5/15/50/150) kaldırıldı. Kullanıcı önceden kredi yüklemiyor;
 * PDF'e bastığında ve bakiyesi yetmediğinde bu ürünün ödeme formu açılıyor,
 * webhook sözleşmenin bedeli kadar krediyi workspace'e yazıyor ve PDF rotası
 * onu aynı anda harcıyor. Kredi defteri iç muhasebe birimi olarak kalıyor:
 * "sözleşme başına bir kez" kuralı (`pdf:<contract_id>` idempotency anahtarı)
 * ve iade/denetim izi onun üzerinde duruyor.
 *
 * Env adı `CREEM_PRODUCT_ID_CREDITS_5` BİLEREK korunuyor: test ortamındaki
 * ürün aynı ürün, yalnızca kardeşleri gitti.
 *
 * FİYAT BURADA YOK ve olmamalı — tutar ve para birimi Creem panelindeki
 * ürünün üstünde. Bu dosyanın tuttuğu tek gerçek: "hangi ürün kimliği kaç
 * kredi yazar". 5, `operation_costs.pdf_generate` ile aynı olmak zorunda;
 * ayrışırsa ödeme bir PDF'e yetmeyen bakiye bırakır.
 */
export const PDF_PRODUCT = { credits: 5, env: "CREEM_PRODUCT_ID_CREDITS_5" } as const;

/** Checkout tarafı: ürünün Creem kimliği. Env eksikse CreemConfigError → 503. */
export function creemProductId(): string {
  return required(PDF_PRODUCT.env);
}

/**
 * Webhook tarafı: Creem'in bildirdiği ürün kimliğinden kredi adedi.
 *
 * Kredi adedini `metadata`dan okumak daha kolay olurdu — o alanı checkout'ta
 * biz yazıyoruz — ama metadata BİZİM İDDİAMIZ, `product_id` ise Creem'in
 * imzalı olayında taşıdığı, paranın fiilen hangi ürün için tahsil edildiğini
 * söyleyen alan.
 *
 * Eşleşme yoksa `null` — çağıran bunu "kredi YAZMA" olarak işler.
 */
export function creditsForProductId(productId: string): number | null {
  const needle = productId.trim();
  if (!needle) return null;
  return process.env[PDF_PRODUCT.env]?.trim() === needle ? PDF_PRODUCT.credits : null;
}

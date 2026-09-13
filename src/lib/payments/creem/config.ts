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

/** Tek kredilik ürün. Fiyat (₺149) Creem panelinde yaşar, burada DEĞİL:
 *  para birimi ve tutar sağlayıcı tarafında tanımlı olduğu için kodun
 *  para biriminden haberi olması gerekmiyor. */
export function creemCreditProductId(): string {
  return required("CREEM_PRODUCT_ID_CREDIT");
}

/** Kredi başına satılan adet — ürün "1 kredi" olduğu için 1. Bu sabit,
 *  webhook'ta yazılacak `p_amount`'ın tek kaynağı: adet sağlayıcıdan
 *  OKUNMAZ, aksi hâlde sağlayıcı tarafındaki bir değişiklik sessizce
 *  bakiyeyi değiştirirdi. */
export const CREDITS_PER_UNIT = 1;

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
 * SATILAN KREDİ PAKETLERİ (2026-09-15; ölçüler 2026-09-20'de tek fiyata göre
 * yeniden kesildi).
 *
 * Her paket TAM SAYIDA SÖZLEŞME: sözleşme 5 kredi, paketler 5'in katı — 1, 3,
 * 10 ve 30 sözleşme. Harcanamayan artık bakiye bırakan bir ölçü (ör. 3'lük bir
 * paket) satılmıyor; bakiyede takılı kalan kredi, kullanıcıya gösterilen ama
 * hiçbir şey almayan bir rakamdır.
 *
 * Sebep tek başına iskonto değil, Creem'in ÜCRET YAPISI: 3.9% + $0.40. Sabit
 * $0.40, $4.99'luk tek bir satışta etiketin %8'i, 150'lik pakette ise binde
 * dördü. Yani paket satmak burada bir pazarlama tercihi değil, birim
 * ekonomisinin gereği.
 *
 * FİYAT BURADA YOK ve olmamalı — her paketin tutarı ve para birimi Creem
 * panelindeki ürününde yaşıyor. Bu dosyanın tuttuğu tek gerçek: "hangi ürün
 * kimliği kaç kredi yazar".
 *
 * Kredi adedi KODDAN geliyor, sağlayıcıdan okunmuyor (eski CREDITS_PER_UNIT'in
 * gerekçesi aynen geçerli): Creem tarafındaki bir `units`/`amount` değişikliği
 * doğrudan bakiyeyi hareket ettirmemeli.
 */
export const CREDIT_PACKS = {
  p5: { credits: 5, env: "CREEM_PRODUCT_ID_CREDITS_5" },
  p15: { credits: 15, env: "CREEM_PRODUCT_ID_CREDITS_15" },
  p50: { credits: 50, env: "CREEM_PRODUCT_ID_CREDITS_50" },
  p150: { credits: 150, env: "CREEM_PRODUCT_ID_CREDITS_150" },
} as const;

export type CreditPackId = keyof typeof CREDIT_PACKS;

export const CREDIT_PACK_IDS = Object.keys(CREDIT_PACKS) as CreditPackId[];

export function isCreditPackId(value: unknown): value is CreditPackId {
  return typeof value === "string" && value in CREDIT_PACKS;
}

/** Checkout tarafı: seçilen paketin Creem ürün kimliği. Env eksikse
 *  CreemConfigError → route 503. */
export function creemProductIdFor(pack: CreditPackId): string {
  return required(CREDIT_PACKS[pack].env);
}

/**
 * Webhook tarafı: Creem'in bildirdiği ürün kimliğinden kredi adedi.
 *
 * TERS YÖNDE ÇALIŞIYOR ve bu bilinçli. Kredi adedini `metadata`dan okumak daha
 * kolay olurdu — o alanı checkout'ta biz yazıyoruz — ama metadata BİZİM
 * İDDİAMIZ, `product_id` ise Creem'in imzalı olayında taşıdığı, paranın
 * fiilen hangi ürün için tahsil edildiğini söyleyen alan. Tutarı kendi
 * iddiamızdan okumak, ödenen parayla verilen krediyi birbirinden koparırdı.
 *
 * Eşleşme yoksa `null` — çağıran bunu "kredi YAZMA" olarak işler. Env'i
 * tanımlanmamış paketler sessizce atlanır: yapılandırılmış paketlerin
 * webhook'u, yapılandırılmamış bir paket yüzünden düşmemeli.
 */
export function creditsForProductId(productId: string): number | null {
  const needle = productId.trim();
  if (!needle) return null;
  for (const pack of Object.values(CREDIT_PACKS)) {
    if (process.env[pack.env]?.trim() === needle) return pack.credits;
  }
  return null;
}

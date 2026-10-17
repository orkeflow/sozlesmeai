/**
 * Lemon Squeezy env tutarlılık kontrolü (2026-10-09) — FAIL FAST.
 *
 * `next.config.ts` bunu en üstte çağırır; Next `.env*` dosyalarını config'ten
 * ÖNCE yükler. Böylece `next dev`, `next build` ve `next start` YARIM bir
 * yapılandırmada hiç başlamaz; Vercel'de build düşer, hatalı deployment
 * canlıya çıkmaz.
 *
 * Paddle'dan farkı: HİÇBİRİ tanımlı değilse uygulama açılır ve ödeme adımı
 * "ödeme alınamıyor" der (402 kapısı yerinde). Anahtarlar sahibinden gelene
 * kadar dev/build çalışabilsin diye; yakalanan şey "dördünden bazıları var,
 * bazıları yok" ya da biçimi bozuk değer — yani kopyala-yapıştır hatası.
 *
 * Lemon Squeezy anahtarlarında sandbox/canlı öneki YOK (API anahtarı bir JWT;
 * test modunda üretilen anahtar yalnızca test verisini görür). Test/canlı
 * karışması bu yüzden önekle yakalanamaz: test modunun mağaza/ürün kimlikleri
 * canlıdakinden farklıdır ve checkout oluşturma 404 ile düşer (rota 503 döner).
 *
 * HATA METNİ YALNIZCA DEĞİŞKEN ADINI İÇERİR — değerin kendisi asla yazılmaz.
 *
 * `server-only` YOK: config bağlamında `server-only` importu fırlatır. Modül
 * saf; yalnızca kendisine verilen env nesnesini okur.
 */

export const LEMONSQUEEZY_ENV_VARS = [
  "LEMONSQUEEZY_API_KEY",
  "LEMONSQUEEZY_STORE_ID",
  "LEMONSQUEEZY_VARIANT_ID",
  "LEMONSQUEEZY_WEBHOOK_SECRET",
] as const;

/**
 * Aylık Sınırsız abonelik (2026-10-14) — İSTEĞE BAĞLI grup. Tanımlı değilse
 * abonelik satılmaz. Varyant tanımlıysa yukarıdaki dördü de tanımlı olmalı;
 * indirim kodu yalnızca varyantla birlikte anlamlı.
 */
export const LEMONSQUEEZY_SUBSCRIPTION_ENV_VARS = [
  "LEMONSQUEEZY_SUBSCRIPTION_VARIANT_ID",
  "LEMONSQUEEZY_FIRST_MONTH_DISCOUNT_CODE",
] as const;

/** Mağaza ve varyant kimlikleri panelde düz sayıdır. */
const NUMERIC_VARS = [
  "LEMONSQUEEZY_STORE_ID",
  "LEMONSQUEEZY_VARIANT_ID",
  "LEMONSQUEEZY_SUBSCRIPTION_VARIANT_ID",
] as const;

/**
 * Aylık Sınırsız açılış kapısı (2026-10-17). `price.ts`ten gelir; bu modül
 * import'suz kalsın diye `next.config.ts` geçirir. Bayrak açıkken temel dört
 * tanımlıysa abonelik varyantı (ve ilk ay fiyatı varsa indirim kodu) da
 * tanımlı olmalı — yoksa landing kartı görünür ama /billing satmaz.
 */
export type SubscriptionLaunch = { launchReady: boolean; firstMonthPriced: boolean };

const NOT_LAUNCHED: SubscriptionLaunch = { launchReady: false, firstMonthPriced: false };

/** Sorunları ad düzeyinde listeler; boş dizi = tutarlı (hepsi var ya da hiçbiri yok). */
export function lemonSqueezyEnvProblems(
  env: Record<string, string | undefined> = process.env,
  launch: SubscriptionLaunch = NOT_LAUNCHED,
): string[] {
  const read = (name: string) => env[name]?.trim() ?? "";
  const problems: string[] = [];

  for (const name of [...LEMONSQUEEZY_ENV_VARS, ...LEMONSQUEEZY_SUBSCRIPTION_ENV_VARS]) {
    if (read(`NEXT_PUBLIC_${name}`)) {
      problems.push(`NEXT_PUBLIC_${name} tanımlı — bu değer istemci paketine sızar; NEXT_PUBLIC_ önekini kaldır`);
    }
  }

  const missing = LEMONSQUEEZY_ENV_VARS.filter((name) => !read(name));
  const baseNone = missing.length === LEMONSQUEEZY_ENV_VARS.length;
  if (!baseNone) problems.push(...missing.map((name) => `${name} tanımlı değil`));

  const subscriptionVariant = read("LEMONSQUEEZY_SUBSCRIPTION_VARIANT_ID");
  if (subscriptionVariant && baseNone) {
    problems.push("LEMONSQUEEZY_SUBSCRIPTION_VARIANT_ID tanımlı ama temel dört Lemon Squeezy değişkeni tanımlı değil");
  }
  if (read("LEMONSQUEEZY_FIRST_MONTH_DISCOUNT_CODE") && !subscriptionVariant) {
    problems.push("LEMONSQUEEZY_FIRST_MONTH_DISCOUNT_CODE tanımlı ama LEMONSQUEEZY_SUBSCRIPTION_VARIANT_ID tanımlı değil");
  }

  // Vercel Production build'i: bayrak açıkken ödeme env'i hiç yoksa landing,
  // SSS, /llms.txt ve JSON-LD satılamayan aboneliği anar (sahibin kararı
  // 2026-10-15) — build düşer. Yerel ve Preview build'ler anahtarsız açılır.
  if (launch.launchReady && baseNone && read("VERCEL_ENV") === "production") {
    problems.push(
      "SUBSCRIPTION_LAUNCH_READY açık ama Production'da Lemon Squeezy değişkenleri ve LEMONSQUEEZY_SUBSCRIPTION_VARIANT_ID tanımlı değil",
    );
  }

  if (launch.launchReady && !baseNone) {
    if (!subscriptionVariant) {
      problems.push("SUBSCRIPTION_LAUNCH_READY açık ama LEMONSQUEEZY_SUBSCRIPTION_VARIANT_ID tanımlı değil");
    } else if (launch.firstMonthPriced && !read("LEMONSQUEEZY_FIRST_MONTH_DISCOUNT_CODE")) {
      problems.push("İlk ay fiyatı var ama LEMONSQUEEZY_FIRST_MONTH_DISCOUNT_CODE tanımlı değil");
    }
  }

  for (const name of NUMERIC_VARS) {
    const value = read(name);
    if (value && !/^\d+$/.test(value)) problems.push(`${name} yalnızca rakamdan oluşmalı`);
  }
  return problems;
}

export function assertLemonSqueezyEnv(
  env: Record<string, string | undefined> = process.env,
  launch: SubscriptionLaunch = NOT_LAUNCHED,
): void {
  const problems = lemonSqueezyEnvProblems(env, launch);
  if (problems.length === 0) return;
  throw new Error(
    `Lemon Squeezy yapılandırması tutarsız, uygulama başlatılmadı:\n- ${problems.join("\n- ")}\n` +
      `(bkz. .env.example → "Ödeme: Lemon Squeezy")`,
  );
}

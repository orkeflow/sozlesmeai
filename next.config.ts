import createNextIntlPlugin from "next-intl/plugin";
import type { NextConfig } from "next";
import { PRICE_SUBSCRIPTION_FIRST_MONTH_TRY, subscriptionPriced } from "./src/lib/billing/price";
import { assertLemonSqueezyEnv } from "./src/lib/payments/lemonsqueezy/env-check";

// Fail fast: Lemon Squeezy env'i YARIM tanımlıysa (bazısı var, bazısı yok) ya
// da biçimi bozuksa dev, build ve start hiç başlamaz (bkz. env-check.ts).
// Hiçbiri tanımlı değilse uygulama açılır, ödeme adımı "alınamıyor" der.
// Hata yalnızca değişken adı yazar.
// Abonelik bayrağı açıkken varyant (ve ilk ay kodu) da zorunlu (2026-10-17).
assertLemonSqueezyEnv(process.env, {
  launchReady: subscriptionPriced(),
  firstMonthPriced: PRICE_SUBSCRIPTION_FIRST_MONTH_TRY !== null,
});

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  experimental: {
    // `[locale]/layout.tsx` kök layout olduğu için (üstte `app/layout.tsx`
    // yok), eşleşmeyen URL'ler için `app/global-not-found.tsx` gerekiyor —
    // bkz. Next.js docs, not-found.md "Your root layout is defined using
    // top-level dynamic segments".
    globalNotFound: true,
  },

  /**
   * PDF fontları çalışma anında `node_modules`tan okunuyor (bkz.
   * `src/lib/pdf/fonts.ts`), yani okuma DİNAMİK ve dosya izleyici göremiyor.
   * Bu satır olmadan `output: "standalone"` bir derlemede .woff dosyaları
   * kopyalanmaz ve PDF ilk istekte patlar. Standalone olmayan derlemede
   * zararsız — izleme dosyası üretmeyen rotaları etkilemiyor.
   *
   * Anahtar bir ROTA glob'u ve köşeli parantezler kaçırılmak zorunda; değer
   * proje kökünden çözülür (Next docs, output.md).
   *
   * AYNI TUZAK CHROMIUM İÇİN DE GEÇERLİ (2026-09-15, Vercel'e çıkış):
   * `@sparticuz/chromium` ikiliyi `bin/*.br` altında DATA olarak taşıyor ve
   * çalışma anında `/tmp`'ye açıyor. İzleyici JS `require`larını takip ediyor,
   * veri dosyalarını değil — bu satırlar olmadan fonksiyon paketinde Chromium
   * olmaz ve her PDF `launch` hatasıyla 503 döner.
   */
  outputFileTracingIncludes: {
    "/api/contracts/\\[id\\]/pdf": [
      "./node_modules/@fontsource/source-serif-4/files/*-latin-ext-*.woff",
      "./node_modules/@fontsource/inter-tight/files/*-latin-ext-*.woff",
      "./node_modules/@sparticuz/chromium/bin/**",
    ],
  },

  /**
   * `puppeteer-core` Next'in kendi otomatik dışlama listesinde, ama
   * `@sparticuz/chromium` DEĞİL. Bundle'lanırsa `__dirname` tabanlı `bin/`
   * çözümlemesi kırılır ve brotli dosyalarını bulamaz. Otomatik listede zaten
   * olanlar burada TEKRAR EDİLMİYOR — iki kaynağın ayrışma riski olurdu.
   */
  serverExternalPackages: ["@sparticuz/chromium"],

  /**
   * Temel güvenlik başlıkları (güvenlik denetimi 2026-10-09). Çerçeveleme
   * kapalı (tıklama tuzağı); MIME tahmini kapalı; başka sitelere yalnızca
   * origin gider — /s/[token] yolundaki paylaşım token'ı Referer'la sızmasın.
   * CSP BİLEREK yok: Next'in satır içi script'leri yüzünden ayrıca, önce
   * report-only olarak ele alınacak.
   */
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);

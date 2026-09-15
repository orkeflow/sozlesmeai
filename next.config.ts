import createNextIntlPlugin from "next-intl/plugin";
import type { NextConfig } from "next";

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
   * `serverExternalPackages` BİLEREK yok: `puppeteer` ve `puppeteer-core`
   * Next'in kendi otomatik dışlama listesinde (bkz.
   * node_modules/next/dist/docs/.../serverExternalPackages.md), tekrar yazmak
   * yalnızca iki kaynağın ayrışma riski olurdu.
   */
  outputFileTracingIncludes: {
    "/api/contracts/\\[id\\]/pdf": [
      "./node_modules/@fontsource/source-serif-4/files/*-latin-ext-*.woff",
      "./node_modules/@fontsource/inter-tight/files/*-latin-ext-*.woff",
    ],
  },
};

export default withNextIntl(nextConfig);

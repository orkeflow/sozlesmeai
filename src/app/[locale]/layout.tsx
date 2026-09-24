import type { Metadata } from "next";
import { Inter, Inter_Tight, Source_Serif_4 } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextIntlClientProvider } from "next-intl";

import { routing } from "@/i18n/routing";
import { siteOrigin } from "@/lib/site-url";
import "../globals.css";

// design.md §4 — başlıklar: karakteri güçlü modern grotesk.
const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

// design.md §4 — gövde: yüksek okunabilirlikte nötr sans.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

// design.md §4 — sözleşme metni: belge okumasına uygun, sakin serif.
const sourceSerif = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

/** OpenGraph `og:locale` BCP47 değil, Facebook'un `dil_ÜLKE` biçimini ister. */
const OG_LOCALE: Record<string, string> = { tr: "tr_TR", en: "en_US" };

export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  // Marka adı `nav.brand`te; dört yerde okunan tek kaynak o (bkz. CLAUDE.md).
  const tNav = await getTranslations({ locale, namespace: "nav" });

  return {
    // Göreli metadata alanlarının çözüleceği kök. `siteOrigin()` her zaman
    // aynı değeri döndürür (`Host` başlığını OKUMAZ) — canonical'ın tanımı
    // gereği tek bir adresi olmalı.
    metadataBase: new URL(siteOrigin()),

    title: {
      // `template` yalnızca ALT segmentlere uygulanır, bu segmentin kendisine
      // değil (Next docs, generate-metadata.md) — yani landing `default`u
      // aynen kullanır, `/about` ise "Hakkımızda · SözleşmeAI" olur.
      default: t("title"),
      template: `%s · ${tNav("brand")}`,
    },
    description: t("description"),

    // `alternates` BİLEREK BURADA DEĞİL: metadata sığ birleştiriliyor ve bir
    // alt sayfa kendi `alternates`ini yazmazsa BUNU aynen miras alır — o
    // zaman `/tr/about` kendini `/tr` olarak canonical'lardı. Her sayfa
    // `localeAlternates()` çağırır (bkz. src/lib/seo/alternates.ts).

    openGraph: {
      type: "website",
      siteName: tNav("brand"),
      locale: OG_LOCALE[locale] ?? locale,
      alternateLocale: routing.locales.filter((l) => l !== locale).map((l) => OG_LOCALE[l] ?? l),
      // `title`/`description`/`images` BİLEREK YOK: Next bunları çözümleme
      // sırasında sayfanın kendi `title`/`description`ından ve
      // `opengraph-image.tsx` dosya kuralından dolduruyor. Burada sabitlemek,
      // her alt sayfaya landing'in başlığını taşımak olurdu.
    },
    twitter: { card: "summary_large_image" },

    // Arama konsolu doğrulamaları. Env'de yoksa etiket HİÇ basılmaz — boş bir
    // `content=""` doğrulamayı sessizce başarısız kılardı.
    verification: {
      google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
      other: process.env.BING_SITE_VERIFICATION
        ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION }
        : undefined,
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;

  // `[locale]` catch-all DEĞİL, TEK segmentlik bir dinamik segment (bu yüzden
  // yalnızca `/xx` gibi tek segmentli yollarda bu layout çalışır ve buraya
  // gelir; `/xx/herhangi-bir-şey` gibi iki+ segmentli hiçbir page.tsx'e
  // karşılık gelmeyen yollar bu layout'a HİÇ uğramadan doğrudan
  // `src/app/global-not-found.tsx`'e düşer — bkz. o dosyadaki not).
  // Geçersiz tek-segment locale'lerde 404 döndür, varsayılana sessizce düşme.
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  // Statik render için isteğin locale'ini önbelleğe yaz.
  setRequestLocale(locale);

  return (
    <html
      lang={locale}
      className={`${inter.variable} ${interTight.variable} ${sourceSerif.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}

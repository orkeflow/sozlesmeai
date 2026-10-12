import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { localeAlternates } from "@/lib/seo/alternates";
import {
  BreadcrumbStructuredData,
  SiteStructuredData,
  WebPageStructuredData,
} from "@/components/seo/structured-data";

import { AboutView } from "@/components/about/about-view";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/about">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });

  return {
    // `title` sayfanın görünür <h1>'i; arama sonucu başlığı ayrı bir
    // anahtar, çünkü ikisi farklı işler yapıyor — "Hakkımızda" doğru bir
    // başlık ama arama sonucunda tek başına hiçbir şey anlatmıyor.
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: localeAlternates(locale, "/about"),
  };
}

export default async function AboutPage({ params }: PageProps<"/[locale]/about">) {
  const { locale } = await params;
  setRequestLocale(locale);

  // Yapısal veri dizine giren her sayfada; `t` burada yeniden alınıyor
  // çünkü `generateMetadata`daki örnek başka bir çağrıya ait.
  const t = await getTranslations({ locale, namespace: "about" });

  return (
    <>
      <SiteStructuredData locale={locale} />
      <BreadcrumbStructuredData locale={locale} path="/about" label={t("title")} />
      <WebPageStructuredData locale={locale} type="AboutPage" path="/about" name={t("title")} />
      <AboutView />
    </>
  );
}

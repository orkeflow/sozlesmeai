import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { localeAlternates } from "@/lib/seo/alternates";
import {
  BreadcrumbStructuredData,
  SiteStructuredData,
  WebPageStructuredData,
} from "@/components/seo/structured-data";

import { ContactView } from "@/components/contact/contact-view";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/contact">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });

  return {
    // `title` sayfanın görünür <h1>'i; arama sonucu başlığı ayrı bir
    // anahtar, çünkü ikisi farklı işler yapıyor — "Hakkımızda" doğru bir
    // başlık ama arama sonucunda tek başına hiçbir şey anlatmıyor.
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: localeAlternates(locale, "/contact"),
  };
}

export default async function ContactPage({ params }: PageProps<"/[locale]/contact">) {
  const { locale } = await params;
  setRequestLocale(locale);

  // Yapısal veri dizine giren her sayfada; `t` burada yeniden alınıyor
  // çünkü `generateMetadata`daki örnek başka bir çağrıya ait.
  const t = await getTranslations({ locale, namespace: "contact" });

  return (
    <>
      <SiteStructuredData locale={locale} />
      <BreadcrumbStructuredData locale={locale} path="/contact" label={t("title")} />
      <WebPageStructuredData locale={locale} type="ContactPage" path="/contact" name={t("title")} />
      <ContactView />
    </>
  );
}

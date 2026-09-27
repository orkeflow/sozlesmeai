import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { localeAlternates } from "@/lib/seo/alternates";
import {
  BreadcrumbStructuredData,
  SiteStructuredData,
} from "@/components/seo/structured-data";

import { GuidesIndexView } from "@/components/guides/guides-index-view";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/guides">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "guides.index" });

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: localeAlternates(locale, "/guides"),
  };
}

export default async function GuidesPage({ params }: PageProps<"/[locale]/guides">) {
  const { locale } = await params;
  setRequestLocale(locale);

  // Yapısal veri dizine giren her sayfada; `t` burada yeniden alınıyor
  // çünkü `generateMetadata`daki örnek başka bir çağrıya ait.
  const t = await getTranslations({ locale, namespace: "guides.index" });

  return (
    <>
      <SiteStructuredData locale={locale} />
      <BreadcrumbStructuredData locale={locale} path="/guides" label={t("title")} />
      <GuidesIndexView />
    </>
  );
}

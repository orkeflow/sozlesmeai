import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { localeAlternates } from "@/lib/seo/alternates";
import {
  BreadcrumbStructuredData,
  SiteStructuredData,
} from "@/components/seo/structured-data";

import { LegalDocument } from "@/components/legal/legal-document";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/privacy">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "legal.privacy" });

  return {
    title: t("title"),
    description: t("metaDescription"),
    alternates: localeAlternates(locale, "/privacy"),
  };
}

export default async function PrivacyPage({ params }: PageProps<"/[locale]/privacy">) {
  const { locale } = await params;
  setRequestLocale(locale);

  // Yapısal veri dizine giren her sayfada; `t` burada yeniden alınıyor
  // çünkü `generateMetadata`daki örnek başka bir çağrıya ait.
  const t = await getTranslations({ locale, namespace: "legal.privacy" });

  return (
    <>
      <SiteStructuredData locale={locale} />
      <BreadcrumbStructuredData locale={locale} path="/privacy" label={t("title")} />
      <LegalDocument document="privacy" />
    </>
  );
}

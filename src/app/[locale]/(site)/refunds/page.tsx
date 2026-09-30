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
}: PageProps<"/[locale]/refunds">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "legal.refunds" });

  return {
    title: t("title"),
    description: t("metaDescription"),
    alternates: localeAlternates(locale, "/refunds"),
  };
}

export default async function RefundsPage({ params }: PageProps<"/[locale]/refunds">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "legal.refunds" });

  return (
    <>
      <SiteStructuredData locale={locale} />
      <BreadcrumbStructuredData locale={locale} path="/refunds" label={t("title")} />
      <LegalDocument document="refunds" />
    </>
  );
}

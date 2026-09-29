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
}: PageProps<"/[locale]/acceptable-use">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "legal.acceptableUse" });

  return {
    title: t("title"),
    description: t("metaDescription"),
    alternates: localeAlternates(locale, "/acceptable-use"),
  };
}

export default async function AcceptableUsePage({
  params,
}: PageProps<"/[locale]/acceptable-use">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "legal.acceptableUse" });

  return (
    <>
      <SiteStructuredData locale={locale} />
      <BreadcrumbStructuredData locale={locale} path="/acceptable-use" label={t("title")} />
      <LegalDocument document="acceptableUse" />
    </>
  );
}

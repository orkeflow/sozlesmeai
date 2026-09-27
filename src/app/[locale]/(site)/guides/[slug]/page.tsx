import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { localeAlternates } from "@/lib/seo/alternates";
import {
  BreadcrumbStructuredData,
  GuideStructuredData,
  SiteStructuredData,
} from "@/components/seo/structured-data";

import { GuideView } from "@/components/guides/guide-view";
import { GUIDE_SLUGS, getGuideBySlug } from "@/components/guides/guides";

/**
 * Slug'lar dilden bağımsız (bkz. `guides.ts`), bu yüzden `generateStaticParams`
 * yalnızca `slug` döndürür — Next bunu üst segmentin (`[locale]/layout.tsx`)
 * kendi `generateStaticParams`iyle çarpraz çarpıp her dil için üretir.
 */
export function generateStaticParams() {
  return GUIDE_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/guides/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) return {};

  // Namespace'siz: `metaTitleKey`/`metaDescriptionKey` TAM yol tutuyor
  // (bkz. guides.ts başındaki yorum — documents.ts'teki PLANS deseni).
  const t = await getTranslations({ locale });

  return {
    title: t(guide.metaTitleKey),
    description: t(guide.metaDescriptionKey),
    alternates: localeAlternates(locale, `/guides/${guide.slug}`),
  };
}

export default async function GuidePage({
  params,
}: PageProps<"/[locale]/guides/[slug]">) {
  const { locale, slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) notFound();

  setRequestLocale(locale);

  const t = await getTranslations({ locale });

  return (
    <>
      <SiteStructuredData locale={locale} />
      <BreadcrumbStructuredData
        locale={locale}
        path={`/guides/${guide.slug}`}
        label={t(guide.titleKey)}
      />
      <GuideStructuredData locale={locale} guide={guide} />
      <GuideView guide={guide} />
    </>
  );
}

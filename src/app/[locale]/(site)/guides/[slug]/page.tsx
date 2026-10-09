import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ProductGuideView } from "@/components/guides/product-guide-view";
import { localeAlternates, localeUrl } from "@/lib/seo/alternates";
import { getActiveProductGuides, getProductGuide, GUIDE_MODIFIED_AT, GUIDE_PUBLISHED_AT } from "@/lib/seo/product-guides";

export function generateStaticParams() {
  return getActiveProductGuides().map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/guides/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const guide = getProductGuide(slug);
  if (!guide) notFound();
  const t = await getTranslations({ locale, namespace: "productGuides" });
  return {
    title: t(`items.${guide.id}.metaTitle`),
    description: t(`items.${guide.id}.summary`),
    alternates: localeAlternates(locale, guide.path),
    openGraph: {
      type: "article",
      title: t(`items.${guide.id}.title`),
      description: t(`items.${guide.id}.summary`),
      url: localeUrl(locale, guide.path),
      publishedTime: GUIDE_PUBLISHED_AT,
      modifiedTime: GUIDE_MODIFIED_AT,
      locale: "tr_TR",
      images: [`${localeUrl(locale, "")}/opengraph-image`],
    },
  };
}

export default async function GuidePage({ params }: PageProps<"/[locale]/guides/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const guide = getProductGuide(slug);
  if (!guide) notFound();
  return <ProductGuideView locale={locale} guide={guide} />;
}

import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { localeAlternates, localeUrl } from "@/lib/seo/alternates";
import {
  BlogIndexStructuredData,
  BreadcrumbStructuredData,
  SiteStructuredData,
} from "@/components/seo/structured-data";

import { BlogIndexView } from "@/components/blog/blog-index-view";

export async function generateMetadata({ params }: PageProps<"/[locale]/blog">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "blog.index" });

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: {
      ...localeAlternates(locale, "/blog"),
      // `<link rel="alternate" type="application/rss+xml">` — okuyucuların ve
      // toplayıcıların akışı sayfadan keşfetmesi için.
      types: { "application/rss+xml": `${localeUrl(locale, "/blog")}/feed.xml` },
    },
  };
}

export default async function BlogPage({ params }: PageProps<"/[locale]/blog">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "blog.index" });

  return (
    <>
      <SiteStructuredData locale={locale} />
      <BreadcrumbStructuredData locale={locale} path="/blog" label={t("title")} />
      <BlogIndexStructuredData locale={locale} />
      <BlogIndexView />
    </>
  );
}

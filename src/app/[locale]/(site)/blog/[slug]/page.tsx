import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { localeAlternates, localeUrl } from "@/lib/seo/alternates";
import {
  BlogPostingStructuredData,
  BreadcrumbStructuredData,
  SiteStructuredData,
} from "@/components/seo/structured-data";

import { BlogPostView } from "@/components/blog/blog-post-view";
import { BLOG_SLUGS, getPostBySlug, postContent } from "@/lib/blog/posts";

/** Slug dilden bağımsız — `guides/[slug]/page.tsx` ile aynı gerekçe. */
export function generateStaticParams() {
  return BLOG_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/blog/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return {};

  const content = postContent(post, locale);
  const path = `/blog/${post.slug}` as const;

  return {
    title: content.metaTitle,
    description: content.metaDescription,
    alternates: localeAlternates(locale, path),
    openGraph: {
      type: "article",
      title: content.title,
      description: content.metaDescription,
      url: localeUrl(locale, path),
      locale,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
    },
  };
}

export default async function BlogPostPage({ params }: PageProps<"/[locale]/blog/[slug]">) {
  const { locale, slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();

  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "blog.index" });

  return (
    <>
      <SiteStructuredData locale={locale} />
      <BreadcrumbStructuredData
        locale={locale}
        path={`/blog/${post.slug}`}
        label={postContent(post, locale).title}
        parent={{ path: "/blog", label: t("title") }}
      />
      <BlogPostingStructuredData locale={locale} post={post} />
      <BlogPostView post={post} />
    </>
  );
}

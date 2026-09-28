import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";

import { routing } from "@/i18n/routing";
import { BLOG_POSTS, postContent } from "@/lib/blog/posts";
import { localeUrl } from "@/lib/seo/alternates";

/**
 * `/<locale>/blog/feed.xml` — dil başına RSS 2.0.
 *
 * Toplayıcılar ve bazı üretken motorlar yeni içeriği akıştan keşfediyor; blog
 * hafta içi her gün büyüdüğü için sitemap'in yanında ucuz bir ikinci kanal.
 * `.xml` uzantısı sayesinde `src/proxy.ts` matcher'ı bu yolu atlıyor — dil
 * bilgisi zaten yolun kendisinde.
 *
 * Statik: içerik yalnızca derlemeyle değişiyor (yazılar repoda JSON).
 * Bilinmeyen bir dil 404 döner, varsayılana düşmez — yanlış dilde bir akış
 * sessizce yayına girmesin.
 */

export const dynamic = "force-static";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** RFC 822 tarihi — RSS 2.0'ın istediği biçim. */
function rssDate(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toUTCString();
}

export async function GET(_request: Request, { params }: RouteContext<"/[locale]/blog/feed.xml">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return new Response("Not found", { status: 404 });
  }

  const t = await getTranslations({ locale, namespace: "blog.index" });
  const tNav = await getTranslations({ locale, namespace: "nav" });
  const blogUrl = localeUrl(locale, "/blog");

  const items = BLOG_POSTS.map((post) => {
    const content = postContent(post, locale);
    const url = localeUrl(locale, `/blog/${post.slug}`);
    return `    <item>
      <title>${escapeXml(content.title)}</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      <pubDate>${rssDate(post.publishedAt)}</pubDate>
      <description>${escapeXml(content.excerpt)}</description>
    </item>`;
  }).join("\n");

  const lastBuild = BLOG_POSTS[0]?.updatedAt;

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${tNav("brand")} — ${t("title")}`)}</title>
    <link>${escapeXml(blogUrl)}</link>
    <atom:link href="${escapeXml(`${blogUrl}/feed.xml`)}" rel="self" type="application/rss+xml" />
    <description>${escapeXml(t("metaDescription"))}</description>
    <language>${locale}</language>
${lastBuild ? `    <lastBuildDate>${rssDate(lastBuild)}</lastBuildDate>\n` : ""}${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}

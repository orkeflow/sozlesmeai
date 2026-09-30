import { Info } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Container } from "@/components/landing/container";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getGuideBySlug } from "@/components/guides/guides";
import { formatDocumentDate } from "@/lib/contracts/document-model";
import {
  getPostBySlug,
  postContent,
  postReadingMinutes,
  type BlogPost,
} from "@/lib/blog/posts";

const linkClass =
  "font-medium text-ink-950 underline decoration-stone-400 underline-offset-4 hover:decoration-ink-950";

/**
 * Blog yazısı gövdesi — `GuideView` ile aynı kabuk ve aynı AEO iskeleti:
 * <h1> soru, hemen altında 40-60 kelimelik doğrudan cevap kutusu, alt başlıklı
 * açıklama, `<dl>` S/C bloğu (aynı zamanda `FAQPage`in kaynağı), sonda TEK
 * `secondary` eylem. Farkı tarih/okuma süresi satırı ve madde listeleri.
 *
 * Metin JSON'dan geliyor ve DÜZ METİN olarak basılıyor — HTML/markdown
 * yorumlanmıyor, yani otomatik yazılan bir yazı sayfaya işaretleme sokamaz.
 */
export function BlogPostView({ post }: { post: BlogPost }) {
  const t = useTranslations();
  const locale = useLocale();
  const content = postContent(post, locale);
  const relatedPosts = post.relatedPosts
    .map((slug) => getPostBySlug(slug))
    .filter((related): related is BlogPost => related !== undefined);

  return (
    <Container className="max-w-[720px] py-16 sm:py-20">
      <article>
        <header>
          <p className="text-helper text-stone-500" data-numeric>
            <time dateTime={post.publishedAt}>
              {t("blog.detail.published", {
                date: formatDocumentDate(new Date(post.publishedAt), locale),
              })}
            </time>
            {post.updatedAt !== post.publishedAt && (
              <>
                <span aria-hidden="true"> · </span>
                <time dateTime={post.updatedAt}>
                  {t("blog.detail.updated", {
                    date: formatDocumentDate(new Date(post.updatedAt), locale),
                  })}
                </time>
              </>
            )}
            <span aria-hidden="true"> · </span>
            {t("blog.detail.readingTime", { minutes: postReadingMinutes(content) })}
          </p>
          <h1 className="mt-3 font-heading text-page-title text-ink-950">{content.title}</h1>
          {/* Bilgi kutusu (2026-09-30, Paddle incelemesi): her yazının başında,
              cevap kutusundan ÖNCE. Alttaki uzun sorumluluk notu yerinde kalıyor. */}
          <p
            role="note"
            className="mt-4 flex items-start gap-2 rounded-[var(--radius)] border border-stone-200 px-4 py-3 text-helper leading-relaxed text-stone-600"
          >
            <Info className="mt-0.5 size-4 shrink-0 text-stone-500" aria-hidden="true" />
            <span>{t("blog.infoBox")}</span>
          </p>
          <p className="mt-6 rounded-[var(--radius)] border border-stone-200 bg-paper-100 p-5 text-body font-medium leading-relaxed text-ink-950">
            {content.answer}
          </p>
        </header>

        <div className="mt-12 space-y-10">
          {content.sections.map((section) => (
            <section key={section.id}>
              <h2 className="font-heading text-subsection text-ink-950">{section.heading}</h2>
              {section.paragraphs.map((paragraph, index) => (
                <p
                  key={index}
                  className="mt-3 max-w-[68ch] text-body leading-relaxed text-stone-600"
                >
                  {paragraph}
                </p>
              ))}
              {section.bullets && section.bullets.length > 0 && (
                <ul className="mt-4 max-w-[68ch] list-disc space-y-2 pl-5 text-body leading-relaxed text-stone-600 marker:text-stone-400">
                  {section.bullets.map((bullet, index) => (
                    <li key={index}>{bullet}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <section aria-labelledby="blog-faq-heading" className="mt-14 border-t border-stone-200 pt-10">
          <h2 id="blog-faq-heading" className="font-heading text-subsection text-ink-950">
            {t("blog.detail.faqTitle")}
          </h2>
          <dl className="mt-6 space-y-6">
            {content.faq.map((item) => (
              <div key={item.id}>
                <dt className="text-card-title text-ink-950">{item.question}</dt>
                <dd className="mt-2 max-w-[68ch] text-body leading-relaxed text-stone-600">
                  {item.answer}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </article>

      {(post.relatedGuides.length > 0 || relatedPosts.length > 0) && (
        <div className="mt-10 grid gap-8 border-t border-stone-200 pt-8 sm:grid-cols-2">
          {post.relatedGuides.length > 0 && (
            <section>
              <h2 className="font-heading text-subsection text-ink-950">
                {t("blog.detail.relatedGuides")}
              </h2>
              <ul className="mt-4 space-y-2">
                {post.relatedGuides.map((slug) => {
                  const guide = getGuideBySlug(slug);
                  if (!guide) return null;
                  return (
                    <li key={slug}>
                      <Link href={`/guides/${slug}`} className={linkClass}>
                        {t(guide.titleKey)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          {relatedPosts.length > 0 && (
            <section>
              <h2 className="font-heading text-subsection text-ink-950">
                {t("blog.detail.relatedPosts")}
              </h2>
              <ul className="mt-4 space-y-2">
                {relatedPosts.map((related) => (
                  <li key={related.slug}>
                    <Link href={`/blog/${related.slug}`} className={linkClass}>
                      {postContent(related, locale).title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      <p className="mt-8 text-helper leading-relaxed text-stone-500">{t("blog.disclaimer")}</p>

      <section className="mt-10 border-t border-stone-200 pt-10">
        <p className="max-w-lg text-body leading-relaxed text-stone-600">
          {post.cta === "/#demo" ? t("blog.cta.demo.note") : t("blog.cta.templates.note")}
        </p>
        <Button variant="secondary" size="lg" asChild className="mt-6">
          <Link href={post.cta}>
            {post.cta === "/#demo" ? t("blog.cta.demo.label") : t("blog.cta.templates.label")}
          </Link>
        </Button>
      </section>

      <p className="mt-10 text-helper">
        <Link href="/blog" className={linkClass}>
          {t("blog.detail.backToIndex")}
        </Link>
      </p>
    </Container>
  );
}

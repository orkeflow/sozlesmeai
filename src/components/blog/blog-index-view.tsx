import { useLocale, useTranslations } from "next-intl";

import { Container } from "@/components/landing/container";
import { Link } from "@/i18n/navigation";
import { formatDocumentDate } from "@/lib/contracts/document-model";
import { BLOG_POSTS, postContent, postReadingMinutes } from "@/lib/blog/posts";

/**
 * `/blog` — yazı listesi, yeniden eskiye.
 *
 * Rehber indeksinin (`guides-index-view.tsx`) ızgarası yerine TEK SÜTUN liste:
 * blog tarihli bir akış, rehber ise konu kataloğu — okuyucunun ilk sorusu
 * burada "ne yeni?", orada "hangisi benim sorum?". Kırmızı YOK (tek birincil
 * eylem navbar'ın `/signup` düğmesi); her satır bütünüyle bir bağlantı.
 *
 * RSS bağlantısı düz bir `<a>`: `feed.xml` bir route handler, `Link`in istemci
 * tarafı geçişi ona gitmemeli.
 */
export function BlogIndexView() {
  const t = useTranslations("blog");
  const locale = useLocale();

  return (
    <Container className="max-w-[820px] py-16 sm:py-20">
      <header>
        <h1 className="font-heading text-page-title text-ink-950">{t("index.title")}</h1>
        <p className="mt-4 max-w-[68ch] text-body leading-relaxed text-stone-600">
          {t("index.intro")}
        </p>
        <a
          href={`/${locale}/blog/feed.xml`}
          className="mt-4 inline-block text-helper font-medium text-ink-950 underline decoration-stone-400 underline-offset-4 hover:decoration-ink-950"
        >
          {t("index.rss")}
        </a>
      </header>

      {BLOG_POSTS.length === 0 ? (
        <p className="mt-14 text-body text-stone-600">{t("index.empty")}</p>
      ) : (
        <ul className="mt-12 divide-y divide-stone-200 border-y border-stone-200">
          {BLOG_POSTS.map((post) => {
            const content = postContent(post, locale);
            return (
              <li key={post.slug}>
                <Link
                  href={`/blog/${post.slug}`}
                  className="group block py-7 transition-colors"
                >
                  <p className="text-helper text-stone-500" data-numeric>
                    <time dateTime={post.publishedAt}>
                      {formatDocumentDate(new Date(post.publishedAt), locale)}
                    </time>
                    <span aria-hidden="true"> · </span>
                    {t("detail.readingTime", { minutes: postReadingMinutes(content) })}
                  </p>
                  <h2 className="mt-2 text-card-title text-ink-950 underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-ink-950">
                    {content.title}
                  </h2>
                  <p className="mt-2 max-w-[68ch] text-body leading-relaxed text-stone-600">
                    {content.excerpt}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Container>
  );
}

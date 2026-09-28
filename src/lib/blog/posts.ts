import { z } from "zod";

import { routing } from "@/i18n/routing";
import { GUIDE_SLUGS } from "@/components/guides/guides";

import sozluSozlesmeGecerliMi from "@/content/blog/sozlu-sozlesme-gecerli-mi.json";

/**
 * Blog yazılarının kayıt defteri.
 *
 * İÇERİK `messages/*.json`DA DEĞİL, YAZI BAŞINA BİR JSON DOSYASINDA
 * (`src/content/blog/<slug>.json`). Gerekçe şablonların `content` alanıyla
 * aynı: bu belge metni, arayüz metni değil. Ayrıca yazılar hafta içi her gün
 * bir bulut rutiniyle ekleniyor (`.claude/skills/blog-post`) — iki dev mesaj
 * dosyasını her gün büyütmek hem diff'i hem çakışmayı büyütürdü, JSON ise
 * düz Node script'lerinin (`check:blog`, `check:seo`) TS çözmeden
 * okuyabileceği tek biçim.
 *
 * NEDEN ZOD: JSON import'u literal tipleri genişletiyor (`cta` `string` olur,
 * `"/#demo"` değil), yani `tsc` tek başına şekli doğrulayamaz. `parse` modül
 * yüklenirken çalışıyor; bozuk bir yazı `next build`i durdurur, sessizce
 * yayına girmez. Metin kuralları (kelime sayısı, yasak ifadeler, atıflar)
 * burada DEĞİL `scripts/check-blog.mjs`te — derleme bir üslup kuralı yüzünden
 * kırılmasın, ama PR kapısı kırılsın.
 *
 * YENİ YAZI = bir JSON dosyası + aşağıdaki `RAW_POSTS`e bir import satırı.
 * `check:blog` dizindeki her dosyanın burada kayıtlı olduğunu doğruluyor.
 */

const sectionSchema = z.object({
  id: z.string().min(1),
  heading: z.string().min(1),
  paragraphs: z.array(z.string().min(1)).min(1),
  bullets: z.array(z.string().min(1)).optional(),
});

const faqSchema = z.object({
  id: z.string().min(1),
  question: z.string().min(1),
  answer: z.string().min(1),
});

const localizedSchema = z.object({
  title: z.string().min(1),
  metaTitle: z.string().min(1),
  metaDescription: z.string().min(1),
  excerpt: z.string().min(1),
  /** İlk blok: 40-60 kelimelik doğrudan cevap (AEO — rehberlerdeki `answer`in aynısı). */
  answer: z.string().min(1),
  sections: z.array(sectionSchema).min(1),
  faq: z.array(faqSchema).min(1),
});

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const postSchema = z.object({
  /** URL segmenti, iki dilde de aynı; dosya adıyla birebir. */
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  publishedAt: isoDate,
  updatedAt: isoDate,
  /**
   * Metinde geçen her kanun atfı — `docs/legal/statutes.md`deki satır kimliğiyle
   * ("TBK 12", "İş K. 8/1"). `check:blog` her girdinin orada `verified`
   * olduğunu ve metindeki her atfın burada listelendiğini denetliyor.
   */
  citations: z.array(z.string().min(1)),
  /** `GuideCta.href` ile aynı iki hedef — oturumsuz açılabilen landing çapaları. */
  cta: z.enum(["/#demo", "/#templates"]),
  relatedGuides: z.array(z.enum(GUIDE_SLUGS)),
  relatedPosts: z.array(z.string()),
  content: z.object({ tr: localizedSchema, en: localizedSchema }),
});

export type BlogPost = z.infer<typeof postSchema>;
export type BlogPostContent = z.infer<typeof localizedSchema>;
export type BlogCta = BlogPost["cta"];

const RAW_POSTS: readonly unknown[] = [sozluSozlesmeGecerliMi];

/** Yeniden eskiye — indeks, RSS ve `/llms.txt` bu sırayı okur. */
export const BLOG_POSTS: readonly BlogPost[] = RAW_POSTS.map((raw) => postSchema.parse(raw)).sort(
  (a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.slug.localeCompare(b.slug),
);

export const BLOG_SLUGS: readonly string[] = BLOG_POSTS.map((post) => post.slug);

export function getPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}

type ContentLocale = keyof BlogPost["content"];

// `routing.locales` ile `content` anahtarlarının ayrışmasını derleme anında yakala:
// yeni bir dil eklenince bu satır kırılır ve şema da genişletilmek zorunda kalır.
const _localesCovered: readonly ContentLocale[] = routing.locales;
void _localesCovered;

/** Bir yazının istenen dildeki metni; bilinmeyen bir dil varsayılana düşer. */
export function postContent(post: BlogPost, locale: string): BlogPostContent {
  return locale in post.content
    ? post.content[locale as ContentLocale]
    : post.content[routing.defaultLocale];
}

/** Görünen metnin kelime sayısı — okuma süresi ve `BlogPosting.wordCount` için. */
export function postWordCount(content: BlogPostContent): number {
  const text = [
    content.answer,
    ...content.sections.flatMap((s) => [s.heading, ...s.paragraphs, ...(s.bullets ?? [])]),
    ...content.faq.flatMap((q) => [q.question, q.answer]),
  ].join(" ");
  return text.split(/\s+/).filter(Boolean).length;
}

/** Dakika, yukarı yuvarlanmış; ~200 kelime/dk. */
export function postReadingMinutes(content: BlogPostContent): number {
  return Math.max(1, Math.ceil(postWordCount(content) / 200));
}

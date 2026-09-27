import type { MessageKeys, Messages, NestedKeyOf } from "next-intl";

/**
 * Rehber ("guides") bölümünün bildirimsel içerik şeması.
 *
 * `src/components/legal/documents.ts`in aynısı: her alan TAM mesaj yolu
 * tutuyor ("guides.items.leaseEssentials.title"), kısa bir kimlik değil.
 * Sebep aynı (bkz. `pricing-section.tsx`teki `PLANS` yorumu): `sections`/`faq`
 * dizileri render tarafında `.map()`leniyor, ve o map içinde
 * `guides.items.${key}.sections.${id}.heading` gibi bir şablonla anahtar
 * KURMAK bir çapraz çarpıma dönüşür — var olmayan yollar tip düzeyinde bile
 * geçerli görünür. Her `MessageKey` burada, kendi nesnesinin içinde, elle
 * yazılı duruyor; `tsc` her birini `tr.json` şemasına karşı ayrı ayrı
 * doğruluyor.
 *
 * SLUG DİLDEN BAĞIMSIZ: `/about`, `/contact` gibi rehber yolları da iki
 * dilde aynı segment adını taşır (routing.ts'te `pathnames` haritası yok).
 * `GUIDE_SLUGS` — sitemap, hreflang ve canonical'ın tek kaynağı olan
 * `src/lib/seo/alternates.ts`teki `INDEXABLE_ROUTES`i besleyen TEK liste.
 */

type MessageKey = MessageKeys<Messages, NestedKeyOf<Messages>>;

export const GUIDE_SLUGS = [
  "kira-sozlesmesinde-neler-olmali",
  "belirli-sureli-is-sozlesmesi-ne-zaman-yazili-olmali",
  "gizlilik-sozlesmesi-nda-nedir",
  "serbest-calisan-hizmet-sozlesmesi-nasil-yapilir",
  "arac-satis-sozlesmesi-noterde-mi-yapilmali",
] as const;

export type GuideSlug = (typeof GUIDE_SLUGS)[number];

export type GuideSection = {
  id: string;
  headingKey: MessageKey;
  bodyKey: MessageKey;
};

export type GuideFaqItem = {
  id: string;
  questionKey: MessageKey;
  answerKey: MessageKey;
};

export type GuideCta = {
  /**
   * Uygulama içi hedef — bir mesaj anahtarı DEĞİL, gerçek bir yol.
   * `/#demo` ve `/#templates` landing'in kendi bölüm çapaları
   * (`demo-section.tsx`, `templates-section.tsx`); `SiteHeader`in
   * `onLanding` dışı dalıyla aynı desende `Link href` olarak kullanılır.
   */
  href: "/#demo" | "/#templates";
  noteKey: MessageKey;
  labelKey: MessageKey;
};

export type Guide = {
  /** URL segmenti — `/guides/<slug>`, iki dilde de aynı. */
  slug: GuideSlug;
  /** ISO tarih — sitemap `lastModified` ve olası bir "güncellendi" etiketi için. */
  updatedAt: string;
  /** <h1> — sorgunun kendisi (AEO: doğrudan cevap sayfası). */
  titleKey: MessageKey;
  /** Arama sonucu başlığı; `<h1>`den AYRI (about.metaTitle deseni). */
  metaTitleKey: MessageKey;
  metaDescriptionKey: MessageKey;
  /** Rehber indeksindeki kart özeti — arama/meta metniyle KARIŞTIRILMAZ. */
  teaserKey: MessageKey;
  /** İlk paragraf: 40-60 kelimelik doğrudan cevap (AI Overview'in alıntıladığı blok). */
  answerKey: MessageKey;
  sections: readonly GuideSection[];
  faq: readonly GuideFaqItem[];
  cta: GuideCta;
};

/**
 * Beş rehber, `docs/seo/keywords.md` B grubundan seçildi (SERP niyeti
 * gözlemlenerek — bkz. o dosyadaki gerekçe sütunu). Depozito kasıtlı olarak
 * DIŞARIDA: canlı `rental` şablonunun `deposit` maddesi TBK m.342'ye aykırı
 * (CLAUDE.md "Open items"); bu rehber doğru cevabı verirse ürünün kendi
 * şablonuyla çelişirdi.
 *
 * Atıflar YALNIZCA `docs/legal/statutes.md`de zaten geçen (repo-asserted)
 * satırlara yapılır: TBK m.12 (şekil serbestisi, "the whole product's
 * premise"), HMK m.200 (o dosyada bizzat bu rehber için not düşülmüş), İş K.
 * m.8/1, m.8/2, m.11/1 (written_mandatory uyarısının dayanağı) ve 2918 sayılı
 * Kanun m.20/d (vehicle_sale form_requirement'ının dayanağı). 2026-09-27
 * `/lawyer` denetiminde hepsi (ve eklenen İş K. m.8/3) `verified` oldu —
 * kaynak ve kapsam için `docs/legal/statutes.md` ile `docs/legal/log.md`.
 * Buradaki bir atıf metni değişirse o satır yeniden doğrulanmadan
 * yayına girmez.
 */
export const GUIDES: readonly Guide[] = [
  {
    slug: "kira-sozlesmesinde-neler-olmali",
    updatedAt: "2026-09-27",
    titleKey: "guides.items.leaseEssentials.title",
    metaTitleKey: "guides.items.leaseEssentials.metaTitle",
    metaDescriptionKey: "guides.items.leaseEssentials.metaDescription",
    teaserKey: "guides.items.leaseEssentials.teaser",
    answerKey: "guides.items.leaseEssentials.answer",
    sections: [
      {
        id: "s1",
        headingKey: "guides.items.leaseEssentials.sections.s1.heading",
        bodyKey: "guides.items.leaseEssentials.sections.s1.body",
      },
      {
        id: "s2",
        headingKey: "guides.items.leaseEssentials.sections.s2.heading",
        bodyKey: "guides.items.leaseEssentials.sections.s2.body",
      },
      {
        id: "s3",
        headingKey: "guides.items.leaseEssentials.sections.s3.heading",
        bodyKey: "guides.items.leaseEssentials.sections.s3.body",
      },
    ],
    faq: [
      {
        id: "q1",
        questionKey: "guides.items.leaseEssentials.faq.q1.question",
        answerKey: "guides.items.leaseEssentials.faq.q1.answer",
      },
      {
        id: "q2",
        questionKey: "guides.items.leaseEssentials.faq.q2.question",
        answerKey: "guides.items.leaseEssentials.faq.q2.answer",
      },
      {
        id: "q3",
        questionKey: "guides.items.leaseEssentials.faq.q3.question",
        answerKey: "guides.items.leaseEssentials.faq.q3.answer",
      },
    ],
    cta: {
      // Kira, demo bölümünün canlı senaryolarından biri (`src/lib/demo/scenarios.ts`) —
      // en somut, hesap açmadan denenebilen eylem.
      href: "/#demo",
      noteKey: "guides.items.leaseEssentials.cta.note",
      labelKey: "guides.items.leaseEssentials.cta.label",
    },
  },
  {
    slug: "belirli-sureli-is-sozlesmesi-ne-zaman-yazili-olmali",
    updatedAt: "2026-09-27",
    titleKey: "guides.items.fixedTermEmploymentWrittenForm.title",
    metaTitleKey: "guides.items.fixedTermEmploymentWrittenForm.metaTitle",
    metaDescriptionKey: "guides.items.fixedTermEmploymentWrittenForm.metaDescription",
    teaserKey: "guides.items.fixedTermEmploymentWrittenForm.teaser",
    answerKey: "guides.items.fixedTermEmploymentWrittenForm.answer",
    sections: [
      {
        id: "s1",
        headingKey: "guides.items.fixedTermEmploymentWrittenForm.sections.s1.heading",
        bodyKey: "guides.items.fixedTermEmploymentWrittenForm.sections.s1.body",
      },
      {
        id: "s2",
        headingKey: "guides.items.fixedTermEmploymentWrittenForm.sections.s2.heading",
        bodyKey: "guides.items.fixedTermEmploymentWrittenForm.sections.s2.body",
      },
      {
        id: "s3",
        headingKey: "guides.items.fixedTermEmploymentWrittenForm.sections.s3.heading",
        bodyKey: "guides.items.fixedTermEmploymentWrittenForm.sections.s3.body",
      },
    ],
    faq: [
      {
        id: "q1",
        questionKey: "guides.items.fixedTermEmploymentWrittenForm.faq.q1.question",
        answerKey: "guides.items.fixedTermEmploymentWrittenForm.faq.q1.answer",
      },
      {
        id: "q2",
        questionKey: "guides.items.fixedTermEmploymentWrittenForm.faq.q2.question",
        answerKey: "guides.items.fixedTermEmploymentWrittenForm.faq.q2.answer",
      },
      {
        id: "q3",
        questionKey: "guides.items.fixedTermEmploymentWrittenForm.faq.q3.question",
        answerKey: "guides.items.fixedTermEmploymentWrittenForm.faq.q3.answer",
      },
    ],
    cta: {
      // İş sözleşmesi için canlı bir demo senaryosu yok (yalnızca kira ve
      // hizmet var) — hedef, oturum gerektirmeyen şablon galerisi.
      href: "/#templates",
      noteKey: "guides.items.fixedTermEmploymentWrittenForm.cta.note",
      labelKey: "guides.items.fixedTermEmploymentWrittenForm.cta.label",
    },
  },
  {
    slug: "gizlilik-sozlesmesi-nda-nedir",
    updatedAt: "2026-09-27",
    titleKey: "guides.items.ndaBasics.title",
    metaTitleKey: "guides.items.ndaBasics.metaTitle",
    metaDescriptionKey: "guides.items.ndaBasics.metaDescription",
    teaserKey: "guides.items.ndaBasics.teaser",
    answerKey: "guides.items.ndaBasics.answer",
    sections: [
      {
        id: "s1",
        headingKey: "guides.items.ndaBasics.sections.s1.heading",
        bodyKey: "guides.items.ndaBasics.sections.s1.body",
      },
      {
        id: "s2",
        headingKey: "guides.items.ndaBasics.sections.s2.heading",
        bodyKey: "guides.items.ndaBasics.sections.s2.body",
      },
      {
        id: "s3",
        headingKey: "guides.items.ndaBasics.sections.s3.heading",
        bodyKey: "guides.items.ndaBasics.sections.s3.body",
      },
    ],
    faq: [
      {
        id: "q1",
        questionKey: "guides.items.ndaBasics.faq.q1.question",
        answerKey: "guides.items.ndaBasics.faq.q1.answer",
      },
      {
        id: "q2",
        questionKey: "guides.items.ndaBasics.faq.q2.question",
        answerKey: "guides.items.ndaBasics.faq.q2.answer",
      },
      {
        id: "q3",
        questionKey: "guides.items.ndaBasics.faq.q3.question",
        answerKey: "guides.items.ndaBasics.faq.q3.answer",
      },
    ],
    cta: {
      // NDA'nın demo senaryosu yok — hedef şablon galerisi.
      href: "/#templates",
      noteKey: "guides.items.ndaBasics.cta.note",
      labelKey: "guides.items.ndaBasics.cta.label",
    },
  },
  {
    slug: "serbest-calisan-hizmet-sozlesmesi-nasil-yapilir",
    updatedAt: "2026-09-27",
    titleKey: "guides.items.freelanceServiceAgreement.title",
    metaTitleKey: "guides.items.freelanceServiceAgreement.metaTitle",
    metaDescriptionKey: "guides.items.freelanceServiceAgreement.metaDescription",
    teaserKey: "guides.items.freelanceServiceAgreement.teaser",
    answerKey: "guides.items.freelanceServiceAgreement.answer",
    sections: [
      {
        id: "s1",
        headingKey: "guides.items.freelanceServiceAgreement.sections.s1.heading",
        bodyKey: "guides.items.freelanceServiceAgreement.sections.s1.body",
      },
      {
        id: "s2",
        headingKey: "guides.items.freelanceServiceAgreement.sections.s2.heading",
        bodyKey: "guides.items.freelanceServiceAgreement.sections.s2.body",
      },
      {
        id: "s3",
        headingKey: "guides.items.freelanceServiceAgreement.sections.s3.heading",
        bodyKey: "guides.items.freelanceServiceAgreement.sections.s3.body",
      },
    ],
    faq: [
      {
        id: "q1",
        questionKey: "guides.items.freelanceServiceAgreement.faq.q1.question",
        answerKey: "guides.items.freelanceServiceAgreement.faq.q1.answer",
      },
      {
        id: "q2",
        questionKey: "guides.items.freelanceServiceAgreement.faq.q2.question",
        answerKey: "guides.items.freelanceServiceAgreement.faq.q2.answer",
      },
      {
        id: "q3",
        questionKey: "guides.items.freelanceServiceAgreement.faq.q3.question",
        answerKey: "guides.items.freelanceServiceAgreement.faq.q3.answer",
      },
    ],
    cta: {
      // Hizmet, demo bölümünün ikinci canlı senaryosu.
      href: "/#demo",
      noteKey: "guides.items.freelanceServiceAgreement.cta.note",
      labelKey: "guides.items.freelanceServiceAgreement.cta.label",
    },
  },
  {
    slug: "arac-satis-sozlesmesi-noterde-mi-yapilmali",
    updatedAt: "2026-09-27",
    titleKey: "guides.items.vehicleSaleNotary.title",
    metaTitleKey: "guides.items.vehicleSaleNotary.metaTitle",
    metaDescriptionKey: "guides.items.vehicleSaleNotary.metaDescription",
    teaserKey: "guides.items.vehicleSaleNotary.teaser",
    answerKey: "guides.items.vehicleSaleNotary.answer",
    sections: [
      {
        id: "s1",
        headingKey: "guides.items.vehicleSaleNotary.sections.s1.heading",
        bodyKey: "guides.items.vehicleSaleNotary.sections.s1.body",
      },
      {
        id: "s2",
        headingKey: "guides.items.vehicleSaleNotary.sections.s2.heading",
        bodyKey: "guides.items.vehicleSaleNotary.sections.s2.body",
      },
      {
        id: "s3",
        headingKey: "guides.items.vehicleSaleNotary.sections.s3.heading",
        bodyKey: "guides.items.vehicleSaleNotary.sections.s3.body",
      },
    ],
    faq: [
      {
        id: "q1",
        questionKey: "guides.items.vehicleSaleNotary.faq.q1.question",
        answerKey: "guides.items.vehicleSaleNotary.faq.q1.answer",
      },
      {
        id: "q2",
        questionKey: "guides.items.vehicleSaleNotary.faq.q2.question",
        answerKey: "guides.items.vehicleSaleNotary.faq.q2.answer",
      },
      {
        id: "q3",
        questionKey: "guides.items.vehicleSaleNotary.faq.q3.question",
        answerKey: "guides.items.vehicleSaleNotary.faq.q3.answer",
      },
    ],
    cta: {
      // Ürün araç satışı ÜRETMEZ (resmî şekle tabi) — CTA dürüstçe ürünün
      // gerçekten hazırladığı türlere yönlendirir, bu türe değil.
      href: "/#templates",
      noteKey: "guides.items.vehicleSaleNotary.cta.note",
      labelKey: "guides.items.vehicleSaleNotary.cta.label",
    },
  },
];

/** Slug -> Guide. `notFound()` için tek arama noktası. */
export function getGuideBySlug(slug: string): Guide | undefined {
  return GUIDES.find((guide) => guide.slug === slug);
}

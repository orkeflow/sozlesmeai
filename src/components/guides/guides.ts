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
  // --- 2. parti (2026-09-28), bkz. docs/seo/keywords.md B grubu ---
  "tasinmaz-satis-vaadi-ile-satis-arasindaki-fark",
  "is-sozlesmesinde-deneme-suresi-ne-kadar-olabilir",
  "gizlilik-sozlesmesi-ihlali-cezai-sart-ne-olur",
  "serbest-calisan-sozlesmesinde-fikri-mulkiyet-nasil-devredilir",
  "sozlesmede-eksik-bilgi-bos-alan-ne-olur",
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
  /**
   * 2-3 "ilgili rehber" bağlantısı — `GuideSlug` birleşiminden, elle yazılmış
   * bir başlık metni değil: `guide-view.tsx` her slug için `getGuideBySlug`
   * çağırıp `titleKey`i okuyor, böylece bir rehberin başlığı değişince ilgili
   * bağlantı da kendiliğinden güncelleniyor. Kendi kendine referans YASAK
   * değil ama anlamsız; hiçbir girişte kendi slug'ı yer almıyor.
   */
  related: readonly GuideSlug[];
};

/**
 * On rehber — ilk beş `docs/seo/keywords.md` B grubunun 1. partisinden
 * (2026-09-27), son beş 2. partisinden (2026-09-28), ikisi de SERP niyeti
 * WebSearch ile gözlemlenerek seçildi (bkz. o dosyadaki gerekçe sütunu).
 * Depozito VE kira süresi/fesih maddesi kasıtlı olarak her iki partide de
 * DIŞARIDA: canlı `rental` şablonunun `deposit` maddesi TBK m.342'ye, `term`
 * maddesi TBK m.347/1'e aykırı (CLAUDE.md "Open items"); bu ikisini doğru
 * cevaplayan bir rehber ürünün kendi şablonuyla çelişirdi.
 *
 * 2. partideki üç rehber (`realEstateSalePromiseVsSale`,
 * `employmentProbationPeriod`, `ndaBreachPenaltyClause`) ilk hâlinde madde
 * numarası vermeden yazılmıştı; 2026-09-28 `/lawyer` denetiminde dayandıkları
 * hükümler (TBK m.237, İş K. m.15, TBK m.179, m.180, m.182, TTK m.22, TMK
 * m.705) doğrulandı ve metne yalnızca `verified` olanların numarası eklendi.
 * Noterlik K. m.60/89 (satış vaadinin noterde düzenleme şekli) birincil
 * metinden okunamadığı için numarasız, "uygulamada" diye anlatılıyor.
 * Kaynak ve kapsam: `docs/legal/statutes.md`, `docs/legal/log.md`.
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
    related: [
      "sozlesmede-eksik-bilgi-bos-alan-ne-olur",
      "tasinmaz-satis-vaadi-ile-satis-arasindaki-fark",
    ],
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
    related: [
      "is-sozlesmesinde-deneme-suresi-ne-kadar-olabilir",
      "sozlesmede-eksik-bilgi-bos-alan-ne-olur",
    ],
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
    related: [
      "gizlilik-sozlesmesi-ihlali-cezai-sart-ne-olur",
      "serbest-calisan-sozlesmesinde-fikri-mulkiyet-nasil-devredilir",
    ],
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
    related: [
      "serbest-calisan-sozlesmesinde-fikri-mulkiyet-nasil-devredilir",
      "sozlesmede-eksik-bilgi-bos-alan-ne-olur",
    ],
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
      // Araç satışının hazır şablonu yok (noterde yapılmalı) — CTA dürüstçe
      // hazır şablonu olan türlere yönlendirir, bu türe değil.
      href: "/#templates",
      noteKey: "guides.items.vehicleSaleNotary.cta.note",
      labelKey: "guides.items.vehicleSaleNotary.cta.label",
    },
    related: [
      "tasinmaz-satis-vaadi-ile-satis-arasindaki-fark",
      "sozlesmede-eksik-bilgi-bos-alan-ne-olur",
    ],
  },
  {
    slug: "tasinmaz-satis-vaadi-ile-satis-arasindaki-fark",
    updatedAt: "2026-09-28",
    titleKey: "guides.items.realEstateSalePromiseVsSale.title",
    metaTitleKey: "guides.items.realEstateSalePromiseVsSale.metaTitle",
    metaDescriptionKey: "guides.items.realEstateSalePromiseVsSale.metaDescription",
    teaserKey: "guides.items.realEstateSalePromiseVsSale.teaser",
    answerKey: "guides.items.realEstateSalePromiseVsSale.answer",
    sections: [
      {
        id: "s1",
        headingKey: "guides.items.realEstateSalePromiseVsSale.sections.s1.heading",
        bodyKey: "guides.items.realEstateSalePromiseVsSale.sections.s1.body",
      },
      {
        id: "s2",
        headingKey: "guides.items.realEstateSalePromiseVsSale.sections.s2.heading",
        bodyKey: "guides.items.realEstateSalePromiseVsSale.sections.s2.body",
      },
      {
        id: "s3",
        headingKey: "guides.items.realEstateSalePromiseVsSale.sections.s3.heading",
        bodyKey: "guides.items.realEstateSalePromiseVsSale.sections.s3.body",
      },
    ],
    faq: [
      {
        id: "q1",
        questionKey: "guides.items.realEstateSalePromiseVsSale.faq.q1.question",
        answerKey: "guides.items.realEstateSalePromiseVsSale.faq.q1.answer",
      },
      {
        id: "q2",
        questionKey: "guides.items.realEstateSalePromiseVsSale.faq.q2.question",
        answerKey: "guides.items.realEstateSalePromiseVsSale.faq.q2.answer",
      },
      {
        id: "q3",
        questionKey: "guides.items.realEstateSalePromiseVsSale.faq.q3.question",
        answerKey: "guides.items.realEstateSalePromiseVsSale.faq.q3.answer",
      },
    ],
    cta: {
      // Taşınmaz satışının hazır şablonu yok (resmî şekle tabi) — vehicleSaleNotary
      // ile aynı dürüst yönlendirme.
      href: "/#templates",
      noteKey: "guides.items.realEstateSalePromiseVsSale.cta.note",
      labelKey: "guides.items.realEstateSalePromiseVsSale.cta.label",
    },
    related: [
      "arac-satis-sozlesmesi-noterde-mi-yapilmali",
      "kira-sozlesmesinde-neler-olmali",
    ],
  },
  {
    slug: "is-sozlesmesinde-deneme-suresi-ne-kadar-olabilir",
    updatedAt: "2026-09-28",
    titleKey: "guides.items.employmentProbationPeriod.title",
    metaTitleKey: "guides.items.employmentProbationPeriod.metaTitle",
    metaDescriptionKey: "guides.items.employmentProbationPeriod.metaDescription",
    teaserKey: "guides.items.employmentProbationPeriod.teaser",
    answerKey: "guides.items.employmentProbationPeriod.answer",
    sections: [
      {
        id: "s1",
        headingKey: "guides.items.employmentProbationPeriod.sections.s1.heading",
        bodyKey: "guides.items.employmentProbationPeriod.sections.s1.body",
      },
      {
        id: "s2",
        headingKey: "guides.items.employmentProbationPeriod.sections.s2.heading",
        bodyKey: "guides.items.employmentProbationPeriod.sections.s2.body",
      },
      {
        id: "s3",
        headingKey: "guides.items.employmentProbationPeriod.sections.s3.heading",
        bodyKey: "guides.items.employmentProbationPeriod.sections.s3.body",
      },
    ],
    faq: [
      {
        id: "q1",
        questionKey: "guides.items.employmentProbationPeriod.faq.q1.question",
        answerKey: "guides.items.employmentProbationPeriod.faq.q1.answer",
      },
      {
        id: "q2",
        questionKey: "guides.items.employmentProbationPeriod.faq.q2.question",
        answerKey: "guides.items.employmentProbationPeriod.faq.q2.answer",
      },
      {
        id: "q3",
        questionKey: "guides.items.employmentProbationPeriod.faq.q3.question",
        answerKey: "guides.items.employmentProbationPeriod.faq.q3.answer",
      },
    ],
    cta: {
      // İş sözleşmesi için demo senaryosu yok (yalnızca kira ve hizmet var).
      href: "/#templates",
      noteKey: "guides.items.employmentProbationPeriod.cta.note",
      labelKey: "guides.items.employmentProbationPeriod.cta.label",
    },
    related: [
      "belirli-sureli-is-sozlesmesi-ne-zaman-yazili-olmali",
      "sozlesmede-eksik-bilgi-bos-alan-ne-olur",
    ],
  },
  {
    slug: "gizlilik-sozlesmesi-ihlali-cezai-sart-ne-olur",
    updatedAt: "2026-09-28",
    titleKey: "guides.items.ndaBreachPenaltyClause.title",
    metaTitleKey: "guides.items.ndaBreachPenaltyClause.metaTitle",
    metaDescriptionKey: "guides.items.ndaBreachPenaltyClause.metaDescription",
    teaserKey: "guides.items.ndaBreachPenaltyClause.teaser",
    answerKey: "guides.items.ndaBreachPenaltyClause.answer",
    sections: [
      {
        id: "s1",
        headingKey: "guides.items.ndaBreachPenaltyClause.sections.s1.heading",
        bodyKey: "guides.items.ndaBreachPenaltyClause.sections.s1.body",
      },
      {
        id: "s2",
        headingKey: "guides.items.ndaBreachPenaltyClause.sections.s2.heading",
        bodyKey: "guides.items.ndaBreachPenaltyClause.sections.s2.body",
      },
      {
        id: "s3",
        headingKey: "guides.items.ndaBreachPenaltyClause.sections.s3.heading",
        bodyKey: "guides.items.ndaBreachPenaltyClause.sections.s3.body",
      },
    ],
    faq: [
      {
        id: "q1",
        questionKey: "guides.items.ndaBreachPenaltyClause.faq.q1.question",
        answerKey: "guides.items.ndaBreachPenaltyClause.faq.q1.answer",
      },
      {
        id: "q2",
        questionKey: "guides.items.ndaBreachPenaltyClause.faq.q2.question",
        answerKey: "guides.items.ndaBreachPenaltyClause.faq.q2.answer",
      },
      {
        id: "q3",
        questionKey: "guides.items.ndaBreachPenaltyClause.faq.q3.question",
        answerKey: "guides.items.ndaBreachPenaltyClause.faq.q3.answer",
      },
    ],
    cta: {
      // NDA'nın demo senaryosu yok — hedef şablon galerisi.
      href: "/#templates",
      noteKey: "guides.items.ndaBreachPenaltyClause.cta.note",
      labelKey: "guides.items.ndaBreachPenaltyClause.cta.label",
    },
    related: [
      "gizlilik-sozlesmesi-nda-nedir",
      "serbest-calisan-sozlesmesinde-fikri-mulkiyet-nasil-devredilir",
    ],
  },
  {
    slug: "serbest-calisan-sozlesmesinde-fikri-mulkiyet-nasil-devredilir",
    updatedAt: "2026-09-28",
    titleKey: "guides.items.freelanceIpTransfer.title",
    metaTitleKey: "guides.items.freelanceIpTransfer.metaTitle",
    metaDescriptionKey: "guides.items.freelanceIpTransfer.metaDescription",
    teaserKey: "guides.items.freelanceIpTransfer.teaser",
    answerKey: "guides.items.freelanceIpTransfer.answer",
    sections: [
      {
        id: "s1",
        headingKey: "guides.items.freelanceIpTransfer.sections.s1.heading",
        bodyKey: "guides.items.freelanceIpTransfer.sections.s1.body",
      },
      {
        id: "s2",
        headingKey: "guides.items.freelanceIpTransfer.sections.s2.heading",
        bodyKey: "guides.items.freelanceIpTransfer.sections.s2.body",
      },
      {
        id: "s3",
        headingKey: "guides.items.freelanceIpTransfer.sections.s3.heading",
        bodyKey: "guides.items.freelanceIpTransfer.sections.s3.body",
      },
    ],
    faq: [
      {
        id: "q1",
        questionKey: "guides.items.freelanceIpTransfer.faq.q1.question",
        answerKey: "guides.items.freelanceIpTransfer.faq.q1.answer",
      },
      {
        id: "q2",
        questionKey: "guides.items.freelanceIpTransfer.faq.q2.question",
        answerKey: "guides.items.freelanceIpTransfer.faq.q2.answer",
      },
      {
        id: "q3",
        questionKey: "guides.items.freelanceIpTransfer.faq.q3.question",
        answerKey: "guides.items.freelanceIpTransfer.faq.q3.answer",
      },
    ],
    cta: {
      // Hizmet, demo bölümünün ikinci canlı senaryosu.
      href: "/#demo",
      noteKey: "guides.items.freelanceIpTransfer.cta.note",
      labelKey: "guides.items.freelanceIpTransfer.cta.label",
    },
    related: [
      "serbest-calisan-hizmet-sozlesmesi-nasil-yapilir",
      "gizlilik-sozlesmesi-ihlali-cezai-sart-ne-olur",
    ],
  },
  {
    slug: "sozlesmede-eksik-bilgi-bos-alan-ne-olur",
    updatedAt: "2026-09-28",
    titleKey: "guides.items.missingFieldsInContract.title",
    metaTitleKey: "guides.items.missingFieldsInContract.metaTitle",
    metaDescriptionKey: "guides.items.missingFieldsInContract.metaDescription",
    teaserKey: "guides.items.missingFieldsInContract.teaser",
    answerKey: "guides.items.missingFieldsInContract.answer",
    sections: [
      {
        id: "s1",
        headingKey: "guides.items.missingFieldsInContract.sections.s1.heading",
        bodyKey: "guides.items.missingFieldsInContract.sections.s1.body",
      },
      {
        id: "s2",
        headingKey: "guides.items.missingFieldsInContract.sections.s2.heading",
        bodyKey: "guides.items.missingFieldsInContract.sections.s2.body",
      },
      {
        id: "s3",
        headingKey: "guides.items.missingFieldsInContract.sections.s3.heading",
        bodyKey: "guides.items.missingFieldsInContract.sections.s3.body",
      },
    ],
    faq: [
      {
        id: "q1",
        questionKey: "guides.items.missingFieldsInContract.faq.q1.question",
        answerKey: "guides.items.missingFieldsInContract.faq.q1.answer",
      },
      {
        id: "q2",
        questionKey: "guides.items.missingFieldsInContract.faq.q2.question",
        answerKey: "guides.items.missingFieldsInContract.faq.q2.answer",
      },
      {
        id: "q3",
        questionKey: "guides.items.missingFieldsInContract.faq.q3.question",
        answerKey: "guides.items.missingFieldsInContract.faq.q3.answer",
      },
    ],
    cta: {
      // Demo senaryoları BİLEREK 100% hazır bitiyor (bkz. CLAUDE.md "Landing
      // demo" — recommended alanlar önceden tohumlanıyor), yani boş bırakılan
      // bir alanın `[<etiket> girilmedi]` göstergesini demoda göremezsin.
      // Doğru yer, gerçekten boş bırakılabilen hazır şablon formu.
      href: "/#templates",
      noteKey: "guides.items.missingFieldsInContract.cta.note",
      labelKey: "guides.items.missingFieldsInContract.cta.label",
    },
    related: [
      "kira-sozlesmesinde-neler-olmali",
      "belirli-sureli-is-sozlesmesi-ne-zaman-yazili-olmali",
      "serbest-calisan-hizmet-sozlesmesi-nasil-yapilir",
    ],
  },
];

/** Slug -> Guide. `notFound()` için tek arama noktası. */
export function getGuideBySlug(slug: string): Guide | undefined {
  return GUIDES.find((guide) => guide.slug === slug);
}

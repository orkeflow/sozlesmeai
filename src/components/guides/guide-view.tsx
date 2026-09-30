import { Info } from "lucide-react";
import { useTranslations } from "next-intl";

import { Container } from "@/components/landing/container";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getGuideBySlug, type Guide } from "@/components/guides/guides";

/**
 * Rehber detay sayfasının gövdesi — `LegalDocument`/`AboutView` ile aynı
 * kabuk (720 px okuma sütunu, `text-page-title`/`text-subsection`).
 *
 * SAYFA YAPISI (AEO): <h1> sorgunun kendisi; hemen altında 40-60 kelimelik
 * doğrudan cevap kutusu (AI Overview'in alıntılamayı sevdiği blok biçimi);
 * ardından alt başlıklı açıklama; kısa bir S/C bloğu (aynı zamanda
 * `FAQPage` şemasının kaynağı — bkz. structured-data.tsx); sonda TEK eylem.
 *
 * KIRMIZI YOK: navbar zaten kendi kırmızı `/signup` düğmesini taşıyor
 * (`SiteHeader`, her `(site)` sayfasında render ediliyor); bu sayfanın kendi
 * kapanış eylemi `secondary` — `about-view.tsx`teki "Kapanış butonu
 * secondary" kararının aynısı, aynı gerekçeyle.
 *
 * "Sık sorulan sorular" bloğu `<details>` ile DEĞİL düz `<dl>` ile: burası
 * sayfanın ANA içeriği (landing'in yardımcı SSS'sinden farklı olarak), ekstra
 * bir tıklama olmadan tamamen görünür olması hem AEO hem GEO için tercih
 * edildi.
 */
export function GuideView({ guide }: { guide: Guide }) {
  const t = useTranslations();

  return (
    <Container className="max-w-[720px] py-16 sm:py-20">
      <header>
        <h1 className="font-heading text-page-title text-ink-950">
          {t(guide.titleKey)}
        </h1>
        {/* Bilgi kutusu (2026-09-30, Paddle incelemesi): her yazının başında,
            cevap kutusundan ÖNCE. Alttaki uzun sorumluluk notu yerinde kalıyor. */}
        <p
          role="note"
          className="mt-4 flex items-start gap-2 rounded-[var(--radius)] border border-stone-200 px-4 py-3 text-helper leading-relaxed text-stone-600"
        >
          <Info className="mt-0.5 size-4 shrink-0 text-stone-500" aria-hidden="true" />
          <span>{t("guides.infoBox")}</span>
        </p>
        <p className="mt-6 rounded-[var(--radius)] border border-stone-200 bg-paper-100 p-5 text-body font-medium leading-relaxed text-ink-950">
          {t(guide.answerKey)}
        </p>
      </header>

      <div className="mt-12 space-y-10">
        {guide.sections.map((section) => (
          <section key={section.id}>
            <h2 className="font-heading text-subsection text-ink-950">
              {t(section.headingKey)}
            </h2>
            <p className="mt-3 max-w-[68ch] text-body leading-relaxed text-stone-600">
              {t(section.bodyKey)}
            </p>
          </section>
        ))}
      </div>

      <section aria-labelledby="guide-faq-heading" className="mt-14 border-t border-stone-200 pt-10">
        <h2 id="guide-faq-heading" className="font-heading text-subsection text-ink-950">
          {t("guides.detail.faqTitle")}
        </h2>
        <dl className="mt-6 space-y-6">
          {guide.faq.map((item) => (
            <div key={item.id}>
              <dt className="text-card-title text-ink-950">{t(item.questionKey)}</dt>
              <dd className="mt-2 max-w-[68ch] text-body leading-relaxed text-stone-600">
                {t(item.answerKey)}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* 2. parti (2026-09-28): her rehberin 2-3 "ilgili rehber" bağlantısı.
          Başlık `getGuideBySlug` üzerinden okunuyor, elle kopyalanmıyor —
          bkz. `guides.ts`teki `related` alanı yorumu. */}
      {guide.related.length > 0 && (
        <section className="mt-10 border-t border-stone-200 pt-8">
          <h2 className="font-heading text-subsection text-ink-950">
            {t("guides.detail.relatedTitle")}
          </h2>
          <ul className="mt-4 space-y-2">
            {guide.related.map((slug) => {
              const relatedGuide = getGuideBySlug(slug);
              if (!relatedGuide) return null;
              return (
                <li key={slug}>
                  <Link
                    href={`/guides/${slug}`}
                    className="font-medium text-ink-950 underline decoration-stone-400 underline-offset-4 hover:decoration-ink-950"
                  >
                    {t(relatedGuide.titleKey)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <p className="mt-8 text-helper leading-relaxed text-stone-500">
        {t("guides.disclaimer")}
      </p>

      <section className="mt-10 border-t border-stone-200 pt-10">
        <p className="max-w-lg text-body leading-relaxed text-stone-600">
          {t(guide.cta.noteKey)}
        </p>
        <Button variant="secondary" size="lg" asChild className="mt-6">
          <Link href={guide.cta.href}>{t(guide.cta.labelKey)}</Link>
        </Button>
      </section>

      <p className="mt-10 text-helper">
        <Link
          href="/guides"
          className="font-medium text-ink-950 underline decoration-stone-400 underline-offset-4 hover:decoration-ink-950"
        >
          {t("guides.detail.backToIndex")}
        </Link>
      </p>
    </Container>
  );
}

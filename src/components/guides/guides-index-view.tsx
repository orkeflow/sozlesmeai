import { useTranslations } from "next-intl";

import { Container } from "@/components/landing/container";
import { Link } from "@/i18n/navigation";
import { GUIDES } from "@/components/guides/guides";

/**
 * `/guides` — rehber indeksi.
 *
 * Kartlar `templates-section.tsx`in aksine GERÇEK BAĞLANTI: rehber
 * sayfalarının arkasında oturum yok, `/templates/[id]`in tersine misafire
 * kırık bir vaat oluşturmazlar. Kırmızı YOK — beş kartın hepsi aynı anda
 * kırmızı olsaydı design.md §1'in "aynı anda tek kırmızı" kuralını beş kat
 * ihlal ederdi; kart tamamı zaten tıklanabilir, ayrı bir "devamını oku"
 * rengine gerek yok.
 */
export function GuidesIndexView() {
  const t = useTranslations();

  return (
    <Container className="py-16 sm:py-20">
      <header className="max-w-[720px]">
        <h1 className="font-heading text-page-title text-ink-950">
          {t("guides.index.title")}
        </h1>
        <p className="mt-4 max-w-[68ch] text-body leading-relaxed text-stone-600">
          {t("guides.index.intro")}
        </p>
      </header>

      <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {GUIDES.map((guide) => (
          <li key={guide.slug}>
            <Link
              href={`/guides/${guide.slug}`}
              className="block h-full rounded-[var(--radius)] border border-stone-200 bg-paper-100 p-6 transition-colors hover:border-ink-900"
            >
              <h2 className="text-card-title text-ink-950">{t(guide.titleKey)}</h2>
              <p className="mt-2 text-body leading-relaxed text-stone-600">
                {t(guide.teaserKey)}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </Container>
  );
}

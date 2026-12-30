import { useTranslations } from "next-intl";
import { FileQuestion, GitCompareArrows, SearchX } from "lucide-react";

import { Container } from "@/components/landing/container";
import { SectionHeading } from "@/components/landing/section-heading";

/**
 * `critical` yalnızca TEK kartta true: design.md §6.3 kırmızıyı "kritik vurgu"
 * için ister, §3 ise kırmızının dekorasyon olmasını yasaklar. Üç kartın
 * üçünde de kırmızı çizgi olsaydı çizgi bir işaret değil, süs olurdu.
 * Riski taşıyan madde (gözden kaçan hükümler) işaretlendi.
 */
const ITEMS = [
  { key: "blank", Icon: FileQuestion, critical: false },
  { key: "missing", Icon: SearchX, critical: true },
  { key: "versions", Icon: GitCompareArrows, critical: false },
] as const;

/**
 * design.md §6.3 — paper-50 zemin, ink-950 başlık, stone-600 metin,
 * ink-800 ikonlar, kritik vurgu ince brand-red-600 çizgi.
 */
export function ProblemSection() {
  const t = useTranslations("problem");

  return (
    <section id="product" className="bg-paper-50 py-14 sm:py-28">
      <Container>
        <SectionHeading title={t("title")} description={t("description")} />

        <div className="mt-10 grid gap-8 sm:mt-14 sm:gap-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-12">
          {ITEMS.map(({ key, Icon, critical }) => (
            <div
              key={key}
              className="relative flex gap-4 border-t border-stone-200 pt-6 sm:block"
            >
              {/* Kritik vurgu: üst kenarlığın üstüne oturan ince kırmızı çizgi
                  (dekorasyon değil, işaret). */}
              {critical ? (
                <div
                  className="absolute -top-px left-0 h-0.5 w-10 bg-brand-red-600"
                  aria-hidden="true"
                />
              ) : null}
              <Icon className="size-6 shrink-0 text-ink-800" aria-hidden="true" />
              <div>
                <h3 className="text-card-title text-ink-950 sm:mt-4">
                  {t(`items.${key}.title`)}
                </h3>
                <p className="mt-2 text-stone-600">{t(`items.${key}.body`)}</p>
              </div>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}

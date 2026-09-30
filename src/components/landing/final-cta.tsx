import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/landing/container";
import { SectionHeading } from "@/components/landing/section-heading";
import { Link } from "@/i18n/navigation";

/**
 * design.md §6.10 — brand-red-700 zemin, paper-50 başlık,
 * cta-muted açıklama, paper-50 zeminli / ink-950 metinli CTA.
 *
 * Başlık `SectionHeading`'in `tone="onBrand"` dalını kullanır. Burada eskiden
 * o bileşenin h2 sınıf dizesinin elle kopyalanmış bir ikizi duruyordu;
 * ölçek tek yerde kalsın diye kaldırıldı.
 */
export function FinalCta() {
  const t = useTranslations("finalCta");

  return (
    <section id="final-cta" className="bg-brand-red-700 py-20 sm:py-24">
      <Container>
        <SectionHeading
          title={t("title")}
          description={t("description")}
          align="center"
          tone="onBrand"
        />

        <div className="mt-9 text-center">
          <Button size="lg" variant="inverse" asChild>
            <Link href="/signup">{t("cta")}</Link>
          </Button>
          <p className="mt-5 text-helper text-cta-muted">{t("note")}</p>
        </div>
      </Container>
    </section>
  );
}

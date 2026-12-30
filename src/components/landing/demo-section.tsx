import { useLocale, useTranslations } from "next-intl";

import { Container } from "@/components/landing/container";
import { DemoWorkbench } from "@/components/landing/demo/demo-workbench";
import { SectionHeading } from "@/components/landing/section-heading";
import type { AppLocale } from "@/i18n/routing";

/**
 * design.md §6.5 — örnek sözleşmeler. paper-100 zemin, paper-50 tezgâh,
 * stone-200 kenarlık; komşusu §6.6 (Hazır Şablonlar) paper-50 zeminli olduğu
 * için iki bölüm tek blok gibi görünmez.
 *
 * Ziyaretçi oturum açmadan ürünün çıktısını, gerçek bir A4 belgeyi görür.
 * Soru sorulmaz, form doldurulmaz. Bölümde kırmızı YOK; kayıt çağrısı
 * `secondary`. Filigran ve `note` belgenin örnek olduğunu birlikte söyler.
 */
export function DemoSection() {
  const t = useTranslations("demo");
  // `[locale]/layout.tsx` `hasLocale` ile zaten doğruluyor; landing yalnızca
  // o segmentin altında çiziliyor (locale-switcher.tsx'teki daraltmanın aynısı).
  const locale = useLocale() as AppLocale;

  return (
    // `scroll-mt-16`: rehberler buraya `#demo` ile iner; sabit başlık 64 px.
    <section id="demo" className="scroll-mt-16 bg-paper-100 py-14 sm:py-28">
      <Container>
        <SectionHeading title={t("title")} description={t("description")} />

        <div className="mt-10 sm:mt-12">
          <DemoWorkbench locale={locale} />
        </div>

        <p className="mt-4 max-w-2xl text-helper leading-relaxed text-stone-600">{t("note")}</p>
      </Container>
    </section>
  );
}

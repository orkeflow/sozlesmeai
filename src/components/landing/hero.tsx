import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/landing/container";
import { HeroVideo } from "@/components/landing/hero-video";
import { Link } from "@/i18n/navigation";

/**
 * design.md §6.2 — ink-950 zemin, paper-50 başlık, stone-400 açıklama,
 * brand-red-500 vurgulu ifade, brand-red-600 birincil CTA.
 *
 * Başlığın üstünde etiket (eyebrow) YOK: all-caps bir kicker başlığın kendi
 * ağırlığını taşımasını engelliyor, 390px'te iki satıra sarıyordu ve buradaki
 * metni ("belge yönetimi") üründe karşılığı olandan geniş bir iddiaydı.
 *
 * CTA'lar sayfa içi çapa DEĞİL: birincil buton `/signup`'a gider. Eskiden
 * hero → #final-cta → #product şeklinde kapalı bir döngüydü, yani sayfanın
 * iki kırmızı butonu da kayıt ekranına hiç ulaşmıyordu.
 */
export function Hero() {
  const t = useTranslations("hero");

  return (
    <section className="bg-ink-950 pb-16 pt-14 sm:pb-24 sm:pt-20">
      <Container className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] lg:gap-16">
        {/* `data-enter`: sayfanın tek orkestre edilmiş giriş anı (globals.css). */}
        <div data-enter>
          <h1 className="font-heading text-[2.5rem] font-bold leading-[1.08] tracking-tight text-paper-50 sm:text-[3.25rem] lg:text-hero">
            {t("titleLead")}{" "}
            <span className="text-brand-red-500">{t("titleHighlight")}</span>{" "}
            {t("titleTail")}
          </h1>

          <p className="mt-6 max-w-xl text-stone-400">{t("description")}</p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            {/* Ekranın tek birincil aksiyonu (design.md §5). */}
            <Button size="lg" asChild>
              <Link href="/signup">{t("primaryCta")}</Link>
            </Button>
            <Button size="lg" variant="onDark" asChild>
              <a href="#how-it-works">{t("secondaryCta")}</a>
            </Button>
          </div>

          <p className="mt-4 text-sm text-stone-400">{t("paymentNote")}</p>
        </div>

        <HeroVideo />
      </Container>
    </section>
  );
}

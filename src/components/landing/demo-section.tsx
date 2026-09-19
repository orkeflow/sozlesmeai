import { useLocale, useTranslations } from "next-intl";

import { Container } from "@/components/landing/container";
import { DemoWorkbench } from "@/components/landing/demo/demo-workbench";
import { SectionHeading } from "@/components/landing/section-heading";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

/**
 * design.md §6.5 — canlı deneme. paper-100 zemin, paper-50 tezgâh, stone-200
 * kenarlık; komşusu §6.6 (Hazır Şablonlar) paper-50 zeminli olduğu için iki
 * bölüm tek blok gibi görünmez.
 *
 * Bölümün varlık sebebi: landing ürünü ANLATIYOR ama hiçbir yerinde
 * GÖSTERMİYORDU — hero paneli statik bir maket, şablon kartları bilerek link
 * değil. Ziyaretçi burada oturum açmadan gerçek bir A4 belge üretir.
 *
 * Aynı görüntüde TEK kırmızı var ve o da YZ panelindeki "Taslağı oluştur"
 * (design.md §3): aşağıdaki kayıt çağrısı bilerek `secondary`. Çıktının
 * arkasındaki filigran ve buradaki `note` metni birlikte, demonun temsilî
 * olduğunu iki ayrı kanaldan söylüyor.
 */
export function DemoSection() {
  const t = useTranslations("demo");
  // `[locale]/layout.tsx` `hasLocale` ile zaten doğruluyor; landing yalnızca
  // o segmentin altında çiziliyor (locale-switcher.tsx'teki daraltmanın aynısı).
  const locale = useLocale() as AppLocale;

  return (
    <section id="demo" className="bg-paper-100 py-20 sm:py-28">
      <Container>
        <SectionHeading title={t("title")} description={t("description")} />
        <p className="mt-4 max-w-2xl text-helper leading-relaxed text-stone-600">{t("note")}</p>

        <div className="mt-12">
          <DemoWorkbench locale={locale} />
        </div>

        <div className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
          <Button variant="secondary" size="lg" asChild>
            <Link href="/signup">{t("result.cta")}</Link>
          </Button>
          <p className="max-w-xl text-helper leading-relaxed text-stone-600">
            {t("result.disclaimer")}
          </p>
        </div>
      </Container>
    </section>
  );
}

import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";

import { Container } from "@/components/landing/container";
import { subscriptionPriced } from "@/lib/billing/price";
import { Link } from "@/i18n/navigation";
import { SectionHeading } from "@/components/landing/section-heading";

/**
 * DIŞA AÇIK, çünkü `FAQPage` şeması (src/components/seo/structured-data.tsx)
 * aynı listeyi okuyor. İki kopya, ekranda görünen SSS ile arama motoruna
 * verilen SSS'nin sessizce ayrışması demekti — `FAQPage` şemasında ekranda
 * olmayan bir soru göstermek Google'ın yapısal veri politikasına da aykırı.
 */
export const FAQ_ITEMS = [
  "definition",
  "types",
  "withAi",
  "preparation",
  "process",
  "demo",
  "signature",
  "payment",
] as const;

/**
 * Cevabın anahtarı. `payment` cevabı abonelik fiyatı yokken aboneliği anmaz
 * (sahibin kararı 2026-10-15: satılmayan ürün anılmaz). Ekran ve `FAQPage`
 * şeması bunu birlikte okur — ikisi ayrışmasın.
 */
export function faqAnswerKey(key: (typeof FAQ_ITEMS)[number]) {
  return key === "payment" && !subscriptionPriced()
    ? ("items.payment.answerRightsOnly" as const)
    : (`items.${key}.answer` as const);
}

/**
 * SSS — navbar'da "SSS" bağlantısı olduğu için eklendi (design.md §6'da
 * ayrı bir bölüm olarak sayılmıyor, ancak §6.1'deki menü ona işaret ediyor).
 *
 * `details/summary` kullanılıyor: JavaScript olmadan da açılır ve klavye ile
 * erişilebilir. design.md §5 gereği border tabanlı, gölgesiz. Zemin paper-100:
 * bir önceki bölüm (fiyat, §6.8) paper-50.
 */
export function FaqSection() {
  const t = useTranslations("faq");

  return (
    <section id="faq" className="bg-paper-100 py-14 sm:py-28">
      <Container>
        <SectionHeading title={t("title")} />

        <div className="mt-10 max-w-3xl sm:mt-14 divide-y divide-stone-200 border-y border-stone-200">
          {FAQ_ITEMS.map((key) => (
            <details key={key} className="group py-5">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-card-title text-ink-950 marker:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red-600">
                {t(`items.${key}.question`)}
                <Plus
                  className="mt-0.5 size-5 shrink-0 text-stone-400 transition-transform group-open:rotate-45"
                  aria-hidden="true"
                />
              </summary>
              {/*
                `data-disclosure`: açılışta kısa bir yerleşme (globals.css).
                Cevaplar `t.rich`: `<link>` rehber dizinine gider (bugün yalnızca
                `preparation` taşıyor). `FAQPage` şeması aynı cevabı `t.markup`
                ile etiketsiz düz metin olarak okur.
              */}
              <p data-disclosure className="mt-3 max-w-2xl text-stone-600">
                {t.rich(faqAnswerKey(key), {
                  link: (chunks) => (
                    <Link href="/guides" className="font-medium text-ink-950 underline underline-offset-2 hover:text-brand-red-700">
                      {chunks}
                    </Link>
                  ),
                })}
              </p>
            </details>
          ))}
        </div>
      </Container>
    </section>
  );
}

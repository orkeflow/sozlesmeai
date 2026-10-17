import { useTranslations } from "next-intl";
import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/landing/container";
import { PricingRightsCard } from "@/components/landing/pricing-rights-card";
import {
  PRICE_SUBSCRIPTION_FIRST_MONTH_TRY,
  PRICE_SUBSCRIPTION_MONTHLY_TRY,
  formatTry,
  subscriptionPriced,
} from "@/lib/billing/price";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { SectionHeading } from "@/components/landing/section-heading";

/**
 * design.md §6.8 — SÖZLEŞME HAKKI + AYLIK SINIRSIZ (2026-10-14, Txt.md).
 *
 * Tarihçe: üç paket kartı → "kullandıkça öde" tek kartı (20260910120000) →
 * AI/şablon ikili kartı (2026-09-15) → tek kart "belge başına" (2026-09-20) →
 * bugün: adetli sözleşme hakkı kartı + Aylık Sınırsız kartı. Abonelik kartı
 * yalnızca fiyatı ve açılış hazırlığı tamamlandığında çizilir
 * (`subscriptionPriced`); o zamana kadar tek kart ortalı durur.
 *
 * Fiyatlar KDV dahil ve yalnızca `src/lib/billing/price.ts`ten. ÜSTÜ ÇİZİLİ
 * "ESKİ FİYAT" YOK (Ticari Reklam Yön. m. 14/3; sahibin kararı 2026-10-14).
 * "En avantajlı" gibi karşılaştırmalı bir iddia yok: tek sözleşme isteyen
 * için doğru değil — kart kime uygun olduğunu söyler.
 *
 * KIRMIZI DİSİPLİNİ (design.md §3/§5): bölümün TEK kırmızı eylemi hak
 * kartının "N Sözleşme Satın Al" düğmesi; abonelik düğmesi ikincil, kartların
 * altındaki "ücretsiz başla" bağlantısı hayalet.
 *
 * Abonelik fiyatı yokken bölüm açıklaması ve alttaki not da aboneliği anmaz
 * (`*RightsOnly` anahtarları — satılmayan ürün reklamda geçmesin; sahibin
 * kararı 2026-10-15). Açılış hazırlığı tamamlanınca tam metin geri döner.
 *
 * `FEATURE_KEYS` kısa ("f1") değil TAM yol tutar: `.map` içinde şablon
 * literaliyle kurulan yollar tip düzeyinde çapraz çarpıma dönüşüp var olmayan
 * anahtarlar üretiyordu.
 */
const SUBSCRIPTION_FEATURE_KEYS = [
  "subscription.features.f1",
  "subscription.features.f2",
  "subscription.features.f3",
] as const;

export function PricingSection() {
  const t = useTranslations("pricing");
  const monthly = subscriptionPriced() ? PRICE_SUBSCRIPTION_MONTHLY_TRY : null;
  const firstMonth = PRICE_SUBSCRIPTION_FIRST_MONTH_TRY;

  return (
    <section id="pricing" className="bg-paper-50 py-20 sm:py-28">
      <Container>
        <SectionHeading
          title={t("title")}
          description={t(monthly === null ? "descriptionRightsOnly" : "description")}
          align="center"
        />

        <div
          className={cn(
            "mx-auto mt-14 grid gap-6",
            monthly === null ? "max-w-sm" : "max-w-3xl md:grid-cols-2",
          )}
        >
          <PricingRightsCard />

          {monthly !== null && (
            <div className="flex flex-col rounded-2xl border border-stone-200 bg-paper-50 p-7">
              <h3 className="text-card-title text-ink-950">{t("subscription.name")}</h3>
              <p className="mt-1 text-helper text-stone-600">{t("subscription.audience")}</p>

              <p
                className="mt-5 font-heading text-[2rem] font-bold leading-none tracking-tight text-ink-950"
                data-numeric
              >
                {t("subscription.price", { price: formatTry(monthly) })}
                <span className="ml-1.5 text-helper font-normal text-stone-600">{t("subscription.unit")}</span>
              </p>
              {firstMonth !== null && (
                <p className="mt-3 text-helper leading-relaxed text-stone-800" data-numeric>
                  {t("subscription.intro", { first: formatTry(firstMonth), monthly: formatTry(monthly) })}
                </p>
              )}
              {/* Adil kullanım satırı adın/fiyatın HEMEN altında, dipnotta değil
                  (/lawyer hak-ve-abonelik §4.1, R4; Reklam Yön. 7/5). */}
              <p className="mt-3 text-helper leading-relaxed text-stone-800">{t("subscription.fairUse")}</p>
              <p className="mt-3 text-helper leading-relaxed text-stone-600">{t("subscription.tagline")}</p>

              <ul className="mt-7 grow space-y-3">
                {SUBSCRIPTION_FEATURE_KEYS.map((featureKey) => (
                  <li key={featureKey} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-state-success" aria-hidden="true" />
                    <span className="text-helper leading-relaxed text-stone-800">{t(featureKey)}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-7">
                <Button asChild variant="secondary" className="w-full">
                  <Link href={{ pathname: "/billing", hash: "subscription" }}>{t("subscription.cta")}</Link>
                </Button>
              </div>
            </div>
          )}
        </div>

        <p className="mx-auto mt-6 max-w-2xl text-center text-helper leading-relaxed text-stone-600">
          {t.rich(monthly === null ? "paymentNoteRightsOnly" : "paymentNote", {
            link: (chunks) => (
              <Link href="/refunds" className="font-medium text-ink-950 underline underline-offset-2 hover:text-brand-red-700">
                {chunks}
              </Link>
            ),
          })}
        </p>

        <div className="mt-6 flex flex-col items-center">
          <Button asChild variant="ghost">
            <Link href="/signup">{t("freeStart")}</Link>
          </Button>
        </div>
      </Container>
    </section>
  );
}

import { useTranslations } from "next-intl";
import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/landing/container";
import { DOCUMENT_PACKS, PRICE_PDF_TRY, formatTry, perDocumentTry } from "@/lib/billing/price";
import { Link } from "@/i18n/navigation";
import { SectionHeading } from "@/components/landing/section-heading";
import { cn } from "@/lib/utils";

/**
 * design.md §6.8 — ÜÇ KART (belge paketleri, 2026-10-14).
 *
 * Tarihçe: üç paket kartı → "kullandıkça öde" tek kartı (20260910120000) →
 * AI/şablon ikili kartı (2026-09-15) → tek kart (2026-09-20) → bugün: Tek
 * belge + iki belge paketi. Eski paketlere dönüş DEĞİL: soyut birim yok
 * ("kredi" kelimesi hiçbir yerde geçmez), bir belge = bir sözleşmenin ilk
 * PDF'i, taslak/düzenleme/yapay zekâ yine ücretsiz.
 *
 * KIRMIZI DİSİPLİNİ (design.md §3/§5): kartlarda düğme yok — paket Ayarlar'dan,
 * tek belge PDF ekranından alınır. Bölümün tek kırmızı CTA'sı kartların ALTINDA.
 * Orta kart (Başlangıç) `border-ink-950` ile ayrışır; "en çok tercih edilen"
 * rozeti yok (bilinmeyen bir şeyi iddia etmez).
 *
 * Rakamlar yalnızca `src/lib/billing/price.ts`ten (TRY, KDV dahil); mesajlara
 * `formatTry` ile biçimlenmiş dize gider ("1.270").
 *
 * `FEATURE_KEYS` kısa ("f1") değil TAM yol tutar: `.map` içinde şablon
 * literaliyle kurulan yollar tip düzeyinde çapraz çarpıma dönüşüp var olmayan
 * anahtarlar üretiyordu. Kart anahtarları da aynı nedenle tam yol.
 */
const FEATURE_KEYS = [
  "features.f1",
  "features.f2",
  "features.f3",
  "features.f4",
] as const;

const PACK_NAME_KEYS = {
  starter: "tiers.starter.name",
  pro: "tiers.pro.name",
} as const;

export function PricingSection() {
  const t = useTranslations("pricing");

  const tiers = [
    {
      id: "single",
      name: t("tiers.single.name"),
      price: formatTry(PRICE_PDF_TRY),
      documents: 1,
      perDocument: null,
      note: t("tiers.single.note"),
      featured: false,
    },
    ...DOCUMENT_PACKS.map((pack) => ({
      id: pack.code,
      name: t(PACK_NAME_KEYS[pack.code]),
      price: formatTry(pack.priceTry),
      documents: pack.documents,
      perDocument: formatTry(perDocumentTry(pack)),
      note: null,
      featured: pack.code === "starter",
    })),
  ];

  return (
    <section id="pricing" className="bg-paper-50 py-20 sm:py-28">
      <Container>
        {/*
          Başlık ortalı: kartlar `mx-auto max-w-3xl` ile ortada duruyor
          (design.md §6.8 "ortalı, ~48rem").
        */}
        <SectionHeading
          title={t("title")}
          description={t("description")}
          align="center"
        />

        <div className="mx-auto mt-14 max-w-3xl">
          <ul className="grid gap-4 sm:grid-cols-3">
            {tiers.map((tier) => (
              <li
                key={tier.id}
                className={cn(
                  "flex flex-col rounded-xl border bg-paper-50 p-6",
                  tier.featured ? "border-ink-950" : "border-stone-200",
                )}
              >
                <h3 className="text-card-title text-ink-950">{tier.name}</h3>
                <p
                  className="mt-4 font-heading text-[2rem] font-bold leading-none tracking-tight text-ink-950"
                  data-numeric
                >
                  {t("price", { price: tier.price })}
                </p>
                <p className="mt-3 text-helper text-stone-800" data-numeric>
                  {t("documents", { count: tier.documents })}
                </p>
                {/* Tek belgede "belge başına 299 ₺" bir şey söylemez; yerine ne
                    zaman ödendiği yazar. */}
                <p className="mt-1 text-helper text-stone-600" data-numeric>
                  {tier.perDocument !== null ? t("perDocumentLine", { price: tier.perDocument }) : tier.note}
                </p>
              </li>
            ))}
          </ul>

          <p className="mt-4 text-center text-helper leading-relaxed text-stone-600">
            {t("vatNote")} {t("commonLine")}
          </p>

          <ul className="mx-auto mt-8 grid max-w-xl gap-3 sm:grid-cols-2">
            {FEATURE_KEYS.map((featureKey) => (
              <li key={featureKey} className="flex items-start gap-2.5">
                <Check className="mt-0.5 size-4 shrink-0 text-state-success" aria-hidden="true" />
                <span className="text-helper leading-relaxed text-stone-800">{t(featureKey)}</span>
              </li>
            ))}
          </ul>

          <p className="mt-8 text-center text-helper leading-relaxed text-stone-600">
            {t.rich("paymentNote", {
              link: (chunks) => (
                <Link href="/refunds" className="font-medium text-ink-950 underline underline-offset-2 hover:text-brand-red-700">
                  {chunks}
                </Link>
              ),
            })}
          </p>
        </div>

        {/* Bölümün TEK kırmızı eylemi. */}
        <div className="mt-8 flex flex-col items-center">
          <Button asChild>
            <Link href="/signup">{t("cta")}</Link>
          </Button>
        </div>
      </Container>
    </section>
  );
}

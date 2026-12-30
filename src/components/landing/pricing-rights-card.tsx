"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { RightsQuantityPicker } from "@/components/billing/rights-quantity-picker";
import { PRICE_PDF_TRY, formatTry } from "@/lib/billing/price";

const FEATURE_KEYS = [
  "rights.features.f1",
  "rights.features.f2",
  "rights.features.f3",
  "rights.features.f4",
] as const;

/**
 * design.md §6.8 — "Sözleşme hakkı" kartı (2026-10-14). Adet seçici ve canlı
 * toplam istemcide; satın alma /billing'de olur (oturum + onay kutusu orada):
 * düğme `/billing?qty=N`e gider, giriş yapılmamışsa auth yönlendirmesi
 * kullanıcıyı geri getirir.
 *
 * Bölümün TEK kırmızı eylemi bu kartın düğmesi (design.md §3/§5); abonelik
 * kartının düğmesi ikincil.
 */
export function PricingRightsCard() {
  const t = useTranslations("pricing");
  const [quantity, setQuantity] = React.useState<number | null>(1);

  return (
    <div className="flex flex-col rounded-2xl border border-ink-950 bg-paper-50 p-7">
      <h3 className="text-card-title text-ink-950">{t("rights.name")}</h3>

      <p
        className="mt-5 font-heading text-[2rem] font-bold leading-none tracking-tight text-ink-950"
        data-numeric
      >
        {t("rights.price", { price: formatTry(PRICE_PDF_TRY) })}
        <span className="ml-1.5 text-helper font-normal tracking-normal text-stone-600">{t("rights.unit")}</span>
      </p>
      <p className="mt-3 text-helper leading-relaxed text-stone-600">{t("rights.tagline")}</p>

      <RightsQuantityPicker id="pricing-rights-quantity" value={quantity} onChange={setQuantity} className="mt-6" />

      <ul className="mt-6 grow space-y-3">
        {FEATURE_KEYS.map((featureKey) => (
          <li key={featureKey} className="flex items-start gap-2.5">
            <Check className="mt-0.5 size-4 shrink-0 text-state-success" aria-hidden="true" />
            <span className="text-helper leading-relaxed text-stone-800">{t(featureKey)}</span>
          </li>
        ))}
      </ul>

      <div className="mt-7">
        {quantity === null ? (
          <Button disabled className="w-full">
            {t("rights.cta", { count: 1 })}
          </Button>
        ) : (
          <Button asChild className="w-full">
            <Link href={{ pathname: "/billing", query: { qty: String(quantity) } }}>
              {t("rights.cta", { count: quantity })}
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}

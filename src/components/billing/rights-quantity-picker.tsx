"use client";

import * as React from "react";
import { useTranslations } from "next-intl";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  RIGHTS_MAX_PER_ORDER,
  RIGHTS_QUICK_PICKS,
  formatTry,
  normalizeRightsQuantity,
  rightsTotalTry,
} from "@/lib/billing/price";

/**
 * Sözleşme hakkı adet seçici (Txt.md 2026-10-14): hızlı seçim düğmeleri
 * (1/5/10/20) ya da elle adet; toplam anında hesaplanır.
 *
 * Kontrollü: `value` geçerli bir adet ya da (elle girilen değer geçersizken)
 * `null`. Toplam her zaman KDV dahil ve `PRICE_PDF_TRY`den (src/lib/billing/
 * price.ts) — üstü çizili "eski fiyat" yok (sahibin kararı 2026-10-14).
 *
 * Hızlı seçim düğmeleri birer `aria-pressed` geçişidir, eylem değil: kırmızı
 * değil, ekranın birincil eylemi "Satın al" düğmesidir (design.md §3).
 */
export function RightsQuantityPicker({
  id,
  value,
  onChange,
  className,
}: {
  id: string;
  value: number | null;
  onChange: (quantity: number | null) => void;
  className?: string;
}) {
  const t = useTranslations("billing.picker");
  const [draft, setDraft] = React.useState(value === null ? "" : String(value));

  // Dışarıdan gelen değişiklik metin kutusuna yansısın — effect'te değil,
  // render sırasında önceki değerle karşılaştırarak (react.dev "Adjusting some
  // state when a prop changes"). Yalnızca `value` değişince bakılır: kullanıcı
  // yazarken ("1" → "10" arası) kutu ezilmez.
  const [prevValue, setPrevValue] = React.useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    if (value !== null && normalizeRightsQuantity(draft) !== value) setDraft(String(value));
  }

  const invalid = value === null;
  const hintId = `${id}-hint`;

  return (
    <div className={cn("space-y-3", className)}>
      <div role="group" aria-label={t("quickLabel")} className="flex flex-wrap gap-2">
        {RIGHTS_QUICK_PICKS.map((count) => {
          const pressed = value === count;
          return (
            <button
              key={count}
              type="button"
              aria-pressed={pressed}
              onClick={() => {
                setDraft(String(count));
                onChange(count);
              }}
              className={cn(
                "h-9 min-w-12 rounded-[var(--radius)] border px-3 text-button font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand-red-600 focus-visible:ring-offset-2 focus-visible:ring-offset-paper-50",
                pressed
                  ? "border-ink-950 bg-ink-950 text-paper-50"
                  : "border-stone-400 bg-transparent text-ink-900 hover:bg-paper-100",
              )}
              data-numeric
            >
              {count}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-3">
        <label htmlFor={id} className="text-helper font-medium text-stone-800">
          {t("quantityLabel")}
        </label>
        <Input
          id={id}
          type="number"
          inputMode="numeric"
          min={1}
          max={RIGHTS_MAX_PER_ORDER}
          step={1}
          value={draft}
          aria-invalid={invalid || undefined}
          aria-describedby={hintId}
          onChange={(event) => {
            setDraft(event.target.value);
            onChange(normalizeRightsQuantity(event.target.value));
          }}
          className="w-24"
          data-numeric
        />
      </div>

      <p id={hintId} aria-live="polite" className={cn("text-helper", invalid ? "text-state-error" : "text-stone-800")}>
        {invalid ? (
          t("invalid", { max: RIGHTS_MAX_PER_ORDER })
        ) : (
          <span data-numeric>{t("total", { count: value, total: formatTry(rightsTotalTry(value)) })}</span>
        )}
      </p>
    </div>
  );
}

"use client";

import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { InterviewMessageKey } from "@/lib/contracts/interview";

/**
 * design.md §8 sağ paneli, görüşme sırasındaki hâli. Taslak henüz yok, ama
 * ekran boş bırakılmıyor: "kullanıcı boş bir sayfayla baş başa kalmaz"
 * (design.md §13) ilkesinin görüşme aşamasındaki karşılığı.
 *
 * `ui/progress.tsx`in İLK ekran tüketicisi — primitif aylık kontenjan
 * kavramıyla birlikte sahipsiz kalmıştı (CLAUDE.md "Açık maddeler").
 *
 * TEK BİRİNCİL AKSİYON (design.md §5): görüşme sürerken birincil eylem sol
 * paneldeki cevap gönderme; hazır olunduğunda "Taslağı oluştur" devralıyor ve
 * sol paneldeki soru kutusu kayboluyor. İkisi aynı anda kırmızı olmuyor.
 */

export type ReadinessField = { id: string; labelKey: string };

function fieldLabel(t: ReturnType<typeof useTranslations<"dashboard.interview">>, field: ReadinessField): string {
  // Model registry'nin tanımadığı bir alan kimliği üretebilir; o zaman ham
  // kimliğe düşülür (src/lib/credits/reasons.ts'teki isKnownReason ile aynı
  // gerekçe: izin listesi asla eksiksiz olamaz).
  if (!field.labelKey) return field.id;
  return t(field.labelKey as InterviewMessageKey);
}

function InterviewProgress({
  score,
  requiredComplete,
  blockers,
  warnings,
  facts,
  capped,
  generating,
  draftError,
  canEdit,
  onGenerateDraft,
}: {
  score: number;
  requiredComplete: boolean;
  blockers: ReadinessField[];
  warnings: ReadinessField[];
  facts: { id: string; label: string; value: string }[];
  capped: boolean;
  generating: boolean;
  draftError: boolean;
  canEdit: boolean;
  onGenerateDraft: () => void;
}) {
  const t = useTranslations("dashboard.interview");
  const percent = Math.round(score * 100);

  return (
    <div className="flex h-full w-full flex-col overflow-y-auto bg-paper-100 p-5">
      <div>
        <div className="flex items-baseline justify-between">
          <h2 className="text-section-title font-heading text-ink-950">{t("readinessTitle")}</h2>
          <span className="text-body font-medium text-ink-900" data-numeric>
            {t("readinessValue", { score: percent })}
          </span>
        </div>
        <Progress
          value={percent}
          className="mt-2"
          indicatorClassName={requiredComplete ? "bg-state-success" : "bg-ink-800"}
        />
      </div>

      {capped && !requiredComplete && (
        <div className="mt-4 rounded-[var(--radius)] bg-state-warning-surface px-3.5 py-3">
          <p className="text-body font-medium text-state-warning-text">{t("cappedTitle")}</p>
          <p className="mt-1 text-helper text-state-warning-text">{t("cappedBody")}</p>
        </div>
      )}

      {blockers.length > 0 ? (
        <div className="mt-4">
          <h3 className="text-helper font-medium text-ink-900">{t("blockersTitle")}</h3>
          <ul className="mt-1.5 space-y-1">
            {blockers.map((f) => (
              <li
                key={f.id}
                className="rounded-[var(--radius)] bg-state-warning-surface px-3 py-1.5 text-helper text-state-warning-text"
              >
                {fieldLabel(t, f)}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="mt-4 text-helper text-stone-600">{t("noBlockers")}</p>
      )}

      {warnings.length > 0 && (
        <div className="mt-4">
          <h3 className="text-helper font-medium text-ink-900">{t("warningsTitle")}</h3>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {warnings.map((f) => (
              <li
                key={f.id}
                className="rounded-[var(--radius)] border border-stone-200 bg-paper-50 px-2.5 py-1 text-helper text-stone-600"
              >
                {fieldLabel(t, f)}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-5">
        <h3 className="text-helper font-medium text-ink-900">{t("collectedTitle")}</h3>
        {facts.length === 0 ? (
          <p className="mt-1.5 text-helper text-stone-600">{t("collectedEmpty")}</p>
        ) : (
          <dl className="mt-1.5 space-y-1.5">
            {facts.map((f) => (
              <div key={f.id} className="rounded-[var(--radius)] border border-stone-200 bg-paper-50 px-3 py-2">
                <dt className="text-helper text-stone-600">{f.label}</dt>
                <dd className="mt-0.5 text-body text-stone-800">{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      <div className="mt-auto pt-5">
        {requiredComplete && <p className="mb-2 text-body text-ink-900">{t("readyTitle")}</p>}
        {draftError && <p className="mb-2 text-helper text-state-error">{t("errors.draftFailed")}</p>}
        {(requiredComplete || capped) && (
          <Button
            className="w-full"
            disabled={!canEdit || generating}
            onClick={onGenerateDraft}
          >
            {generating ? t("generating") : t("generateDraft")}
          </Button>
        )}
        <p className="mt-3 text-helper text-stone-600">{t("disclaimer")}</p>
      </div>
    </div>
  );
}

export { InterviewProgress };

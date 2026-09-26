import { ArrowDownRight, ArrowUpRight } from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * /admin finans grubunun KPI kartı — `MetricCard`'ın (design.md §7.4 "açık
 * yüzey, güçlü tipografi, az dekorasyon") bir adım genişletilmiş hali: önceki
 * pencereye göre değişim rozeti, bir alt satır ve isteğe bağlı mini grafik.
 *
 * Renk kuralları (design.md §3, ekranda tek kırmızı):
 * - Rozet ASLA kırmızı olmaz. İyi yöndeki değişim `state-success`, kötü yöndeki
 *   nötr `stone-600` — bir kötüleşmeyi göstermek için alarm rengi gerekmiyor,
 *   ok yönü ve işaret yeterli. "İyi yön" karta göre değişir: gelir için artış,
 *   gider için azalış (`goodDirection`).
 * - Kırmızı yalnızca DEĞERİN kendisi negatifse (`negative`), ör. zarar.
 *
 * Sunucu bileşeni; hook yok, metinler çağırandan hazır gelir.
 */
function FinanceKpiCard({
  label,
  value,
  negative = false,
  delta,
  deltaLabel,
  goodDirection = "up",
  sub,
  bars,
  barsLabel,
}: {
  label: string;
  value: string;
  negative?: boolean;
  /** Önceki pencereye göre oran (0.12 = %12). `null`/yok = rozet çizilmez. */
  delta?: number | null;
  /** Rozetin yanındaki açıklama, ör. "önceki 30 güne göre". */
  deltaLabel?: string;
  goodDirection?: "up" | "down";
  sub?: string;
  /** Mini sütun grafiği değerleri, eskiden yeniye. */
  bars?: number[];
  /** Grafiğin ekran okuyucu açıklaması. */
  barsLabel?: string;
}) {
  const hasDelta = delta !== undefined && delta !== null && Number.isFinite(delta);
  const rising = hasDelta && delta > 0;
  const flat = hasDelta && Math.abs(delta) < 0.005;
  const good = hasDelta && !flat && (goodDirection === "up" ? rising : !rising);
  const max = Math.max(0, ...(bars ?? []));

  return (
    <Card className="flex flex-col gap-3 p-5">
      <p className="text-helper text-stone-600">{label}</p>

      <p
        className={cn("text-page-title font-heading text-ink-950", negative && "text-state-error")}
        data-numeric
      >
        {value}
      </p>

      {hasDelta && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-helper">
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium",
              good ? "bg-state-success-surface text-state-success-text" : "bg-paper-100 text-stone-600",
            )}
            data-numeric
          >
            {!flat && (rising ? <ArrowUpRight className="size-3.5" aria-hidden /> : <ArrowDownRight className="size-3.5" aria-hidden />)}
            {`${rising ? "+" : ""}${Math.round(delta * 100)}%`}
          </span>
          {deltaLabel && <span className="text-stone-600">{deltaLabel}</span>}
        </p>
      )}

      {sub && <p className="text-helper text-stone-600">{sub}</p>}

      {bars && bars.length > 0 && max > 0 && (
        <div className="mt-auto pt-1">
          {barsLabel && <p className="sr-only">{barsLabel}</p>}
          {/* credit-chart.tsx'teki gibi CSS sütunlar, kütüphane yok. Tek seri
              ve bilgi amaçlı: kırmızı değil ink — ekrandaki tek kırmızı zarar
              değerine ve sidebar'ın aktif öğesine ayrılmış. */}
          <div className="flex h-10 items-end gap-px" aria-hidden="true">
            {bars.map((v, i) => (
              <div
                key={i}
                className={cn("flex-1 rounded-t-[2px]", v > 0 ? "bg-ink-900" : "bg-stone-200")}
                style={{ height: v > 0 ? `${Math.max(8, (v / max) * 100)}%` : "2px" }}
              />
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}

export { FinanceKpiCard };

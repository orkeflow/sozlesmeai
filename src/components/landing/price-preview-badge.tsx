"use client";

import * as React from "react";

/**
 * Landing fiyat kartı: `/api/paddle/price-preview`'dan GERÇEK, Paddle
 * kaynaklı bir toplam. Yükleme sırasında ve başarısızlıkta "—" — asla sabit
 * "$6.49" etiketine düşmüyor (o etiket yalnızca yapısal veride ve TL yaklaşık
 * satırında kalıyor, bkz. pricing-section.tsx / structured-data.tsx).
 */
export function PricePreviewBadge() {
  const [formattedTotal, setFormattedTotal] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    fetch("/api/paddle/price-preview")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { formattedTotal?: string } | null) => {
        if (!cancelled) setFormattedTotal(data?.formattedTotal ?? null);
      })
      .catch(() => {
        if (!cancelled) setFormattedTotal(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return <>{formattedTotal ?? "—"}</>;
}

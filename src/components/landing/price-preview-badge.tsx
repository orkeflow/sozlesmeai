"use client";

import * as React from "react";

/**
 * Landing fiyat kartı: sunucuda `fallback` (`pricing.tier.price`, "$6.49") ile
 * render edilir; `/api/paddle/price-preview`'dan Paddle kaynaklı bir toplam
 * gelirse onunla değişir. Yükleme sırasında ve başarısızlıkta fallback kalır —
 * fiyat alanı HİÇBİR zaman boş ya da "—" görünmez (JS çalıştırmayan
 * tarayıcılar ve inceleyiciler de fiyatı görür).
 */
export function PricePreviewBadge({ fallback }: { fallback: string }) {
  const [formattedTotal, setFormattedTotal] = React.useState(fallback);

  React.useEffect(() => {
    let cancelled = false;
    fetch("/api/paddle/price-preview")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { formattedTotal?: string } | null) => {
        if (!cancelled && data?.formattedTotal) setFormattedTotal(data.formattedTotal);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return <>{formattedTotal}</>;
}

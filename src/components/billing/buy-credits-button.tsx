"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

/**
 * Kredi satın alma düğmesi (design.md §3 — `/settings`'in TEK birincil eylemi;
 * sayfadaki diğer iki düğme `secondary`).
 *
 * Akış kasıtlı olarak tek yönlü: burada yalnızca Creem'in barındırdığı ödeme
 * sayfasının adresi alınır ve oraya gidilir. Bakiye bu istekle DEĞİŞMEZ —
 * krediyi yazan tek yer `checkout.completed` webhook'u. Bu yüzden düğme
 * "kredi yüklendi" gibi bir başarı durumu göstermez; gösterseydi, ödeme
 * sayfasında vazgeçen kullanıcıya yalan söylemiş olurdu.
 */
export function BuyCreditsButton() {
  const t = useTranslations("dashboard.credits.topUp");
  const locale = useLocale();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<"forbidden" | "unavailable" | "generic" | null>(null);

  function start() {
    setError(null);
    startTransition(async () => {
      try {
        const response = await fetch("/api/credits/checkout", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ locale }),
        });

        if (!response.ok) {
          /* contract-workspace.tsx'teki "her hatayı tek boolean'a indirme"
             hatası burada tekrarlanmıyor: üç durumun üçü de kullanıcının
             yapabileceği farklı bir şeye karşılık geliyor — yetkisi yok,
             ödeme kapalı, ya da tekrar dene. */
          setError(
            response.status === 403 ? "forbidden" : response.status === 503 ? "unavailable" : "generic",
          );
          return;
        }

        const { url } = (await response.json()) as { url?: string };
        if (!url) {
          setError("generic");
          return;
        }

        window.location.href = url;
      } catch {
        setError("generic");
      }
    });
  }

  return (
    <div className="space-y-2">
      <Button type="button" onClick={start} disabled={pending}>
        {pending ? t("pending") : t("cta")}
      </Button>
      <p className="text-helper text-stone-600">{t("note")}</p>
      {error && <p className="text-helper text-state-error">{t(`errors.${error}`)}</p>}
    </div>
  );
}

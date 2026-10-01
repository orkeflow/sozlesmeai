"use client";

import { useLocale, useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { useTransition } from "react";

import { setLocaleAction } from "@/actions/locale";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { cn, cnType } from "@/lib/utils";

/**
 * Aynı sayfada kalarak dili değiştirir (design.md §6.1 navbar).
 * Koyu navbar üzerinde durduğu için `onDark` tonlarıyla çizildi.
 *
 * TEK ÇERÇEVELİ GRUP, KISA KOD. Eskiden iki ayrı düğme + bir `Languages`
 * ikonu vardı: aktif olan kutulu, pasif olan kutusuz görünüyordu ve tam dil
 * adları ("Türkçe" / "İngilizce") navbar'ın sağ kümesini şişiriyordu. Kodlar
 * (`TR` / `EN`) iki dilde de aynı olduğu için çeviriden değil `locale`den
 * türetilir; düğmenin erişilebilir adı hâlâ tam dil adıdır.
 */
export function LocaleSwitcher({ className }: { className?: string }) {
  const t = useTranslations("localeSwitcher");
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const [isPending, startTransition] = useTransition();

  function onSelect(next: AppLocale) {
    if (next === locale) return;
    startTransition(async () => {
      // Giriş yapmış kullanıcının seçimi profile yazılır (ziyaretçide no-op;
      // onun seçimini NEXT_LOCALE çerezi taşır). Önce kayıt, sonra geçiş:
      // geçiş sırasında açılan sayfa kaydı görsün.
      // Kayıt çağrısı ağda düşse bile dil değişimi durmaz.
      await setLocaleAction(next).catch(() => undefined);
      // `params`, dinamik segmentli rotalarda pathname'i yeniden kurmak için gerekir.
      router.replace(
        // @ts-expect-error -- pathname ve params tipleri rota bazlı daralır.
        { pathname, params },
        { locale: next },
      );
    });
  }

  return (
    <div
      className={cn(
        "flex items-center rounded-[calc(var(--radius)*0.6)] border border-stone-200/25 p-0.5",
        className,
      )}
      role="group"
      aria-label={t("label")}
    >
      {routing.locales.map((option) => {
        const isActive = option === locale;
        return (
          <button
            key={option}
            type="button"
            onClick={() => onSelect(option)}
            disabled={isPending}
            aria-current={isActive ? "true" : undefined}
            aria-label={t(option)}
            className={cnType(
              "text-helper",
              "rounded-[calc(var(--radius)*0.45)] px-2 py-0.5 font-medium uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red-600",
              isActive
                ? "bg-paper-50/12 text-paper-50"
                : "text-stone-400 hover:text-paper-50",
              isPending && "opacity-60",
            )}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}

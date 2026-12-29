import { useTranslations } from "next-intl";

import { LogoMark } from "@/components/brand/logo-mark";
import { cn } from "@/lib/utils";

/**
 * İşaret + wordmark kilidi. PUNTO ve MÜREKKEP rengi çağırandan gelir (kilit
 * kendi font-size'ını dayatmaz); yazı ağırlığı, harf aralığı ve bütün ölçüler
 * `em` ile burada sabit, böylece kilit hangi punto içine konursa oranları
 * korunur.
 *
 * Oranlar `scripts/export-brand-assets.mjs` → `LOCKUP` ile AYNI; biri değişirse
 * öteki de değişir (dosya varlıkları `npm run export:brand` ile yeniden basılır).
 * Inter Tight: cap yüksekliği 0.727em; `leading-none` kutuda cap üstü 0.137em,
 * taban çizgisi 0.864em'de.
 *
 *   slogansız: işaret 1.28em (≈ cap × 1.76), boşluk 0.32em, işaret cap
 *              yüksekliğine ortalanır — `items-center` bunu verir, çünkü cap
 *              ortası `leading-none` kutunun ortasına (0.50em) denk geliyor.
 *   sloganlı:  işaret ad cap üstünden slogan taban çizgisine uzanır
 *              (0.727 + 0.40 + 0.36 × 0.727 = 1.389em), boşluk 0.36em; slogan
 *              0.36em, Inter Tight 500, harf aralığı 0.05em.
 *
 * "AI" eki `brand-ai` (#DC2626) — yalnızca logo için açılmış token, design.md §2.
 *
 * Wordmark TEK kaynaktan (`nav.brand`) okunur; dize burada bölünür. Ad "AI"
 * ile bitmiyorsa bütün basılır. Slogan `nav.brandTagline`.
 */
const ACCENT = "AI";

export function BrandLockup({
  className,
  tagline = false,
  taglineClassName = "text-stone-400",
}: {
  className?: string;
  /** Sloganlı kilit (auth paneli). Navbar, footer ve panel slogansız kullanır. */
  tagline?: boolean;
  /** Sloganın mürekkebi; varsayılan koyu yüzey içindir. */
  taglineClassName?: string;
}) {
  const t = useTranslations("nav");
  const brand = t("brand");
  const hasAccent = brand.length > ACCENT.length && brand.endsWith(ACCENT);

  const name = (
    <span className="whitespace-nowrap font-heading font-bold leading-none tracking-[-0.02em]">
      {hasAccent ? (
        <>
          {brand.slice(0, -ACCENT.length)}
          <span className="text-brand-ai">{ACCENT}</span>
        </>
      ) : (
        brand
      )}
    </span>
  );

  if (!tagline) {
    return (
      <span className={cn("inline-flex items-center gap-[0.32em]", className)}>
        <LogoMark className="h-[1.28em] w-auto shrink-0" />
        {name}
      </span>
    );
  }

  return (
    <span className={cn("inline-flex items-start gap-[0.36em]", className)}>
      <LogoMark className="mt-[0.137em] h-[1.389em] w-auto shrink-0" />
      <span className="flex flex-col">
        {name}
        {/*
          Slogan cap üstü, ad taban çizgisinin 0.40em altında: ad kutusunun
          altı tabanın 0.136em altında, slogan kutusunda cap üstü 0.36 × 0.137
          = 0.049em'de → 0.40 − 0.136 − 0.049 = 0.215em (ad puntosunda). Margin
          elemanın KENDİ puntosuyla (0.36em) çözülür: 0.215 / 0.36 = 0.597em.
        */}
        <span
          className={cn(
            "mt-[0.597em] whitespace-nowrap font-heading text-[0.36em] font-medium leading-none tracking-[0.05em]",
            taglineClassName,
          )}
        >
          {t("brandTagline")}
        </span>
      </span>
    </span>
  );
}

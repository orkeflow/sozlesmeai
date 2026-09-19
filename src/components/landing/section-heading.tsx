import { cn } from "@/lib/utils";

/**
 * Bölüm başlığı + açıklama. design.md §4 ölçeğini ve §6'daki renk
 * kullanımını tek yerde tutar — landing'deki her h2 buradan çıkar,
 * elle kopyalanmış bir ikizi olmamalı.
 *
 * `tone`:
 *  - `light`   → açık yüzey (paper-50 / paper-100)
 *  - `dark`    → ink-950 / ink-900 marka yüzeyi
 *  - `onBrand` → brand-red-700 kapanış bandı; açıklama cta-muted olmalı,
 *                stone-400 kırmızı üzerinde hem çamurlu hem §6.11 dışı.
 */
export function SectionHeading({
  title,
  description,
  align = "start",
  tone = "light",
  className,
}: {
  title: string;
  description?: string;
  align?: "start" | "center";
  tone?: "light" | "dark" | "onBrand";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "max-w-2xl",
        align === "center" && "mx-auto text-center",
        className,
      )}
    >
      <h2
        className={cn(
          "font-heading text-[1.75rem] font-bold leading-tight tracking-tight sm:text-[2rem] lg:text-section",
          tone === "light" ? "text-ink-950" : "text-paper-50",
        )}
      >
        {title}
      </h2>
      {description ? (
        <p
          className={cn(
            "mt-4",
            tone === "light" && "text-stone-600",
            tone === "dark" && "text-stone-400",
            tone === "onBrand" && "text-cta-muted",
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}

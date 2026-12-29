"use client";

import { useTranslations } from "next-intl";

import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export type RecentContract = { id: string; title: string };

/**
 * design.md §7.1 — son sözleşmeler. Masaüstü menüsü ve mobil çekmece aynı
 * listeyi kullanır. Boşsa bölüm hiç çizilmez: okuma başarısız olduğunda da
 * layout boş liste geçirir ve kabuk ayakta kalır.
 */
export function SidebarRecents({
  contracts,
  onNavigate,
}: {
  contracts: RecentContract[];
  onNavigate?: () => void;
}) {
  const t = useTranslations("dashboardNav");
  const pathname = usePathname();

  if (contracts.length === 0) return null;

  return (
    <nav aria-label={t("recent")} className="mt-6">
      <p className="px-3 pb-1 text-helper font-medium text-stone-600" aria-hidden="true">
        {t("recent")}
      </p>
      <ul className="flex flex-col gap-0.5">
        {contracts.map(({ id, title }) => {
          const active = pathname === `/contracts/${id}`;
          return (
            <li key={id}>
              <Link
                href={`/contracts/${id}`}
                onClick={onNavigate}
                title={title}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "block truncate rounded-[var(--radius)] px-3 py-1.5 text-[0.9062rem] text-stone-800 outline-none transition-colors hover:bg-stone-200/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-red-600",
                  active && "bg-stone-200 font-medium text-ink-950",
                )}
              >
                {title}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

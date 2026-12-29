"use client";

import { LogOut } from "lucide-react";
import { useTranslations } from "next-intl";

import { logoutAction } from "@/actions/auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}

/**
 * design.md §7.1 — kullanıcı menüsü, sidebar/mobile-nav-drawer'ın altında.
 *
 * Yalnızca "Çıkış yap" var: buradaki "Ayarlar" kalemi yan menüdeki satırla
 * birebir aynıydı (aynı href, aynı ikon, aynı etiket) ve ikisi aynı ekranda
 * birkaç satır arayla duruyordu.
 */
function UserMenu({ name, email }: { name: string; email: string }) {
  const t = useTranslations("dashboard.userMenu");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex w-full items-center gap-3 rounded-[var(--radius)] p-2 text-left outline-none hover:bg-stone-200/60 focus-visible:ring-2 focus-visible:ring-brand-red-600">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-stone-200 text-helper font-semibold text-ink-950">
          {initials(name)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body font-medium text-ink-950">{name}</span>
          <span className="block truncate text-helper text-stone-600">{email}</span>
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-56">
        <DropdownMenuItem
          onSelect={() => {
            void logoutAction();
          }}
          className="flex items-center gap-2 text-state-error"
        >
          <LogOut className="size-4" aria-hidden="true" />
          {t("signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export { UserMenu };

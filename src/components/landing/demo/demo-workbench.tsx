"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { FileText, MessageSquare } from "lucide-react";
import { useTranslations } from "next-intl";

import type { AppLocale } from "@/i18n/routing";
import { cnType } from "@/lib/utils";

/**
 * Demonun iki yolu arasındaki geçiş (design.md §6.5).
 *
 * Paneller `next/dynamic` ile AYRI CHUNK'ta: ikisi birlikte şablon
 * registry'sinin TR+EN madde metinlerini, demo senaryolarını, görüşme motorunu
 * ve A4 belge bileşenini getiriyor. Statik import edilselerdi bunların hepsi
 * landing'in ilk yüklemesine girerdi — sayfanın geri kalanı neredeyse tamamen
 * sunucu bileşeni.
 *
 * `ssr: false`: iki panel de yalnızca tarayıcıda anlamlı (ölçümle sayfalama,
 * `ResizeObserver`, mount anındaki tarih). Sunucuda çizmek hiçbir şey
 * kazandırmaz, hidrasyon farkı riski getirirdi.
 *
 * Projede `tabs.tsx` primitive'i yok ve bu bölüm için biri eklenmedi: iki
 * düğmelik bir geçiş, kit'e yeni bir bileşen borcu çıkarmaya değmez.
 */

const PANEL_FALLBACK = (
  <div className="h-[32rem] animate-pulse bg-paper-100 lg:h-[40rem]" aria-hidden="true" />
);

const DemoTemplatePanel = dynamic(
  () => import("./demo-template-panel").then((m) => m.DemoTemplatePanel),
  { ssr: false, loading: () => PANEL_FALLBACK },
);

const DemoAiPanel = dynamic(() => import("./demo-ai-panel").then((m) => m.DemoAiPanel), {
  ssr: false,
  loading: () => PANEL_FALLBACK,
});

const MODES = [
  { id: "template", Icon: FileText },
  { id: "ai", Icon: MessageSquare },
] as const;

type Mode = (typeof MODES)[number]["id"];

export function DemoWorkbench({ locale }: { locale: AppLocale }) {
  const t = useTranslations("demo");
  // Şablon yolu varsayılan: anında dolu bir belge gösterir, YZ yolu ise önce
  // kullanıcıdan bir cümle ister.
  const [mode, setMode] = React.useState<Mode>("template");

  return (
    <div className="overflow-hidden rounded-[var(--radius)] border border-stone-200 bg-paper-50">
      <div role="tablist" aria-label={t("title")} className="flex border-b border-stone-200">
        {MODES.map(({ id, Icon }) => {
          const active = mode === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              id={`demo-tab-${id}`}
              aria-selected={active}
              aria-controls={`demo-panel-${id}`}
              onClick={() => setMode(id)}
              className={cnType(
                "text-body",
                "flex flex-1 items-center justify-center gap-2 border-b-2 px-4 py-3.5 transition-colors sm:flex-none sm:px-8",
                active
                  ? "border-brand-red-600 font-medium text-ink-950"
                  : "border-transparent text-stone-600 hover:bg-paper-100",
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
              {id === "template" ? t("modes.template") : t("modes.ai")}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`demo-panel-${mode}`}
        aria-labelledby={`demo-tab-${mode}`}
        className="min-h-0"
      >
        {mode === "template" ? (
          <DemoTemplatePanel locale={locale} />
        ) : (
          <DemoAiPanel locale={locale} />
        )}
      </div>
    </div>
  );
}

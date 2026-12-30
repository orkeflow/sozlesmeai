"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";

import type { AppLocale } from "@/i18n/routing";

/**
 * Örnek sözleşme vitrininin tarayıcı kabuğu (design.md §6.5).
 *
 * Panel `next/dynamic` ile ayrı chunk'ta: şablon metinleri ve A4 belge
 * bileşeni landing'in ilk yüklemesine girmesin. `ssr: false`: sayfalama
 * ölçümü ve mount anındaki tarih yalnızca tarayıcıda anlamlı.
 */
const DemoSamplePanel = dynamic(
  () => import("./demo-sample-panel").then((m) => m.DemoSamplePanel),
  {
    ssr: false,
    loading: () => (
      <div className="h-[32rem] animate-pulse bg-paper-100 lg:h-[40rem]" aria-hidden="true" />
    ),
  },
);

/** Şablon kimliğinin biçimi; varlığı panelde doğrulanır. */
const PRESET_ID = /^[a-z_]{1,32}$/;

/**
 * `?demo=<şablon>` (rehberlerdeki "Örnek sözleşmeyi gör",
 * product-guide-view.tsx) vitrini o şablonla açar. `Suspense` içinde: statik
 * landing'de `useSearchParams` Suspense'siz build'i kırar. Kimlik registry'ye
 * burada bakılarak doğrulanmaz — registry landing'in ilk yüküne girerdi.
 */
function PresetPanel({ locale }: { locale: AppLocale }) {
  const preset = useSearchParams().get("demo");
  const templateId = preset && PRESET_ID.test(preset) ? preset : null;

  // `key`: parametre sayfa açıkken değişirse seçim yeni şablondan başlar.
  return <DemoSamplePanel key={templateId} locale={locale} initialTemplateId={templateId} />;
}

export function DemoWorkbench({ locale }: { locale: AppLocale }) {
  return (
    <div className="overflow-hidden rounded-[var(--radius)] border border-stone-200 bg-paper-50">
      <React.Suspense
        fallback={<div className="h-[32rem] bg-paper-100 lg:h-[40rem]" aria-hidden="true" />}
      >
        <PresetPanel locale={locale} />
      </React.Suspense>
    </div>
  );
}

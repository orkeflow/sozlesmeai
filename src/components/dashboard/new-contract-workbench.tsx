"use client";

import * as React from "react";
import { useTranslations } from "next-intl";

import { DataTrustNote } from "@/components/contracts/data-trust-note";
import { DescribePanel } from "@/components/dashboard/describe-panel";

const TEMPLATES_ID = "new-contract-templates";

/**
 * `/contracts/new` — ortada tek soru, tek giriş kutusu (design.md §7.1).
 * Hazır şablonlar ikinci bir sekme değil, kutunun altında açılan bir alan;
 * böylece şablonlara bakmak yazılmış metni silmez.
 *
 * ŞABLON GALERİSİ BİR PROP: `TemplateGallery` sunucuda render ediliyor ve
 * `templateSlot` olarak geçirilmesi onu sunucu bileşeni olarak bırakıyor.
 */
function NewContractWorkbench({ templateSlot }: { templateSlot: React.ReactNode }) {
  const t = useTranslations("dashboard.pages.newContract");
  const tNew = useTranslations("dashboard.newContract");
  const [templatesOpen, setTemplatesOpen] = React.useState(false);

  return (
    // Çıkarılan yükseklik: (app) kabuğunun dikey boşluğu + mobil üst çubuk.
    <div className="flex min-h-[calc(100dvh-7rem)] flex-col items-center justify-center gap-6 lg:min-h-[calc(100dvh-4rem)]">
      <h1 className="text-center text-page-title font-heading text-ink-950">{t("title")}</h1>

      <div className="w-full max-w-2xl">
        <DescribePanel
          templatesId={TEMPLATES_ID}
          templatesOpen={templatesOpen}
          onToggleTemplates={() => setTemplatesOpen((open) => !open)}
        />
      </div>

      <section
        id={TEMPLATES_ID}
        hidden={!templatesOpen}
        aria-label={tNew("templatesToggle")}
        className="w-full max-w-2xl space-y-4"
      >
        <p className="text-body leading-relaxed text-stone-800">{tNew("fromTemplateDescription")}</p>
        <DataTrustNote claim="templates" />
        {templateSlot}
      </section>

      <DataTrustNote claim="ai" className="w-full max-w-2xl" />
    </div>
  );
}

export { NewContractWorkbench };

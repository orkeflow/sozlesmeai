"use client";

import * as React from "react";
import { FileText, MessageSquare } from "lucide-react";
import { useTranslations } from "next-intl";

import { DataTrustNote } from "@/components/contracts/data-trust-note";
import { DescribePanel } from "@/components/dashboard/describe-panel";
import { cnType } from "@/lib/utils";

/**
 * `/contracts/new`in iki yolu artık üst üste iki bölüm değil, iki sekme —
 * landing tezgâhının (`demo-workbench.tsx`) uygulama içindeki karşılığı ve
 * aynı ARIA iskeleti.
 *
 * `tabs.tsx` PRIMITIVE'İ EKLENMİYOR. Repo'da bilerek yok; iki düğmelik bir
 * geçiş için kit'e yeni bir bileşen borcu çıkarmaya değmez ve bir primitive
 * eklemek üç mevcut çağrı yerini (template-builder, interview-workspace,
 * demo-workbench) da taşımak demekti.
 *
 * ŞABLON SEKMESİ BİR PROP. `TemplateGallery` sunucuda render ediliyor
 * (`getActiveTemplates()` + `useTranslations`); `templateSlot` olarak
 * geçirilmesi onu sunucu bileşeni olarak bırakıyor, yani şablon yoluna hiç
 * dokunulmamış oluyor.
 *
 * Sekme değiştirmek diğer paneli unmount eder: "Anlatarak"ta yazılmış metin
 * şablon sekmesine geçilince kaybolur. Demodakiyle aynı kabul — iki yolu aynı
 * anda canlı tutmak saklanacak bir şey olduğunu ima ederdi.
 */

const MODES = [
  { id: "template", Icon: FileText },
  { id: "describe", Icon: MessageSquare },
] as const;

type Mode = (typeof MODES)[number]["id"];

function NewContractWorkbench({ templateSlot }: { templateSlot: React.ReactNode }) {
  const t = useTranslations("dashboard.describe");
  const tNew = useTranslations("dashboard.newContract");
  const [mode, setMode] = React.useState<Mode>("describe");

  return (
    <div className="overflow-hidden rounded-[var(--radius)] border border-stone-200 bg-paper-50">
      <div role="tablist" aria-label={t("tabs.describe")} className="flex border-b border-stone-200">
        {MODES.map(({ id, Icon }) => {
          const active = mode === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              id={`new-contract-tab-${id}`}
              aria-selected={active}
              aria-controls={`new-contract-panel-${id}`}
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
              {id === "template" ? t("tabs.template") : t("tabs.describe")}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`new-contract-panel-${mode}`}
        aria-labelledby={`new-contract-tab-${mode}`}
        className="min-h-0"
      >
        {mode === "template" ? (
          <div className="space-y-4 p-5">
            <p className="text-body leading-relaxed text-stone-800">
              {tNew("fromTemplateDescription")}
            </p>
            <DataTrustNote claim="templates" />
            {templateSlot}
          </div>
        ) : (
          <DescribePanel />
        )}
      </div>
    </div>
  );
}

export { NewContractWorkbench };

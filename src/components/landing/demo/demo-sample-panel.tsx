"use client";

import * as React from "react";
import { useTranslations } from "next-intl";

import { DocumentPreview } from "@/components/templates/document-preview";
import { CATEGORY_ICONS } from "@/components/templates/template-icons";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import {
  buildContractTitle,
  buildTemplateLabels,
  getActiveTemplates,
  renderTemplateSections,
} from "@/lib/contracts/templates";
import { templateSampleValues } from "@/lib/demo/template-samples";
import { cnType } from "@/lib/utils";

/**
 * Örnek sözleşme vitrini (design.md §6.5): tür seç, doldurulmuş belgeyi gör.
 * Belge, adlar ve madde listesi üründeki şablon registry'sinden üretilir;
 * burada elle yazılmış bir kopya yok. Form alanı bilerek yok.
 */
export function DemoSamplePanel({
  locale,
  initialTemplateId = null,
}: {
  locale: AppLocale;
  /** `?demo=` ile gelen şablon (demo-workbench.tsx); etkin değilse ilk şablon. */
  initialTemplateId?: string | null;
}) {
  const t = useTranslations("demo");
  const tTemplates = useTranslations("dashboard.templates");

  const templates = React.useMemo(() => getActiveTemplates(), []);
  // Örnek tarihler "bir sonraki ay"dan türetiliyor; mount başına bir kez sabitlenir.
  const [today] = React.useState(() => new Date());
  const [templateId, setTemplateId] = React.useState(initialTemplateId);
  const template = templates.find((item) => item.id === templateId) ?? templates[0];

  const sample = React.useMemo(() => {
    if (!template) return null;
    const values = {
      ...Object.fromEntries(template.fields.map((field) => [field.name, field.defaultValue ?? ""])),
      ...templateSampleValues(template.id, locale, today),
    };
    return {
      title: buildContractTitle(template, values, tTemplates(template.nameKey)),
      sections: renderTemplateSections(
        template,
        values,
        locale,
        buildTemplateLabels(template, tTemplates),
      ),
    };
  }, [template, locale, today, tTemplates]);

  if (!template || !sample) return null;

  return (
    <div className="flex min-h-0 flex-col lg:h-[40rem] lg:flex-row">
      <div className="flex min-h-0 flex-col gap-6 border-b border-stone-200 p-5 sm:p-6 lg:w-2/5 lg:shrink-0 lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <div role="group" aria-label={t("pick")} className="flex flex-wrap gap-2">
          {templates.map((item) => {
            const Icon = CATEGORY_ICONS[item.category];
            const active = item.id === template.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTemplateId(item.id)}
                aria-pressed={active}
                className={cnType(
                  "text-helper",
                  "inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red-600",
                  active
                    ? "border-ink-950 bg-ink-950 text-paper-50"
                    : "border-stone-200 bg-paper-100 text-stone-600 hover:bg-paper-50",
                )}
              >
                <Icon className="size-3.5" aria-hidden="true" />
                {tTemplates(item.nameKey)}
              </button>
            );
          })}
        </div>

        <p className="text-body leading-relaxed text-stone-600">
          {tTemplates(template.descriptionKey)}
        </p>

        <div>
          <h3 className="text-card-title text-ink-950">{t("contents")}</h3>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-helper text-stone-600">
            {sample.sections.map((section) => (
              <li key={section.key}>{section.title}</li>
            ))}
          </ul>
        </div>

        <Button variant="secondary" size="lg" className="lg:mt-auto" asChild>
          <Link href="/signup">{t("cta")}</Link>
        </Button>
      </div>

      <div className="h-[32rem] min-h-0 min-w-0 lg:h-auto lg:flex-1">
        {/* `key`: tür değişince belge baştan açılır, önceki kaydırma konumu kalmaz. */}
        <DocumentPreview
          key={template.id}
          title={sample.title}
          sections={sample.sections}
          watermark
        />
      </div>
    </div>
  );
}

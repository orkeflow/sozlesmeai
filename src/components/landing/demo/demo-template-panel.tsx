"use client";

import * as React from "react";
import { useTranslations } from "next-intl";

import { DocumentPreview } from "@/components/templates/document-preview";
import { TemplateForm } from "@/components/templates/template-form";
import { CATEGORY_ICONS } from "@/components/templates/template-icons";
import type { AppLocale } from "@/i18n/routing";
import {
  buildContractTitle,
  buildTemplateLabels,
  getActiveTemplates,
  renderTemplateSections,
  type ContractTemplate,
  type TemplateField,
  type TemplateValues,
} from "@/lib/contracts/templates";
import { templateSampleValues } from "@/lib/demo/template-samples";
import { cnType } from "@/lib/utils";

/**
 * Demonun şablon yolu (design.md §6.5). Gerçek `template-builder.tsx`in
 * pazarlama ölçeğine indirilmiş hâli: AYNI registry, AYNI `TemplateForm`,
 * AYNI `renderTemplateSections`, AYNI belge bileşeni — tek farkı sunucu ayağı
 * olmaması (form gönderilmiyor, hiçbir şey kaydedilmiyor).
 *
 * Ziyaretçi bir alanı değiştirdiğinde belge anında yeniden çizilir; bu
 * ürünün gerçek davranışı, taklidi değil.
 */

/** Formda gösterilecek alanlar: her gruptan ilki, altıya tamamlanır. */
function demoFields(template: ContractTemplate): readonly TemplateField[] {
  const picked: TemplateField[] = [];
  const seenGroups = new Set<string>();

  for (const field of template.fields) {
    if (seenGroups.has(field.group)) continue;
    seenGroups.add(field.group);
    picked.push(field);
  }
  for (const field of template.fields) {
    if (picked.length >= 6) break;
    if (!picked.includes(field)) picked.push(field);
  }
  return picked;
}

function sampleValues(template: ContractTemplate, locale: AppLocale, today: Date): TemplateValues {
  const values: TemplateValues = {};
  for (const field of template.fields) {
    values[field.name] = field.defaultValue ?? "";
  }
  return { ...values, ...templateSampleValues(template.id, locale, today) };
}

export function DemoTemplatePanel({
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
  // Tarih örnekleri "bir sonraki ay"dan türetiliyor; mount başına bir kez
  // sabitlenir, yoksa her render başka bir gün üretebilir.
  const [today] = React.useState(() => new Date());
  const [templateId, setTemplateId] = React.useState(
    () => templates.find((item) => item.id === initialTemplateId)?.id ?? templates[0]?.id ?? "",
  );

  const template = templates.find((item) => item.id === templateId) ?? templates[0];

  const [values, setValues] = React.useState<TemplateValues>(() =>
    template ? sampleValues(template, locale, today) : {},
  );

  const selectTemplate = (next: ContractTemplate) => {
    setTemplateId(next.id);
    setValues(sampleValues(next, locale, today));
  };

  const handleChange = React.useCallback((name: string, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }));
  }, []);

  const labels = React.useMemo(
    () => (template ? buildTemplateLabels(template, tTemplates) : null),
    [template, tTemplates],
  );

  const sections = React.useMemo(
    () => (template && labels ? renderTemplateSections(template, values, locale, labels) : []),
    [template, values, locale, labels],
  );

  if (!template) return null;

  const documentTitle = buildContractTitle(template, values, tTemplates(template.nameKey));

  return (
    <div className="flex min-h-0 flex-col lg:h-[40rem] lg:flex-row">
      <div className="flex min-h-0 flex-col border-b border-stone-200 bg-paper-50 lg:w-2/5 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="border-b border-stone-200 p-5">
          <p className="text-helper font-semibold uppercase tracking-wider text-stone-600">
            {t("template.pick")}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {templates.map((item) => {
              const Icon = CATEGORY_ICONS[item.category];
              const active = item.id === template.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTemplate(item)}
                  aria-pressed={active}
                  className={cnType(
                    "text-helper",
                    "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 transition-colors",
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
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <p className="mb-5 text-helper leading-relaxed text-stone-600">
            {t("template.editHint")}
          </p>
          <TemplateForm
            template={template}
            values={values}
            onChange={handleChange}
            showErrors={false}
            disabled={false}
            fields={demoFields(template)}
          />
        </div>
      </div>

      <div className="h-[32rem] min-h-0 lg:h-auto lg:flex-1">
        <DocumentPreview title={documentTitle} sections={sections} watermark />
      </div>
    </div>
  );
}

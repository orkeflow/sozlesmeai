"use client";
import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { GuidedInterview, GuidedProgress } from "@/components/contracts/guided-interview";
import { PurposeQuestion } from "@/components/contracts/purpose-question";
import { DocumentPreview } from "@/components/templates/document-preview";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { applyGuidedOperation, fieldStage, nextGuidedField, type GuidedOperation, type PURPOSES } from "@/lib/contracts/interview/guided";
import { getFields, type InterviewState } from "@/lib/contracts/interview";
import { getScenario, type DemoScenarioId } from "@/lib/demo/scenarios";
import { seedScenarioState, renderDemoSections } from "@/lib/demo/render";
import type { AppLocale } from "@/i18n/routing";
import type { ContractSection } from "@/lib/contracts/schema";

/** Tailwind `lg`: örnek belge bunun altında hiç çizilmez, telefonda sayfa uzamaz. */
const WIDE_QUERY = "(min-width: 1024px)";
function subscribeWide(onChange: () => void) {
  const query = window.matchMedia(WIDE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function DemoAiPanel({ locale }: { locale: AppLocale }) {
  const t = useTranslations("guided");
  const ti = useTranslations("dashboard.interview");
  const td = useTranslations("demo");
  const [today] = useState(() => new Date());
  const [purpose, setPurpose] = useState("");
  const [picked, setPicked] = useState<typeof PURPOSES[number] | null>(null);
  const [state, setState] = useState<InterviewState | null>(null);
  const [sections, setSections] = useState<ContractSection[]>([]);
  const [done, setDone] = useState(false);
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE_QUERY).matches, () => false);
  const fieldLabels = useCallback((id: DemoScenarioId) =>
    Object.fromEntries(getFields(getScenario(id).contractTypeCode).map(f => [f.id, ti(f.labelKey)])), [ti]);
  // Amaç ekranındaki örnek belge: seçilen amacı izler, seçim yokken hizmet.
  const sampleId: DemoScenarioId = picked && picked !== "other" ? picked : "service";
  const sampleSections = useMemo(() => {
    const scenario = getScenario(sampleId);
    const seeded = seedScenarioState(scenario, locale);
    for (const { field, value } of scenario.sample(today)) seeded.facts[field] = { value, source: "system_default", confidence: 1 };
    return renderDemoSections(scenario, seeded, locale, fieldLabels(sampleId), "[{label}]");
  }, [sampleId, locale, fieldLabels, today]);
  const start = (id: DemoScenarioId, answer: string) => {
    const scenario = getScenario(id);
    const seeded = seedScenarioState(scenario, locale);
    // Demo parties are collected through the same questions as the application.
    for (const field of getFields(scenario.contractTypeCode)) if (fieldStage(field.id) === 1) delete seeded.facts[field.id];
    for (const field of getFields(scenario.contractTypeCode)) {
      if (state?.facts[field.id]?.source === "user") seeded.facts[field.id] = state.facts[field.id];
    }
    // Store canonical option and boolean values, as the application does.
    for (const field of getFields(scenario.contractTypeCode)) {
      const fact = seeded.facts[field.id];
      if (!fact) continue;
      if (field.inputType === "boolean" && typeof fact.value === "string") fact.value = fact.value === "Evet";
      const option = field.options?.find(o => ti(o.labelKey) === fact.value);
      if (option) fact.value = option.value;
    }
    seeded.guided = { purpose: answer, confirmed: false, title: scenario.title[locale], currentField: null, history: [], deferred: [] };
    seeded.guided.currentField = nextGuidedField(seeded);
    setState(seeded); setSections([]); setDone(false);
  };
  const operate = (operation: GuidedOperation) => {
    if (!state) return;
    if (operation.action === "purpose") {
      if (operation.purpose && operation.purpose !== "other") start(operation.purpose, operation.answer);
      return;
    }
    setState(applyGuidedOperation(state, operation));
  };
  if (!state) return <div className="flex flex-col lg:h-[40rem] lg:flex-row">
    <div className="flex min-h-0 min-w-0 flex-col gap-5 overflow-y-auto p-5 sm:p-6 lg:w-1/2 lg:border-r lg:border-stone-200">
    <GuidedProgress score={0} ready={false} />
    <p className="text-body text-stone-600">{t("purposeHint")}</p>
    <PurposeQuestion onChange={(answer, id) => { setPurpose(answer); setPicked(id); }} />
    {picked === "other" ? <>
      <p className="text-helper text-stone-600">{t("demoOther")}</p>
      <Button asChild><Link href="/contracts/new">{t("goToApp")}</Link></Button>
    </> : <Button disabled={!picked || !purpose.trim()} onClick={() => start(picked as DemoScenarioId, purpose)}>{t("continue")}</Button>}
    <p className="text-helper text-stone-600">{t("demoNote")}</p>
    </div>
    {wide ? <div className="min-h-0 min-w-0 lg:w-1/2">
      <DocumentPreview title={getScenario(sampleId).title[locale]} sections={sampleSections} watermark />
    </div> : null}
  </div>;
  return <GuidedInterview state={state} locale={locale} demo onOperation={operate} sections={sections} done={done}
    questionFor={id => { const key = getScenario(state.contractType as DemoScenarioId).questionKeys[id]; return key && td(key); }}
    onReset={() => { setState(null); setSections([]); setDone(false); setPicked(null); setPurpose(""); }}
    onGenerate={() => {
      const scenario = getScenario(state.contractType as DemoScenarioId);
      const labels = fieldLabels(scenario.id);
      const documentState = { ...state, facts: Object.fromEntries(Object.entries(state.facts).map(([id, fact]) => {
        const field = getFields(scenario.contractTypeCode).find(f => f.id === id);
        const option = field?.options?.find(o => o.value === fact.value);
        return [id, { ...fact, value: option ? ti(option.labelKey) : typeof fact.value === "boolean" ? fact.value ? t("yes") : t("no") : fact.value }];
      })) };
      setSections(renderDemoSections(scenario, documentState, locale, labels, "[{label}]")); setDone(true);
    }} />;
}

"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "@/i18n/navigation";
import { DocumentPreview } from "@/components/templates/document-preview";
import { PurposeQuestion } from "./purpose-question";
import { computeReadiness, getField, toContractTypeCode, type InterviewField, type InterviewState } from "@/lib/contracts/interview";
import { guidedFields, guidedReady, hasValue, type GuidedOperation, type PURPOSES } from "@/lib/contracts/interview/guided";
import { formatFactValue } from "@/lib/demo/render";
import type { ContractSection } from "@/lib/contracts/schema";
import type { AppLocale } from "@/i18n/routing";

/** Serbest görüşme panelindeki hazırlık göstergesinin açık yüzey karşılığı (interview-panel.tsx). */
export function GuidedProgress({ score, ready, counter }: { score: number; ready: boolean; counter?: { count: number; max: number } }) {
  const t = useTranslations("dashboard.interview");
  const percent = Math.round(score * 100);
  return <div className="flex flex-col gap-1.5">
    <div className="flex items-center justify-between text-helper text-stone-600">
      <span>{t("readinessTitle")}</span>
      <span data-numeric>{t("readinessValue", { score: percent })}</span>
    </div>
    <Progress value={percent} className="bg-stone-200" indicatorClassName={ready ? "bg-state-success" : "bg-ink-950"} />
    {counter && <p className="text-helper text-stone-600" data-numeric>{t("questionCounter", counter)}</p>}
  </div>;
}

function ClarificationInput({ disabled, onSubmit }: { disabled: boolean; onSubmit: (value: string) => void }) {
  const t = useTranslations("guided");
  const id = useId();
  const [value, setValue] = useState("");
  return <form className="flex flex-col gap-2" onSubmit={e => { e.preventDefault(); if (value.trim()) onSubmit(value); }}>
    <Field id={id} label={t("clarify")}><Input value={value} maxLength={4000} disabled={disabled} required onChange={e => setValue(e.target.value)} /></Field>
    <Button variant="secondary" disabled={disabled || !value.trim()} type="submit">{t("confirmAssumption")}</Button>
  </form>;
}

function AnswerField({ field, initialValue, initialCurrency, disabled, onAnswer }: {
  field: InterviewField; initialValue: string; initialCurrency?: string; disabled: boolean;
  onAnswer: (value: string | number | boolean, currency?: "TRY" | "USD" | "EUR" | "GBP") => void;
}) {
  const t = useTranslations("guided");
  const ti = useTranslations("dashboard.interview");
  const [value, setValue] = useState(initialValue);
  const [currency, setCurrency] = useState<"TRY" | "USD" | "EUR" | "GBP">(
    initialCurrency && ["TRY", "USD", "EUR", "GBP"].includes(initialCurrency) ? initialCurrency as "TRY" | "USD" | "EUR" | "GBP" : "TRY");
  const [invalid, setInvalid] = useState(false);
  const label = ti(field.labelKey);
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!value.trim()) return;
    const numeric = field.inputType === "number" || field.inputType === "currency";
    const parsed = numeric ? Number(value) : field.inputType === "boolean" ? value === "true" : value;
    if (numeric && (typeof parsed !== "number" || !Number.isFinite(parsed) || parsed < 0)) { setInvalid(true); return; }
    setInvalid(false); onAnswer(parsed, field.inputType === "currency" ? currency : undefined);
  };
  const options = field.inputType === "boolean" ? [{ value: "true", label: t("yes") }, { value: "false", label: t("no") }]
    : field.options?.map(o => ({ value: o.value, label: ti(o.labelKey) }));
  return <form onSubmit={submit} className="flex flex-col gap-4">
    <Field id={`guided-${field.id}`} label={label} required={field.requirement === "required"}
      error={invalid ? t("errors.invalid") : undefined} description={field.inputType === "currency" ? t("currencyHint") : undefined}>
      {options ? <Select autoFocus value={value} disabled={disabled} onChange={e => setValue(e.target.value)} required>
        <option value="">{t("select")}</option>{options.map(o => <option value={o.value} key={o.value}>{o.label}</option>)}
      </Select> : field.inputType === "text" ? <Textarea autoFocus rows={2} maxLength={4000} disabled={disabled} value={value} onChange={e => setValue(e.target.value)} required />
      : <Input autoFocus type={field.inputType === "date" ? "date" : "number"} step="any" min={field.inputType === "date" ? undefined : 0}
        disabled={disabled} value={value} onChange={e => setValue(e.target.value)} required />}
    </Field>
    {field.inputType === "currency" && <Field id={`guided-${field.id}-currency`} label={t("currency")}>
      <Select value={currency} disabled={disabled} onChange={e => setCurrency(e.target.value as typeof currency)}>
        {(["TRY", "USD", "EUR", "GBP"] as const).map(code => <option key={code} value={code}>{code === "TRY" ? "TL" : code}</option>)}
      </Select>
    </Field>}
    <Button type="submit" disabled={disabled || !value.trim()}>{t("continue")}</Button>
  </form>;
}

export function GuidedInterview({ state, locale, pending = false, disabled = false, error, onOperation, onGenerate, sections = [], generating = false, done = false, onOpen, onReset, demo = false, onReload, questionFor }: {
  state: InterviewState; locale: AppLocale; pending?: boolean; disabled?: boolean;
  error?: "generic" | "stale" | "limit" | "invalid" | "notReady" | null;
  onOperation: (operation: GuidedOperation) => void | Promise<boolean | void>; onGenerate: () => void;
  sections?: ContractSection[]; generating?: boolean; done?: boolean; onOpen?: () => void;
  onReset?: () => void; demo?: boolean; onReload?: () => void;
  /** Alana özel soru cümlesi; dönmezse etiketten kurulan genel kalıp sorulur. */
  questionFor?: (fieldId: string) => string | undefined;
}) {
  const t = useTranslations("guided");
  const ti = useTranslations("dashboard.interview");
  const tt = useTranslations("dashboard.newContract.types");
  const [editingPurpose, setEditingPurpose] = useState(false);
  const [purpose, setPurpose] = useState("");
  const [purposeId, setPurposeId] = useState<typeof PURPOSES[number] | undefined>();
  const [titleDraft, setTitleDraft] = useState<string | null>(null);
  const [returnToReview, setReturnToReview] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const guided = state.guided!;
  const code = toContractTypeCode(state.contractType);
  const currentField = guided.currentField ? getField(code, guided.currentField) : undefined;
  const currentValue = currentField ? state.facts[currentField.id]?.value : undefined;
  const amount = currentValue && typeof currentValue === "object" && !Array.isArray(currentValue) ? currentValue.amount : undefined;
  const currentCurrency = currentValue && typeof currentValue === "object" && !Array.isArray(currentValue) ? currentValue.currency : undefined;
  const fields = guidedFields(state);
  const busy = pending || generating || done || disabled || error === "stale";
  const review = guided.confirmed && !currentField && !editingPurpose;
  const score = code ? computeReadiness(code, state).score : 0;
  const asking = Boolean(currentField && guided.confirmed && !editingPurpose && !generating && !done);
  // Yalnızca gerçekten sorulanlar sayılır; önceden dolu gelen alanlar sayacı atlatırdı.
  const asked = fields.filter(f => f.id === currentField?.id || guided.history.includes(f.id) || !hasValue(state.facts[f.id]?.value));
  const counter = asking ? { count: asked.findIndex(f => f.id === currentField!.id) + 1, max: asked.length } : undefined;
  // Soru sorulurken odak cevap alanında kalır (AnswerField `autoFocus`); başlığı `aria-live` duyurur.
  useEffect(() => { if (!asking) headingRef.current?.focus(); }, [asking, guided.currentField, guided.confirmed, editingPurpose]);
  const displayValue = (field: InterviewField): string => {
    const value = state.facts[field.id]?.value;
    if (!hasValue(value)) return t("missing");
    if (typeof value === "boolean") return value ? t("yes") : t("no");
    const option = field.options?.find(o => o.value === value);
    if (option) return ti(option.labelKey);
    if (value && typeof value === "object" && !Array.isArray(value) && typeof value.amount === "number") {
      return `${value.amount.toLocaleString("tr-TR")} ${!value.currency || value.currency === "TRY" ? "TL" : value.currency}`;
    }
    return formatFactValue(field.inputType, String(value), locale);
  };
  const summary = (full: boolean) => <dl className="flex flex-col gap-4">
    {fields.filter(f => full || hasValue(state.facts[f.id]?.value)).map(field => <div key={field.id} className="flex items-start justify-between gap-3 border-b border-stone-200 pb-3">
      <div className="min-w-0"><dt className="text-helper text-stone-600">{ti(field.labelKey)}{field.requirement === "required" ? " *" : ""}
        {state.facts[field.id]?.source === "system_default" && <span className="ml-2 text-stone-600">({t("suggested")})</span>}
        {demo && state.facts[field.id]?.source === "ai_extraction" && <span className="ml-2 text-stone-600">({t("example")})</span>}
      </dt>
        <dd className={`mt-1 whitespace-pre-wrap break-words text-body ${hasValue(state.facts[field.id]?.value) ? "text-stone-800" : "text-state-warning-text"}`}>{displayValue(field)}</dd></div>
      {guided.confirmed && <Button variant="ghost" size="sm" disabled={busy} aria-label={`${ti(field.labelKey)}: ${t("edit")}`} onClick={() => {
        setReturnToReview(review); onOperation({ action: "navigate", field: field.id });
      }}>{t("edit")}</Button>}
    </div>)}
  </dl>;
  const title = titleDraft ?? guided.title;
  const previousIndex = guided.history.indexOf(guided.currentField ?? "");
  const previousField = previousIndex > 0 ? guided.history[previousIndex - 1]
    : previousIndex < 0 ? guided.history.at(-1) : undefined;
  return <div className={`flex flex-col overflow-hidden bg-paper-50 lg:h-[40rem] lg:flex-row ${demo ? "" : "rounded-[var(--radius)] border border-stone-200"}`} data-guided-interview>
    <section className="flex min-h-0 min-w-0 flex-col gap-5 p-5 lg:w-1/2 lg:border-r lg:border-stone-200 sm:p-6" aria-busy={pending || generating}>
      <div className="-m-1 flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-1">
      <GuidedProgress score={score} ready={guidedReady(state)} counter={counter} />
      <h2 ref={headingRef} tabIndex={-1} className="text-subsection font-heading text-ink-950 outline-none" aria-live="polite">
        {done ? t("done") : generating ? t("generating") : review ? t("reviewTitle") : currentField && !editingPurpose && guided.confirmed
          ? questionFor?.(currentField.id) ?? t("question", { label: ti(currentField.labelKey) })
          : state.contractType && !guided.confirmed && !editingPurpose ? t("confirmQuestion") : t("purposeQuestion")}
      </h2>
      {editingPurpose || !state.contractType ? <>
        <PurposeQuestion disabled={busy} onChange={(answer, id) => { setPurpose(answer); setPurposeId(id); }} />
        {demo && purposeId === "other" ? <><p className="text-helper text-stone-600">{t("demoOther")}</p>
          <Button asChild><Link href="/contracts/new">{t("goToApp")}</Link></Button></>
        : <Button disabled={busy || !purpose.trim()} onClick={async () => {
          const result = await onOperation({ action: "purpose", answer: purpose, purpose: purposeId });
          if (result !== false) { setEditingPurpose(false); setTitleDraft(null); }
        }}>{t("continue")}</Button>}
      </> : !guided.confirmed ? <>
        <p className="text-body text-stone-800">{t("confirmType", { type: tt(code!) })}</p>
        <Button disabled={busy} onClick={() => onOperation({ action: "confirm" })}>{t("confirm")}</Button>
        <Button variant="ghost" disabled={busy} onClick={() => setEditingPurpose(true)}>{t("changePurpose")}</Button>
      </> : done ? <>
        {onOpen && <Button onClick={onOpen}>{t("open")}</Button>}
        {onReset && <Button variant="secondary" onClick={onReset}>{t("reset")}</Button>}
      </> : generating ? <p role="status" className="text-body text-stone-600">{t("generating")}</p>
      : currentField ? <>
        <AnswerField key={`${currentField.id}:${JSON.stringify(state.facts[currentField.id]?.value)}`} field={currentField}
          initialValue={currentValue === undefined ? "" : amount !== undefined ? String(amount) : typeof currentValue === "object" ? "" : String(currentValue)}
          initialCurrency={typeof currentCurrency === "string" ? currentCurrency : undefined} disabled={busy}
          onAnswer={async (value, currency) => {
            const result = await onOperation({ action: "answer", field: currentField.id, value, currency, returnToReview });
            if (result !== false) setReturnToReview(false);
          }} />
        <Button variant="ghost" disabled={busy} onClick={() => onOperation({ action: "defer", field: currentField.id })}>{t("defer")}</Button>
      </> : <>
        <p className="text-body text-stone-600">{t("reviewHint")}</p>
        <div className="flex flex-wrap items-end gap-2">
          <Field id="guided-title" label={t("title")} className="min-w-0 flex-1" required>
            <Input value={title} maxLength={200} disabled={busy} onChange={e => setTitleDraft(e.target.value)} />
          </Field>
          <Button variant="secondary" disabled={busy || !title.trim() || title === guided.title} onClick={() => onOperation({ action: "title", title })}>{t("saveTitle")}</Button>
        </div>
        <div className="lg:hidden">{summary(true)}</div>
        {state.ambiguities.map((a, i) => a.resolved ? null : <div key={i} role="alert" className="text-helper text-state-warning-text">
          {a.fields.map(id => { const field = getField(code, id); return field ? ti(field.labelKey) : id.replaceAll("_", " "); }).join(", ")}: {a.values.map(v => String(v)).join(" / ")}
          {a.fields.map(id => fields.find(f => f.id === id)).filter((f): f is InterviewField => Boolean(f)).map(f => <Button key={f.id} variant="ghost" disabled={busy}
            onClick={() => { setReturnToReview(true); onOperation({ action: "navigate", field: f.id }); }}>{ti(f.labelKey)}: {t("edit")}</Button>)}
          {!a.fields.some(id => getField(code, id)) && <ClarificationInput disabled={busy} onSubmit={value => onOperation({ action: "clarify", index: i, value })} />}
        </div>)}
        {state.assumptions.filter(a => a.requiresConfirmation && !a.confirmed).map(a => <div key={a.field} className="flex flex-col gap-2 text-helper text-stone-800">
          {t("assumption", { label: a.field, value: String(a.value) })}
          <Button variant="secondary" disabled={busy} onClick={() => onOperation({ action: "assumption", field: a.field })}>{t("confirmAssumption")}</Button>
        </div>)}
        {!guidedReady(state) && <p role="status" className="text-helper text-state-warning-text">{t("requiredMissing")}</p>}
        <Button disabled={busy || !guidedReady(state) || title !== guided.title} onClick={onGenerate}>{t("generate")}</Button>
      </>}
      {!generating && !done && guided.confirmed && !editingPurpose && <div className="flex flex-wrap gap-2">
        {previousField && <Button variant="secondary" disabled={busy} onClick={() => { setReturnToReview(false); onOperation({ action: "navigate", field: previousField }); }}>{t("back")}</Button>}
        <Button variant="ghost" disabled={busy} onClick={() => setEditingPurpose(true)}>{t("changePurpose")}</Button>
      </div>}
      {error && <div role="alert" className="text-helper text-state-error">{t(`errors.${error}`)}
        {error === "stale" && onReload && <Button variant="secondary" onClick={onReload}>{t("errors.reload")}</Button>}
      </div>}
      </div>
      <p className="text-helper text-stone-600">{demo ? t("demoNote") : t("saved")}</p>
    </section>
    <aside className="min-h-0 min-w-0 overflow-y-auto bg-paper-100 lg:flex lg:w-1/2 lg:flex-col">
      {sections.length ? <div className="h-[40rem] lg:h-auto lg:min-h-0 lg:flex-1"><DocumentPreview title={guided.title} sections={sections} watermark={demo} /></div>
      : <>
        <div className="hidden flex-col gap-5 p-6 lg:flex"><h2 className="text-card-title font-heading text-ink-950">{t("summary")}</h2>
          <p className="text-body text-stone-600">{guided.purpose}</p>
          {review || Object.keys(state.facts).length ? summary(review) : <p className="text-helper text-stone-600">{t("emptySummary")}</p>}
        </div>
        <details className="border-t border-stone-200 p-5 lg:hidden"><summary className="cursor-pointer text-body font-medium">{t("summary")}</summary>
          <div className="mt-4">{summary(false)}</div>
        </details>
      </>}
      {demo && done && <div className="p-5"><Button asChild variant="secondary"><Link href="/contracts/new">{t("goToApp")}</Link></Button></div>}
    </aside>
  </div>;
}

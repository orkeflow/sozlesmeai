"use client";
import { useState, useId } from "react";
import { useTranslations } from "next-intl";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { PURPOSES } from "@/lib/contracts/interview/guided";

export function PurposeQuestion({ disabled, onChange }: { disabled?: boolean; onChange: (answer: string, purpose: typeof PURPOSES[number]) => void }) {
  const t = useTranslations("guided");
  const id = useId();
  const [purpose, setPurpose] = useState<typeof PURPOSES[number] | "">("");
  const [details, setDetails] = useState("");
  return <div className="flex flex-col gap-4">
    <Field id={`${id}-purpose`} label={t("purposeQuestion")} asGroup>
      <RadioGroup value={purpose} disabled={disabled} onValueChange={value => {
        const selected = value as typeof PURPOSES[number];
        setPurpose(selected);
        onChange(selected === "other" ? details : t(`purposes.${selected}`), selected);
      }}>
        {PURPOSES.map(value => <label key={value} htmlFor={`${id}-${value}`} className="flex cursor-pointer items-center gap-3 rounded-[var(--radius)] border border-stone-200 p-3 text-body text-stone-800 has-[[data-state=checked]]:border-ink-950">
          <RadioGroupItem id={`${id}-${value}`} value={value} />{t(`purposes.${value}`)}
        </label>)}
      </RadioGroup>
    </Field>
    {purpose === "other" && <Field id={`${id}-details`} label={t("purposeDetails")} required>
      <Input autoFocus maxLength={4000} disabled={disabled} value={details} onChange={event => {
        setDetails(event.target.value); onChange(event.target.value, "other");
      }} />
    </Field>}
  </div>;
}

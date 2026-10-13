"use client";
import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { createContractAction } from "@/actions/contracts";
import { Button } from "@/components/ui/button";
import { PurposeQuestion } from "@/components/contracts/purpose-question";
import { GuidedProgress } from "@/components/contracts/guided-interview";
import { DataTrustNote } from "@/components/contracts/data-trust-note";

export function DescribePanel() {
  const t = useTranslations("guided");
  const tErrors = useTranslations("errors");
  const tDescribe = useTranslations("dashboard.describe");
  const [answer, setAnswer] = useState("");
  const [state, formAction, pending] = useActionState(createContractAction, undefined);
  return <form action={formAction} className="flex max-w-2xl flex-col gap-5 p-5">
    <GuidedProgress score={0} ready={false} />
    <p className="text-body text-stone-600">{t("purposeHint")}</p>
    <PurposeQuestion disabled={pending} onChange={setAnswer} />
    <input type="hidden" name="guided" value="true" />
    <input type="hidden" name="firstMessage" value={answer} />
    {state?.contractId && <input type="hidden" name="contractId" value={state.contractId} />}
    {state?.formError && <p role="alert" className="text-helper text-state-error">{tErrors(state.formError)}</p>}
    {state?.startError && <p role="alert" className="text-helper text-state-error">{t(`errors.${state.startError}`)}</p>}
    {state?.fieldErrors?.firstMessage && <p role="alert" className="text-helper text-state-error">{t("errors.invalid")}</p>}
    <Button type="submit" disabled={pending || !answer.trim()}>{pending ? tDescribe("starting") : t("continue")}</Button>
    <p className="text-helper text-stone-600">{t("saved")}</p>
    <DataTrustNote claim="ai" />
  </form>;
}

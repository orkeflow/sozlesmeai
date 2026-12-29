"use client";

import { useActionState, useLayoutEffect, useRef, useState } from "react";
import { ArrowUp, Briefcase, FileText, Handshake, House, Plus, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";

import { createContractAction } from "@/actions/contracts";
import { Button } from "@/components/ui/button";

const SUGGESTIONS = [
  { id: "service", Icon: Handshake },
  { id: "rental", Icon: House },
  { id: "employment", Icon: Briefcase },
  { id: "nda", Icon: ShieldCheck },
] as const;

const ROW_CLASS =
  "flex w-full items-center gap-3 rounded-[var(--radius)] px-3 py-2.5 text-left text-body text-stone-600 outline-none transition-colors hover:bg-paper-100 hover:text-ink-950 focus-visible:ring-2 focus-visible:ring-brand-red-600 disabled:pointer-events-none disabled:opacity-50";

/**
 * Giriş kutusu: serbest metin, görüşmenin ilk cevabı olarak gider. Öneri
 * satırları yalnızca kutuyu doldurur; göndermek ücretli bir AI turu başlattığı
 * için kararı kullanıcı verir. Ekrandaki tek kırmızı öğe gönder düğmesidir.
 */
export function DescribePanel({
  templatesId,
  templatesOpen,
  onToggleTemplates,
}: {
  templatesId: string;
  templatesOpen: boolean;
  onToggleTemplates: () => void;
}) {
  const t = useTranslations("guided");
  const tErrors = useTranslations("errors");
  const tDescribe = useTranslations("dashboard.describe");
  const tNew = useTranslations("dashboard.newContract");
  const [answer, setAnswer] = useState("");
  const [state, formAction, pending] = useActionState(createContractAction, undefined);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const canSend = !pending && answer.trim().length > 0;

  // Kutu metinle birlikte büyür; üst sınırı CSS'teki max-h koyar.
  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = "auto";
    input.style.height = `${input.scrollHeight}px`;
  }, [answer]);

  const error = state?.formError
    ? tErrors(state.formError)
    : state?.startError
      ? t(`errors.${state.startError}`)
      : state?.fieldErrors?.firstMessage
        ? t("errors.invalid")
        : null;

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="guided" value="true" />
      {state?.contractId && <input type="hidden" name="contractId" value={state.contractId} />}

      <div className="flex items-end gap-1 rounded-xl border border-stone-400 bg-paper-50 p-2 shadow-card transition-colors focus-within:border-ink-950 focus-within:ring-1 focus-within:ring-ink-950">
        <Button
          type="button"
          variant="ghost"
          className="w-10 px-0"
          aria-label={tNew("templatesToggle")}
          aria-expanded={templatesOpen}
          aria-controls={templatesId}
          onClick={onToggleTemplates}
        >
          <Plus aria-hidden="true" />
        </Button>
        <textarea
          ref={inputRef}
          name="firstMessage"
          rows={1}
          maxLength={4000}
          value={answer}
          readOnly={pending}
          aria-label={tDescribe("promptLabel")}
          aria-invalid={error ? true : undefined}
          aria-describedby="describe-status"
          placeholder={tDescribe("promptPlaceholder")}
          onChange={(event) => setAnswer(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            if (canSend) event.currentTarget.form?.requestSubmit();
          }}
          className="max-h-48 min-w-0 flex-1 resize-none bg-transparent px-1 py-2 text-body text-stone-800 outline-none placeholder:text-stone-600"
        />
        <Button
          type="submit"
          className="w-10 rounded-full px-0"
          aria-label={tDescribe("start")}
          disabled={!canSend}
        >
          <ArrowUp aria-hidden="true" />
        </Button>
      </div>

      <div id="describe-status" className="px-3 text-helper">
        {error && !pending ? (
          <p role="alert" className="text-state-error">
            {error}
          </p>
        ) : (
          <p aria-live="polite" className="text-stone-600">
            {pending ? tDescribe("starting") : t("saved")}
          </p>
        )}
      </div>

      <ul>
        {SUGGESTIONS.map(({ id, Icon }) => (
          <li key={id}>
            <button
              type="button"
              disabled={pending}
              className={ROW_CLASS}
              onClick={() => {
                setAnswer(t(`purposes.${id}`));
                inputRef.current?.focus();
              }}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              {t(`purposes.${id}`)}
            </button>
          </li>
        ))}
        <li className="mt-1 border-t border-stone-200 pt-1">
          <button
            type="button"
            aria-expanded={templatesOpen}
            aria-controls={templatesId}
            className={ROW_CLASS}
            onClick={onToggleTemplates}
          >
            <FileText className="size-4 shrink-0" aria-hidden="true" />
            {tNew("templatesToggle")}
          </button>
        </li>
      </ul>
    </form>
  );
}

"use client";

import * as React from "react";
import { Send } from "lucide-react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { FieldInputType, InterviewMessageKey } from "@/lib/contracts/interview";

/**
 * design.md §8 sol paneli — sohbetle AYNI görsel dil (`bg-ink-950`, AI mesajı
 * `ink-800`, kullanıcı mesajı `brand-red-700`), üstüne görüşmeye özgü iki şey:
 * soru için `inputType`a uygun girdi ve eksik bilgi uyarısı.
 *
 * Yeni renk YOK: eksik/uyarı kutusu design.md §8'in istediği `#FFF4D6` /
 * `#8A5A00` değerlerini `--color-state-warning-surface` ve
 * `--color-state-warning-text` üzerinden alıyor (globals.css'te zaten var).
 */

export type InterviewTurn = { id: string; role: "engine" | "user"; text: string };

export type InterviewQuestion = {
  text: string;
  field: string | null;
  inputType: FieldInputType;
  options?: readonly { value: string; labelKey: InterviewMessageKey }[];
};

/** Boolean DEĞİL — `/review` ve `/suggest`in `OperationError`ünün genişletilmişi. */
export type InterviewError = "credits" | "limit" | "stale" | "generic" | null;

function AnswerInput({
  question,
  disabled,
  demoted,
  onSubmit,
}: {
  question: InterviewQuestion | null;
  disabled: boolean;
  /** Ekranın birincil aksiyonu başka yerde ("Taslağı oluştur") — bkz. InterviewPanel. */
  demoted: boolean;
  onSubmit: (value: string) => void;
}) {
  const t = useTranslations("dashboard.interview");
  const [value, setValue] = React.useState("");

  const submit = (raw?: string) => {
    const next = (raw ?? value).trim();
    if (!next || disabled) return;
    onSubmit(next);
    setValue("");
  };

  const inputType = question?.inputType ?? "text";

  if (inputType === "boolean") {
    return (
      <div className="flex gap-2">
        <Button variant="onDark" disabled={disabled} onClick={() => submit(t("booleanYes"))}>
          {t("booleanYes")}
        </Button>
        <Button variant="onDark" disabled={disabled} onClick={() => submit(t("booleanNo"))}>
          {t("booleanNo")}
        </Button>
      </div>
    );
  }

  if (inputType === "single_select" && question?.options?.length) {
    return (
      <div className="flex items-end gap-2">
        <Select
          value={value}
          disabled={disabled}
          onChange={(e) => setValue(e.target.value)}
          className="flex-1"
          aria-label={question.text}
        >
          <option value="">{t("selectPlaceholder")}</option>
          {question.options.map((o) => (
            <option key={o.value} value={t(o.labelKey)}>
              {t(o.labelKey)}
            </option>
          ))}
        </Select>
        <Button variant="onDark" disabled={disabled || !value} onClick={() => submit()}>
          {t("send")}
        </Button>
      </div>
    );
  }

  const htmlType = inputType === "date" ? "date" : inputType === "number" ? "number" : "text";
  const singleLine = inputType !== "text";

  return (
    <div className="flex items-end gap-2">
      {singleLine ? (
        <input
          type={htmlType}
          value={value}
          disabled={disabled}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              submit();
            }
          }}
          placeholder={t("answerPlaceholder")}
          className="h-10 flex-1 rounded-[var(--radius)] border border-ink-800 bg-ink-900 px-3 text-body text-paper-50 outline-none placeholder:text-stone-400 focus-visible:ring-2 focus-visible:ring-brand-red-600 disabled:opacity-50"
        />
      ) : (
        <textarea
          value={value}
          disabled={disabled}
          rows={2}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder={t("answerPlaceholder")}
          className="flex-1 resize-none rounded-[var(--radius)] border border-ink-800 bg-ink-900 px-3 py-2 text-body text-paper-50 outline-none placeholder:text-stone-400 focus-visible:ring-2 focus-visible:ring-brand-red-600 disabled:opacity-50"
        />
      )}
      <button
        type="button"
        onClick={() => submit()}
        disabled={disabled || !value.trim()}
        aria-label={t("send")}
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-[var(--radius)] outline-none focus-visible:ring-2 focus-visible:ring-brand-red-600 disabled:opacity-50",
          demoted
            ? "border border-stone-200/40 text-paper-50 hover:bg-paper-50/10"
            : "bg-brand-red-600 text-paper-50 hover:bg-brand-red-700",
        )}
      >
        <Send className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

function InterviewPanel({
  turns,
  question,
  questionCount,
  maxQuestions,
  pending,
  error,
  disabled,
  demoteSend,
  onAnswer,
}: {
  turns: InterviewTurn[];
  question: InterviewQuestion | null;
  questionCount: number;
  maxQuestions: number;
  pending: boolean;
  error: InterviewError;
  disabled: boolean;
  /**
   * design.md §3/§5: EKRANDA TEK BİRİNCİL AKSİYON. Görüşme hazır duruma
   * geldiğinde sağ paneldeki "Taslağı oluştur" kırmızıya dönüyor; o anda
   * gönder düğmesi de kırmızı kalsaydı kullanıcı aynı ekranda iki kırmızı
   * CTA görürdü. Girdi KAPANMIYOR (kullanıcı bilgi eklemeye devam
   * edebilmeli), yalnızca düğme ikincil çizgiye iniyor.
   */
  demoteSend: boolean;
  onAnswer: (text: string) => void;
}) {
  const t = useTranslations("dashboard.interview");
  const scrollRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [turns, pending]);

  return (
    <div className="flex h-full w-full flex-col bg-ink-950">
      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
        {turns.length === 0 && !pending && <p className="text-body text-stone-400">{t("intro")}</p>}

        {turns.map((turn) => (
          <div key={turn.id} className={cn("flex", turn.role === "user" ? "justify-end" : "justify-start")}>
            <div
              className={cn(
                "max-w-[85%] rounded-[var(--radius)] px-3.5 py-2.5 text-body whitespace-pre-wrap text-paper-50",
                turn.role === "user" ? "bg-brand-red-700" : "bg-ink-800",
              )}
            >
              {turn.text}
            </div>
          </div>
        ))}

        {pending && (
          <div className="flex justify-start">
            <div className="rounded-[var(--radius)] bg-ink-800 px-3.5 py-2.5 text-body text-paper-50">
              {t("thinking")}
            </div>
          </div>
        )}

        {error === "generic" && <p className="text-helper text-brand-red-500">{t("errors.generic")}</p>}
        {error === "limit" && <p className="text-helper text-brand-red-500">{t("errors.limit")}</p>}
        {error === "stale" && <p className="text-helper text-brand-red-500">{t("errors.stale")}</p>}
        {error === "credits" && (
          <p className="text-helper text-brand-red-500">
            {t("errors.credits")}{" "}
            <Link href="/settings" className="text-paper-50 underline underline-offset-2">
              {t("errors.creditsLink")}
            </Link>
          </p>
        )}
      </div>

      <div className="shrink-0 border-t border-ink-800 p-3">
        {question && (
          <div className="mb-2.5">
            <p className="text-helper text-stone-400">
              {t("questionCounter", { count: questionCount, max: maxQuestions })}
            </p>
            <p className="mt-1 text-body font-medium text-paper-50">{question.text}</p>
          </div>
        )}
        {/* `key`: soru değişince bileşen yeniden kuruluyor ve kutuda önceki
            cevap kalmıyor. Effect içinde setState etmenin (ve bir render
            fazladan harcamanın) yerine React'ın kendi sıfırlama yolu. */}
        <AnswerInput
          key={question?.field ?? "free"}
          question={question}
          disabled={disabled || pending}
          demoted={demoteSend}
          onSubmit={onAnswer}
        />
      </div>
    </div>
  );
}

export { InterviewPanel };

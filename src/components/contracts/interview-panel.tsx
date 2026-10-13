"use client";

import * as React from "react";
import { Send } from "lucide-react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { DataTrustNote } from "@/components/contracts/data-trust-note";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { FieldInputType, InterviewMessageKey } from "@/lib/contracts/interview";

/**
 * Görüşme ekranının SOL SÜTUNU, tamamı: konuşma balonları, olgu listeleri ve
 * altta kaymayan bir aksiyon çubuğu. Sağ sütun artık A4 belge önizlemesi
 * olduğu için (bkz. interview-workspace.tsx) hazırlık çubuğu, eksik alan
 * listeleri ve "Taslağı oluştur" düğmesi `interview-progress.tsx`ten BURAYA
 * taşındı; o dosya kaldırıldı.
 *
 * design.md §8 sol paneli — sohbetle AYNI görsel dil (`bg-ink-950`, AI mesajı
 * `ink-800`, kullanıcı mesajı `brand-red-700`), üstüne görüşmeye özgü iki şey:
 * soru için `inputType`a uygun girdi ve eksik bilgi uyarısı.
 *
 * Landing demosu bu sütunu AÇIK zeminde çiziyor; burası koyu kalıyor çünkü
 * design.md §8 sol paneli bağlayıcı biçimde `ink-950` olarak tanımlıyor ve bu
 * bir marka yüzeyi, karanlık tema değil — `dark:` varyantı kullanılmıyor.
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
export type InterviewError = "limit" | "stale" | "generic" | null;

export type ReadinessField = { id: string; labelKey: string };

export type FactItem = { id: string; label: string; value: string };

/**
 * Üç liste, üç ayrı iddia — tek bir "toplanan bilgiler" yığını bunları
 * karıştırırdı:
 * - `extracted`: ilk mesajdan çıkarılanlar. Mount anındaki anlık görüntüden
 *   türetiliyor, `source` alanından DEĞİL: `mergeInterviewStep` her olguyu
 *   `ai_extraction` damgalıyor, yani sonraki cevaplar da bu kaynağa düşüyor
 *   ve liste "ilk mesajından" başlığını yalanlardı.
 * - `defaults`: `system_default` — ürünün "varsaydığımı söylerim" sözü.
 * - `collected`: görüşme sırasında cevaplananlar.
 */
export type FactGroups = { extracted: FactItem[]; defaults: FactItem[]; collected: FactItem[] };

export type InterviewPhase = "prompt" | "interview" | "generating" | "done";

/** Açık bir çelişki (spec §11): hangi alan, hangi değerler. */
export type ContradictionItem = { id: string; label: string; values: string[] };

/** `/draft` 400 `not_ready` ayrı: "tekrar dene" orada doğru cevap değil. */
export type DraftError = "failed" | "notReady" | null;

function fieldLabel(
  t: ReturnType<typeof useTranslations<"dashboard.interview">>,
  field: ReadinessField,
): string {
  // Model registry'nin tanımadığı bir alan kimliği üretebilir; o zaman ham
  // kimliğe düşülür: izin listesi asla eksiksiz olamaz.
  if (!field.labelKey) return field.id;
  return t(field.labelKey as InterviewMessageKey);
}

/** Koyu zeminde `dt/dd` çifti; boşsa hiç çizilmez. */
function FactList({ title, items }: { title: string; items: FactItem[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <p className="text-helper font-semibold tracking-wider text-stone-400 uppercase">{title}</p>
      <dl className="mt-2 space-y-1.5">
        {items.map((item) => (
          <div key={item.id} className="flex gap-3 text-helper">
            <dt className="min-w-[8rem] shrink-0 text-stone-400">{item.label}</dt>
            <dd className="flex-1 text-paper-50">{item.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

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
          aria-label={question?.text ?? t("answerPlaceholder")}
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
          aria-label={question?.text ?? t("answerPlaceholder")}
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

/** `prompt` fazı — yalnızca bu değişiklikten önce açılmış ya da ilk turu
 *  başarısız olmuş sözleşmeler buraya düşer; olağan giriş `/contracts/new`. */
function PromptComposer({ disabled, onSubmit }: { disabled: boolean; onSubmit: (v: string) => void }) {
  const tDescribe = useTranslations("dashboard.describe");
  const [value, setValue] = React.useState("");

  return (
    <div className="space-y-3">
      <Textarea
        value={value}
        rows={5}
        maxLength={4000}
        disabled={disabled}
        onChange={(e) => setValue(e.target.value)}
        placeholder={tDescribe("promptPlaceholder")}
        aria-label={tDescribe("promptLabel")}
        className="border-ink-800 bg-ink-900 text-paper-50 focus-visible:ring-offset-ink-950"
      />
      <Button
        className="w-full"
        disabled={disabled || value.trim().length === 0}
        onClick={() => {
          onSubmit(value.trim());
          setValue("");
        }}
      >
        {disabled ? tDescribe("starting") : tDescribe("start")}
      </Button>
    </div>
  );
}

function InterviewPanel({
  phase,
  turns,
  question,
  questionCount,
  maxQuestions,
  pending,
  error,
  disabled,
  demoteSend,
  onAnswer,
  score,
  requiredComplete,
  blockers,
  warnings,
  facts,
  contradictions,
  capped,
  canDraftAnyway,
  generating,
  draftError,
  onGenerateDraft,
  onOpenContract,
}: {
  phase: InterviewPhase;
  turns: InterviewTurn[];
  question: InterviewQuestion | null;
  questionCount: number;
  maxQuestions: number;
  pending: boolean;
  error: InterviewError;
  disabled: boolean;
  /**
   * design.md §3/§5: EKRANDA TEK BİRİNCİL AKSİYON. Görüşme hazır duruma
   * geldiğinde aşağıdaki "Taslağı oluştur" kırmızıya dönüyor; o anda gönder
   * düğmesi de kırmızı kalsaydı kullanıcı aynı ekranda iki kırmızı CTA
   * görürdü. Girdi KAPANMIYOR (kullanıcı bilgi eklemeye devam edebilmeli),
   * yalnızca düğme ikincil çizgiye iniyor.
   */
  demoteSend: boolean;
  onAnswer: (text: string) => void;
  score: number;
  requiredComplete: boolean;
  blockers: ReadinessField[];
  warnings: ReadinessField[];
  facts: FactGroups;
  contradictions: ContradictionItem[];
  capped: boolean;
  /** Tur hakkı bitti: soru sınırı değil, ama taslak yine de yazılabilir. */
  canDraftAnyway: boolean;
  generating: boolean;
  draftError: DraftError;
  onGenerateDraft: () => void;
  onOpenContract: () => void;
}) {
  const t = useTranslations("dashboard.interview");
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const percent = Math.round(score * 100);

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [turns, pending]);

  return (
    <div className="flex h-full w-full flex-col bg-ink-950">
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
        {turns.length === 0 && !pending && <p className="text-body text-stone-400">{t("intro")}</p>}

        <div className="space-y-3">
          {turns.map((turn) => (
            <div
              key={turn.id}
              className={cn("flex", turn.role === "user" ? "justify-end" : "justify-start")}
            >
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
        </div>

        {error === "generic" && <p className="text-helper text-brand-red-500">{t("errors.generic")}</p>}
        {error === "limit" && <p className="text-helper text-brand-red-500">{t("errors.limit")}</p>}
        {error === "stale" && <p className="text-helper text-brand-red-500">{t("errors.stale")}</p>}

        {capped && !requiredComplete && (
          <div className="rounded-[var(--radius)] bg-state-warning-surface px-3.5 py-3">
            <p className="text-body font-medium text-state-warning-text">{t("cappedTitle")}</p>
            <p className="mt-1 text-helper text-state-warning-text">{t("cappedBody")}</p>
          </div>
        )}

        {contradictions.length > 0 && phase !== "done" && (
          <div>
            <p className="text-helper font-semibold tracking-wider text-stone-400 uppercase">
              {t("contradictionsTitle")}
            </p>
            <ul className="mt-2 space-y-1">
              {contradictions.map((c) => (
                <li
                  key={c.id}
                  className="rounded-[var(--radius)] bg-state-warning-surface px-3 py-1.5 text-helper text-state-warning-text"
                >
                  {c.label}: <span data-numeric>{c.values.join(" / ")}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {blockers.length > 0 && phase !== "done" && (
          <div>
            <p className="text-helper font-semibold tracking-wider text-stone-400 uppercase">
              {t("blockersTitle")}
            </p>
            <ul className="mt-2 space-y-1">
              {blockers.map((f) => (
                <li
                  key={f.id}
                  className="rounded-[var(--radius)] bg-state-warning-surface px-3 py-1.5 text-helper text-state-warning-text"
                >
                  {fieldLabel(t, f)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {warnings.length > 0 && phase !== "done" && (
          <div>
            <p className="text-helper font-semibold tracking-wider text-stone-400 uppercase">
              {t("warningsTitle")}
            </p>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {warnings.map((f) => (
                <li
                  key={f.id}
                  className="rounded-[var(--radius)] border border-stone-200/40 px-2.5 py-1 text-helper text-stone-400"
                >
                  {fieldLabel(t, f)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {(facts.extracted.length > 0 || facts.defaults.length > 0 || facts.collected.length > 0) && (
          <div className="space-y-4 border-t border-ink-800 pt-4">
            <FactList title={t("extractedTitle")} items={facts.extracted} />
            <FactList title={t("defaultsTitle")} items={facts.defaults} />
            <FactList title={t("collectedTitle")} items={facts.collected} />
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-ink-800 p-3">
        {phase === "prompt" && <PromptComposer disabled={disabled || pending} onSubmit={onAnswer} />}

        {phase === "interview" && (
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between text-helper text-stone-400">
                <span>{t("readinessTitle")}</span>
                <span data-numeric>{t("readinessValue", { score: percent })}</span>
              </div>
              <Progress
                value={percent}
                className="mt-1.5 bg-ink-800"
                indicatorClassName={requiredComplete ? "bg-state-success" : "bg-paper-50"}
              />
            </div>

            {question && (
              <div>
                <p className="text-helper text-stone-400" data-numeric>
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

            {(requiredComplete || capped || canDraftAnyway) && (
              <>
                {requiredComplete && <p className="text-body text-paper-50">{t("readyTitle")}</p>}
                {draftError === "failed" && (
                  <p className="text-helper text-brand-red-500">{t("errors.draftFailed")}</p>
                )}
                {draftError === "notReady" && (
                  <p className="text-helper text-brand-red-500">{t("errors.notReady")}</p>
                )}
                <Button className="w-full" disabled={disabled || generating} onClick={onGenerateDraft}>
                  {t("generateDraft")}
                </Button>
              </>
            )}
          </div>
        )}

        {phase === "generating" && (
          <p className="py-1 text-center text-helper text-stone-400">{t("generating")}</p>
        )}

        {phase === "done" && (
          <div className="space-y-3">
            <p className="text-body text-paper-50">{t("savedTitle")}</p>
            <Button className="w-full" onClick={onOpenContract}>
              {t("openContract")}
            </Button>
            <Button variant="onDark" className="w-full" asChild>
              <Link href="/contracts/new">{t("newContract")}</Link>
            </Button>
          </div>
        )}

        {phase !== "done" && (
          <>
            <p className="mt-3 text-helper leading-relaxed text-stone-400">{t("disclaimer")}</p>
            <DataTrustNote claim="ai" tone="dark" compact className="mt-2" />
          </>
        )}
      </div>
    </div>
  );
}

export { InterviewPanel };

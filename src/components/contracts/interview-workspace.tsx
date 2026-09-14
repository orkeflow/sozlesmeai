"use client";

import * as React from "react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";

import {
  InterviewPanel,
  type InterviewError,
  type InterviewQuestion,
  type InterviewTurn,
} from "@/components/contracts/interview-panel";
import { InterviewProgress, type ReadinessField } from "@/components/contracts/interview-progress";
import {
  computeReadiness,
  getField,
  toContractTypeCode,
  MAX_INTERVIEW_QUESTIONS,
  type InterviewState,
} from "@/lib/contracts/interview";
import type { AppLocale } from "@/i18n/routing";

/**
 * Görüşme ekranının orkestratörü — `contract-workspace.tsx`in görüşme
 * aşamasındaki karşılığı. Aynı iki panelli yerleşim (design.md §8, §11):
 * masaüstünde yan yana, mobilde tek kolon + sekme.
 *
 * `contract-workspace.tsx`teki `chatError` boolean'ı BURADA TEKRARLANMIYOR:
 * hata durumu baştan bir union (`InterviewError`), çünkü 402 (kredi bitti),
 * 429 (tur hakkı doldu) ve 409 (state eskidi) kullanıcının yapacağı şey
 * bakımından birbirinden farklı ve hiçbirinde "tekrar dene" doğru cevap değil.
 */

type TurnResponse = {
  revision: number;
  status: InterviewState["status"];
  contractType: string | null;
  question: { text: string; field: string | null; inputType: InterviewQuestion["inputType"] } | null;
  readiness: {
    score: number;
    requiredComplete: boolean;
    blockers: ReadinessField[];
    warnings: ReadinessField[];
  };
  questionCount: number;
  maxQuestions: number;
};

function InterviewWorkspace({
  contractId,
  locale,
  canEdit,
  initialState,
  initialRevision,
}: {
  contractId: string;
  locale: AppLocale;
  canEdit: boolean;
  initialState: InterviewState;
  initialRevision: number;
}) {
  const t = useTranslations("dashboard.interview");
  const router = useRouter();

  const [state, setState] = React.useState(initialState);
  const [revision, setRevision] = React.useState(initialRevision);
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<InterviewError>(null);
  const [generating, setGenerating] = React.useState(false);
  const [draftError, setDraftError] = React.useState(false);
  const [mobileTab, setMobileTab] = React.useState<"interview" | "progress">("interview");

  const [turns, setTurns] = React.useState<InterviewTurn[]>(() =>
    initialState.transcript.map((entry, i) => ({ id: `t-${i}`, role: entry.role, text: entry.text })),
  );

  const code = toContractTypeCode(state.contractType);

  /**
   * Sunucudan gelen readiness yetkili; ama ilk render'da (henüz hiç tur
   * atılmamışken) sunucu yanıtı yok, o yüzden aynı SAF motor istemcide
   * çalışıyor. Motorun `document-model.ts` gibi React'sız ve server-only'siz
   * tutulmasının sebebi tam olarak bu.
   */
  const localReadiness = React.useMemo(() => computeReadiness(code, state), [code, state]);
  const [serverReadiness, setServerReadiness] = React.useState<TurnResponse["readiness"] | null>(null);

  const readiness = serverReadiness ?? {
    score: localReadiness.score,
    requiredComplete: localReadiness.requiredComplete,
    blockers: localReadiness.blockers.map((f) => ({ id: f.id, labelKey: f.labelKey })),
    warnings: localReadiness.warnings.map((f) => ({ id: f.id, labelKey: f.labelKey })),
  };

  const [question, setQuestion] = React.useState<InterviewQuestion | null>(() => {
    const { lastQuestion, lastQuestionField } = initialState.interview;
    if (!lastQuestion || !lastQuestionField) return null;
    const field = getField(toContractTypeCode(initialState.contractType), lastQuestionField);
    return {
      text: lastQuestion,
      field: lastQuestionField,
      inputType: field?.inputType ?? "text",
      options: field?.options,
    };
  });

  const [questionCount, setQuestionCount] = React.useState(initialState.interview.questionCount);
  const [maxQuestions, setMaxQuestions] = React.useState(MAX_INTERVIEW_QUESTIONS);
  const capped = questionCount >= maxQuestions;

  const facts = React.useMemo(
    () =>
      Object.entries(state.facts).map(([id, fact]) => {
        const field = getField(code, id);
        return {
          id,
          label: field ? t(field.labelKey) : id,
          value:
            typeof fact.value === "string" ? fact.value : JSON.stringify(fact.value),
        };
      }),
    [state.facts, code, t],
  );

  const answer = async (text: string) => {
    setError(null);
    setPending(true);
    setTurns((prev) => [...prev, { id: `local-${Date.now()}`, role: "user", text }]);

    try {
      const res = await fetch(`/api/contracts/${contractId}/interview`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer: text, locale, revision }),
      });
      const data = (await res.json()) as TurnResponse & { error?: string };

      if (!res.ok) {
        // Her non-2xx'i tek boolean'a indirme hatası BURADA TEKRARLANMIYOR.
        const code = data?.error;
        setError(
          code === "insufficient_credits"
            ? "credits"
            : code === "operation_limit_reached"
              ? "limit"
              : code === "stale_state" || code === "state_unreadable"
                ? "stale"
                : "generic",
        );
        return;
      }

      setRevision(data.revision);
      setServerReadiness(data.readiness);
      setQuestionCount(data.questionCount);
      setMaxQuestions(data.maxQuestions);
      setState((prev) => ({
        ...prev,
        status: data.status,
        contractType: data.contractType,
      }));

      if (data.question) {
        const field = getField(toContractTypeCode(data.contractType), data.question.field ?? "");
        setQuestion({
          text: data.question.text,
          field: data.question.field,
          inputType: data.question.inputType,
          options: field?.options,
        });
        setTurns((prev) => [
          ...prev,
          { id: `engine-${Date.now()}`, role: "engine", text: data.question!.text },
        ]);
      } else {
        setQuestion(null);
      }
    } catch {
      setError("generic");
    } finally {
      setPending(false);
    }
  };

  const generateDraft = async () => {
    setDraftError(false);
    setGenerating(true);
    try {
      const res = await fetch(`/api/contracts/${contractId}/draft`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        if (data?.error === "insufficient_credits") setError("credits");
        else setDraftError(true);
        return;
      }
      // Taslak yazıldı: `contracts.current_version_id` artık dolu, yani sayfa
      // yeniden yüklendiğinde mevcut sözleşme ekranına düşecek. Burada yerel
      // state'e taslak koymuyoruz — tek doğruluk kaynağı sunucu.
      router.refresh();
    } catch {
      setDraftError(true);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="flex h-[70dvh] min-h-[520px] flex-col overflow-hidden rounded-[var(--radius)] border border-stone-200 lg:h-[78dvh] lg:flex-row">
      <div className="flex border-b border-stone-200 bg-paper-50 lg:hidden">
        {(["interview", "progress"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setMobileTab(tab)}
            className={
              mobileTab === tab
                ? "flex-1 border-b-2 border-brand-red-600 py-2.5 text-center text-body font-medium text-ink-950"
                : "flex-1 border-b-2 border-transparent py-2.5 text-center text-body text-stone-600"
            }
          >
            {tab === "interview" ? t("title") : t("readinessTitle")}
          </button>
        ))}
      </div>

      <div className={`min-h-0 lg:flex lg:w-3/5 lg:shrink-0 ${mobileTab === "interview" ? "flex-1" : "hidden lg:flex"}`}>
        <InterviewPanel
          turns={turns}
          question={question}
          questionCount={questionCount}
          maxQuestions={maxQuestions}
          pending={pending}
          error={error}
          disabled={!canEdit}
          demoteSend={readiness.requiredComplete || capped}
          onAnswer={answer}
        />
      </div>

      <div className={`min-h-0 flex-1 ${mobileTab === "progress" ? "flex-1" : "hidden lg:flex"}`}>
        <InterviewProgress
          score={readiness.score}
          requiredComplete={readiness.requiredComplete}
          blockers={readiness.blockers}
          warnings={readiness.warnings}
          facts={facts}
          capped={capped}
          generating={generating}
          draftError={draftError}
          canEdit={canEdit}
          onGenerateDraft={generateDraft}
        />
      </div>
    </div>
  );
}

export { InterviewWorkspace };

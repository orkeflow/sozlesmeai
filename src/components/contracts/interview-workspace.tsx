"use client";

import * as React from "react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";

import {
  InterviewPanel,
  type ContradictionItem,
  type DraftError,
  type FactGroups,
  type FactItem,
  type InterviewError,
  type InterviewPhase,
  type InterviewQuestion,
  type InterviewTurn,
  type ReadinessField,
} from "@/components/contracts/interview-panel";
import { DocumentPreview } from "@/components/templates/document-preview";
import { GuidedWorkspace } from "./guided-workspace";
import {
  computeReadiness,
  decideNextStep,
  getField,
  toContractTypeCode,
  MAX_INTERVIEW_QUESTIONS,
  type InterviewDecision,
  type InterviewState,
  type JsonValue,
} from "@/lib/contracts/interview";
import type { ContractSection } from "@/lib/contracts/schema";
import type { AppLocale } from "@/i18n/routing";

/**
 * Görüşme ekranının orkestratörü — `contract-workspace.tsx`in görüşme
 * aşamasındaki karşılığı, ama artık landing tezgâhıyla (`demo-ai-panel.tsx`)
 * AYNI YERLEŞİMDE: solda görüşme, sağda gerçek A4 belge. Eskiden sağ sütun bir
 * "hazırlık" paneliydi, yani kullanıcı görüşme boyunca ürettiği belgeyi hiç
 * görmüyordu; o panelin parçaları sol sütunun aksiyon çubuğuna taşındı.
 *
 * DÖRT FAZ: `prompt → interview → generating → done`.
 *
 * `prompt` olağan giriş DEĞİL — ilk cümle `/contracts/new`in "Anlatarak"
 * sekmesinde yazılıyor ve ilk tur sunucuda, yönlendirmeden önce koşuyor
 * (bkz. `createContractAction` ve `lib/ai/interview-turn.ts`). Bu faz iki
 * durum için duruyor: bu değişiklikten önce açılmış sözleşmeler ve ilk turu
 * başarısız olup yine de yaratılmış olanlar. Silinmesi onları çıkmaza sokardı.
 *
 * `contract-workspace.tsx`teki `chatError` boolean'ı BURADA TEKRARLANMIYOR:
 * hata durumu baştan bir union (`InterviewError`), çünkü 429 (tur hakkı
 * doldu) ve 409 (state eskidi) kullanıcının yapacağı şey
 * bakımından birbirinden farklı ve hiçbirinde "tekrar dene" doğru cevap değil.
 */

/** Maddelerin sağdaki belgeye tek tek düşme aralığı. */
const REVEAL_MS = 150;

type TurnResponse = {
  revision: number;
  status: InterviewState["status"];
  contractType: string | null;
  decision: InterviewDecision["kind"];
  facts: Record<string, JsonValue>;
  contradictions: { fields: string[]; values: JsonValue[] }[];
  question: {
    kind: "field" | "clarify";
    text: string;
    field: string | null;
    inputType: InterviewQuestion["inputType"];
  } | null;
  readiness: {
    score: number;
    requiredComplete: boolean;
    blockers: ReadinessField[];
    warnings: ReadinessField[];
  };
  questionCount: number;
  maxQuestions: number;
};

function LegacyInterviewWorkspace({
  contractId,
  contractTitle,
  locale,
  canEdit,
  initialState,
  initialRevision,
}: {
  contractId: string;
  contractTitle: string;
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
  const [draftError, setDraftError] = React.useState<DraftError>(null);
  const [mobileTab, setMobileTab] = React.useState<"interview" | "preview">("interview");

  const [turns, setTurns] = React.useState<InterviewTurn[]>(() =>
    initialState.transcript.map((entry, i) => ({ id: `t-${i}`, role: entry.role, text: entry.text })),
  );

  const [phase, setPhase] = React.useState<InterviewPhase>(() =>
    initialState.transcript.length === 0 && initialState.interview.questionCount === 0
      ? "prompt"
      : "interview",
  );

  /** Taslak üretilince sağ sütuna madde madde düşen bölümler. */
  const [sections, setSections] = React.useState<ContractSection[]>([]);

  /**
   * Zamanlayıcı kimlikleri SABİT bir ref dizisinde. Dizi kimliği hiçbir yerde
   * yeniden atanmıyor; atanırsa unmount temizliği eski diziyi boşaltır ve
   * sonradan kurulan zamanlayıcılar kaçar.
   */
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([]);
  React.useEffect(() => {
    const ids = timers.current;
    return () => {
      for (const id of ids) clearTimeout(id);
      ids.length = 0;
    };
  }, []);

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
    // Son soru bir netleştirmeyse (spec §11) serbest metin — rota da öyle
    // döndürüyor; alanın kendi girdi tipi iki değerden birini seçtirmez.
    const clarifying = initialState.ambiguities.some(
      (a) => !a.resolved && a.clarified && a.fields.includes(lastQuestionField),
    );
    const field = clarifying
      ? undefined
      : getField(toContractTypeCode(initialState.contractType), lastQuestionField);
    return {
      text: lastQuestion,
      field: lastQuestionField,
      inputType: field?.inputType ?? "text",
      options: field?.options,
    };
  });

  const [questionCount, setQuestionCount] = React.useState(initialState.interview.questionCount);
  const [maxQuestions, setMaxQuestions] = React.useState(MAX_INTERVIEW_QUESTIONS);

  /**
   * "Soru sınırı" artık sayaçtan değil MOTORUN KARARINDAN: sorulacak alan
   * kalmadığında da `capped` dönüyor ve o durumda da taslak yazılabilir
   * (bkz. `/draft`in kapısı). İlk render'da aynı saf motor istemcide koşuyor.
   */
  const [decision, setDecision] = React.useState<InterviewDecision["kind"]>(
    () => decideNextStep(toContractTypeCode(initialState.contractType), initialState).kind,
  );
  const capped = decision === "capped";

  const [contradictions, setContradictions] = React.useState<TurnResponse["contradictions"]>(() =>
    initialState.ambiguities
      .filter((a) => !a.resolved)
      .map((a) => ({ fields: a.fields, values: a.values })),
  );

  /**
   * "İlk mesajından çıkarıldı" listesi bu kümeden türetiliyor — `fact.source`
   * DEĞİL. `mergeInterviewStep` her olguyu `ai_extraction` damgalıyor, yani
   * kaynağa bakan bir filtre sonraki cevapları da bu listeye koyar ve başlık
   * yalan söylerdi. Mount anındaki state ise tam olarak ilk turun çıktısı.
   *
   * `useRef` DEĞİL `useState`: bu küme render sırasında okunuyor ve bir ref'i
   * render'da okumak React'ın kendi kuralını çiğniyor (`react-hooks/refs`).
   * Tembel başlatıcı da tam olarak bunun için var — küme bir kez türetiliyor
   * ve bir daha değişmiyor, yani yeniden render tetiklemesi de gerekmiyor.
   */
  const [initialFactIds] = React.useState(() => new Set(Object.keys(initialState.facts)));

  const facts: FactGroups = React.useMemo(() => {
    const groups: FactGroups = { extracted: [], defaults: [], collected: [] };
    for (const [id, fact] of Object.entries(state.facts)) {
      const field = getField(code, id);
      const item: FactItem = {
        id,
        label: field ? t(field.labelKey) : id,
        value: typeof fact.value === "string" ? fact.value : JSON.stringify(fact.value),
      };
      if (fact.source === "system_default") groups.defaults.push(item);
      else if (initialFactIds.has(id)) groups.extracted.push(item);
      else groups.collected.push(item);
    }
    return groups;
  }, [state.facts, code, t, initialFactIds]);

  /** Açık çelişkiler, panelin okuyacağı biçimde: alan etiketi + değerler. */
  const contradictionItems: ContradictionItem[] = React.useMemo(
    () =>
      contradictions.map((c, i) => ({
        id: `${c.fields.join("+")}-${i}`,
        label: c.fields
          .map((id) => {
            const field = getField(code, id);
            return field ? t(field.labelKey) : id;
          })
          .join(", "),
        values: c.values.map((v) => (typeof v === "string" ? v : JSON.stringify(v))),
      })),
    [contradictions, code, t],
  );

  const answer = async (text: string) => {
    setError(null);
    setPending(true);
    setPhase("interview");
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
          code === "operation_limit_reached"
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
      setDecision(data.decision);
      setContradictions(data.contradictions);
      // Olgular her turda sunucudan: bu olmadan "Toplanan bilgiler" listesi
      // sayfa yenilenene kadar boş kalıyordu. Kaynak/güven bilgisi yanıtta
      // yok; bilinen olgununki korunuyor, yenisi `ai_extraction` — sunucuda da
      // öyle damgalanıyor (`mergeInterviewStep`).
      setState((prev) => ({
        ...prev,
        status: data.status,
        contractType: data.contractType,
        facts: Object.fromEntries(
          Object.entries(data.facts).map(([id, value]) => [
            id,
            { ...(prev.facts[id] ?? { source: "ai_extraction" as const, confidence: 1 }), value },
          ]),
        ),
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
    setDraftError(null);
    setGenerating(true);
    setPhase("generating");
    setSections([]);
    try {
      const res = await fetch(`/api/contracts/${contractId}/draft`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale }),
      });
      const data = (await res.json()) as { error?: string; sections?: ContractSection[] };
      if (!res.ok) {
        setDraftError(data?.error === "not_ready" ? "notReady" : "failed");
        setPhase("interview");
        return;
      }

      /**
       * Taslak ZATEN KAYITLI: `/draft`, `create_contract_version`i kendi
       * transaction'ında çağırıyor. Burada `router.refresh()` ÇAĞRILMIYOR —
       * çağrılsaydı sunucu sürüm satırını görür, ekran `ContractWorkspace`e
       * atlar ve `done` fazı hiç görünmezdi. Yenileme "Düzenlemeye geç"e
       * bırakıldı.
       *
       * Maddeler tek tek düşüyor. Veri o anda elde — bu bir sunum tercihi,
       * bir yükleme taklidi değil: "Oluşturuluyor…" satırı gerçek ağ
       * beklemesi boyunca duruyor, burası ondan sonrası.
       */
      const full = data.sections ?? [];
      if (full.length === 0) {
        setPhase("done");
        return;
      }
      full.forEach((section, index) => {
        timers.current.push(
          setTimeout(
            () => {
              setSections((prev) => [...prev, section]);
              if (index === full.length - 1) setPhase("done");
            },
            REVEAL_MS * (index + 1),
          ),
        );
      });
    } catch {
      setDraftError("failed");
      setPhase("interview");
    } finally {
      setGenerating(false);
    }
  };

  /** Sunucu sürüm satırını görür ve ekranı `ContractWorkspace`e devreder. */
  const openContract = () => router.refresh();

  return (
    <div className="flex min-h-0 flex-col overflow-hidden rounded-[var(--radius)] border border-stone-200 lg:h-[40rem] lg:flex-row">
      <div className="flex border-b border-stone-200 bg-paper-50 lg:hidden">
        {(["interview", "preview"] as const).map((tab) => (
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
            {tab === "interview" ? t("tabConversation") : t("tabPreview")}
          </button>
        ))}
      </div>

      {/* `lg:flex-none` ŞART: mobilde tek kolonu doldurmak için `flex-1`
          veriliyor, ama `flex-1` = `flex: 1 1 0%` ve o `flex-basis: 0`
          masaüstünde `lg:w-2/5`i eziyor — iki sütun 50/50 oluyordu.
          `lg:shrink-0` bunu engellemiyor: küçülmeyi durduruyor, BÜYÜMEYİ
          değil. Ölçülen sonuç: düzeltmeden önce sol sütun 559px, sonra 448px
          (1120px kapsayıcının 2/5'i). */}
      <div
        className={`min-h-0 lg:flex lg:w-2/5 lg:flex-none lg:border-r lg:border-stone-200 ${
          mobileTab === "interview" ? "flex-1" : "hidden lg:flex"
        }`}
      >
        <InterviewPanel
          phase={phase}
          turns={turns}
          question={question}
          questionCount={questionCount}
          maxQuestions={maxQuestions}
          pending={pending}
          error={error}
          disabled={!canEdit}
          demoteSend={readiness.requiredComplete || capped || error === "limit"}
          onAnswer={answer}
          score={readiness.score}
          requiredComplete={readiness.requiredComplete}
          blockers={readiness.blockers}
          warnings={readiness.warnings}
          facts={facts}
          contradictions={contradictionItems}
          capped={capped}
          // Tur hakkı bittiğinde (429) de taslak yazılabilir — `/draft`in
          // kapısı aynı durumu `interview_turn` kotasından okuyor.
          canDraftAnyway={error === "limit"}
          generating={generating}
          draftError={draftError}
          onGenerateDraft={generateDraft}
          onOpenContract={openContract}
        />
      </div>

      {/* Filigran YOK: `watermark` hiç geçilmiyor, varsayılanı `false`.
          Marka yalnızca landing demosunun çıktısında duruyor. */}
      <div
        className={`h-[32rem] min-h-0 lg:h-auto lg:flex-1 ${
          mobileTab === "preview" ? "flex-1" : "hidden lg:flex"
        }`}
      >
        {sections.length > 0 ? (
          <DocumentPreview title={contractTitle} sections={sections} />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-paper-100 p-8">
            <p className="max-w-xs text-center text-helper leading-relaxed text-stone-600">
              {t("previewEmpty")}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function InterviewWorkspace(props: React.ComponentProps<typeof LegacyInterviewWorkspace>) {
  return props.initialState.guided ? <GuidedWorkspace {...props} /> : <LegacyInterviewWorkspace {...props} />;
}
export { InterviewWorkspace };

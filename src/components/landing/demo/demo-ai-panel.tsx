"use client";

import * as React from "react";
import { RotateCcw, Send } from "lucide-react";
import { useTranslations } from "next-intl";

import { DocumentPreview } from "@/components/templates/document-preview";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import type { AppLocale } from "@/i18n/routing";
import {
  computeReadiness,
  decideNextStep,
  getField,
  getFields,
  MAX_INTERVIEW_QUESTIONS,
  type InterviewField,
  type InterviewState,
} from "@/lib/contracts/interview";
import type { ContractSection } from "@/lib/contracts/schema";
import {
  applyDemoAnswer,
  factText,
  formatFactValue,
  renderDemoSections,
  seedScenarioState,
} from "@/lib/demo/render";
import {
  DEMO_SCENARIOS,
  getScenario,
  matchScenario,
  type DemoScenario,
  type DemoScenarioId,
} from "@/lib/demo/scenarios";
import { cn, cnType } from "@/lib/utils";

/**
 * Demonun YZ yolu (design.md §6.5).
 *
 * Görüşmenin KARAR VEREN yarısı gerçek: soru sırası `decideNextStep`,
 * hazırlık yüzdesi `computeReadiness`, "aynı şeyi iki kez sorma" kilidi
 * `nextAskableFields` — hepsi `src/lib/contracts/interview/` içindeki saf
 * motordan, sunucudaki `/interview` rotasının kullandığı fonksiyonların
 * aynısı. Senaryolu olan yalnızca modele düşen iki iş: cevaptan olgu çıkarmak
 * ve nihai taslak metnini yazmak (bkz. `lib/demo/scenarios.ts`).
 *
 * Hiçbir ağ çağrısı, hiçbir oturum, hiçbir kayıt yok — yenilemede her şey
 * gider. Kabul edilen bedel bu; karşılığında anonim ziyaretçi başına sağlayıcı
 * maliyeti ve istek hızı sınırı sorunu hiç doğmuyor.
 */

const REVEAL_MS = 220;

type Phase = "prompt" | "interview" | "generating" | "done";

/** Motorun soracağı alan + o alan için gösterilecek soru cümlesi. */
type DemoQuestion = { field: InterviewField; text: string };

type Turn = { role: "engine" | "user"; text: string };

function ConversationTurn({ role, text }: { role: "engine" | "user"; text: string }) {
  return (
    <div className={cn("flex", role === "user" ? "justify-end" : "justify-start")}>
      <p
        className={cnType(
          "text-body",
          "max-w-[85%] rounded-[var(--radius)] px-3.5 py-2.5 leading-relaxed",
          role === "user"
            ? "bg-ink-900 text-paper-50"
            : "border border-stone-200 bg-paper-100 text-stone-800",
        )}
      >
        {text}
      </p>
    </div>
  );
}

type FactItem = { label: string; value: string };

function FactList({ title, items }: { title: string; items: readonly FactItem[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <p className="text-helper font-semibold uppercase tracking-wider text-stone-600">{title}</p>
      <dl className="mt-2 space-y-1.5">
        {items.map((item) => (
          <div key={item.label} className="flex gap-3 text-helper">
            <dt className="min-w-[8rem] shrink-0 text-stone-600">{item.label}</dt>
            <dd className="flex-1 text-stone-800">{item.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function DemoAiPanel({ locale }: { locale: AppLocale }) {
  const t = useTranslations("demo");
  const tInterview = useTranslations("dashboard.interview");
  const tTemplates = useTranslations("dashboard.templates");

  const [phase, setPhase] = React.useState<Phase>("prompt");
  const [prompt, setPrompt] = React.useState("");
  /**
   * Örnek çipinden gelen seçim. Çip kullanıldığında hangi senaryonun
   * istendiği KESİN olarak bilinir; anahtar kelime eşleştirmesine düşmek
   * gereksiz bir tahmin katmanı olurdu ve bir kez yanlış çalıştı da —
   * İngilizce kira örneğinde "lease/rent" kelimelerinin hiçbiri geçmiyor.
   * Kullanıcı metni elle değiştirdiği anda seçim düşer.
   */
  const [picked, setPicked] = React.useState<DemoScenarioId | null>(null);
  const [scenario, setScenario] = React.useState<DemoScenario | null>(null);
  const [state, setState] = React.useState<InterviewState | null>(null);
  const [answer, setAnswer] = React.useState("");
  const [conversation, setConversation] = React.useState<Turn[]>([]);
  const [sections, setSections] = React.useState<ContractSection[]>([]);

  // Dizi kimliği sabit tutulur (reset'te de yeniden atanmaz), yoksa bu temizlik
  // eski diziyi boşaltır ve reset sonrası kurulan zamanlayıcılar kaçar.
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([]);
  React.useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const code = scenario?.contractTypeCode ?? null;

  /** alan kimliği → etiket. Ürünün kendi sözlüğü; demo için ikinci bir liste yok. */
  const fieldLabels = React.useMemo(() => {
    const labels: Record<string, string> = {};
    for (const field of getFields(code)) labels[field.id] = tInterview(field.labelKey);
    return labels;
  }, [code, tInterview]);

  const readiness = React.useMemo(
    () => (state ? computeReadiness(code, state) : null),
    [code, state],
  );

  /**
   * Motorun kararı — üç dal: sor / hazır / soru sınırına takıldı. Üçüncüsü
   * demoda pratikte görünmez (boş cevap gönderilemiyor) ama ele alınmak
   * ZORUNDA: `decideNextStep` "capped" döndüğünde ortada ne soru ne de
   * "hazır" durumu olur, ve dal yazılmazsa panel çıkmaza girerdi.
   */
  const decision = React.useMemo(
    () => (state && phase === "interview" ? decideNextStep(code, state) : null),
    [state, phase, code],
  );

  const question: DemoQuestion | null = React.useMemo(() => {
    if (!decision || decision.kind !== "ask" || !scenario) return null;
    const key = scenario.questionKeys[decision.field.id];
    return {
      field: decision.field,
      // Senaryonun yazılı sorusu yoksa (registry'ye yeni alan eklenmişse)
      // etiketten kurulan jenerik kalıba düşülür — demo tıkanmaz.
      text: key
        ? t(key)
        : t("ai.questionFallback", { label: fieldLabels[decision.field.id] ?? decision.field.id }),
    };
  }, [decision, scenario, t, fieldLabels]);

  const ready = decision?.kind === "ready";
  const capped = decision?.kind === "capped";

  const start = () => {
    const text = prompt.trim();
    if (!text) return;
    const chosen = picked ? getScenario(picked) : matchScenario(text);
    setScenario(chosen);
    setState(seedScenarioState(chosen, locale));
    setPhase("interview");
  };

  const submitAnswer = () => {
    const value = answer.trim();
    if (!value || !state || !question) return;
    setConversation((prev) => [
      ...prev,
      { role: "engine", text: question.text },
      // Balonda belgedeki biçim gösterilir: tarih girdisi "2026-11-01" verir,
      // belge "1 Kasım 2026" yazar; ikisinin ayrışması kullanıcıya cevabının
      // başka bir şeye dönüştüğünü düşündürür.
      { role: "user", text: formatFactValue(question.field.inputType, value, locale) },
    ]);
    setState(applyDemoAnswer(state, question.field, value));
    setAnswer("");
  };

  const generate = () => {
    if (!scenario || !state) return;
    const missingPattern = String(tTemplates.raw("builder.fieldPlaceholder"));
    const full = renderDemoSections(scenario, state, locale, fieldLabels, missingPattern);

    setPhase("generating");
    setSections([]);
    full.forEach((section, index) => {
      timers.current.push(
        setTimeout(() => {
          setSections((prev) => [...prev, section]);
          if (index === full.length - 1) setPhase("done");
        }, REVEAL_MS * (index + 1)),
      );
    });
  };

  const reset = () => {
    timers.current.forEach(clearTimeout);
    timers.current.length = 0;
    setPhase("prompt");
    setPrompt("");
    setPicked(null);
    setScenario(null);
    setState(null);
    setAnswer("");
    setConversation([]);
    setSections([]);
  };

  /**
   * "İlk mesajından çıkarıldı" listesi BU KÜMEDEN türetiliyor, `fact.source`
   * alanından DEĞİL — `interview-workspace.tsx`teki gerekçenin aynısı:
   * `mergeInterviewStep` her olguyu `ai_extraction` damgalıyor, yani kaynağa
   * bakan bir filtre sonraki cevapları da bu listeye koyar ve başlık yalan
   * söylerdi (ölçüldü: kira senaryosunda 4 olgu, üç cevap sonrası 7 oluyordu).
   *
   * Gerçek panel mount anındaki anlık görüntüyü kullanıyor; burada o çalışmaz,
   * çünkü panel `state === null` ile mount oluyor ve tohum ancak `start()`te
   * atılıyor. Senaryonun kendi `extracted` listesi zaten tam olarak bu kümenin
   * tanımı, üstelik `reset()`te `scenario` null'a döndüğü için kendiliğinden
   * temizleniyor — ayrı bir state tutulsaydı orada elle sıfırlanması gerekirdi.
   */
  const seededFactIds = React.useMemo(
    () => new Set((scenario?.extracted[locale] ?? []).map((seed) => seed.field)),
    [scenario, locale],
  );

  /** Üç liste, üç ayrı iddia — `interview-panel.tsx`teki `FactGroups`in aynısı. */
  const factGroups = React.useMemo(() => {
    const groups: Record<"extracted" | "defaults" | "collected", FactItem[]> = {
      extracted: [],
      defaults: [],
      collected: [],
    };
    if (!state) return groups;

    for (const [id, fact] of Object.entries(state.facts)) {
      const item: FactItem = {
        label: fieldLabels[id] ?? id,
        // Belgedekiyle AYNI iki adım (`renderDemoSections`): önce `factText`,
        // sonra `formatFactValue`. Ham `String(fact.value)` tarihi
        // "2026-10-01" basıyordu, oysa hemen üstündeki sohbet balonu aynı
        // tarihi "1 Ekim 2026" yazıyor — tek ekranda iki biçim görünüyordu.
        value: formatFactValue(getField(code, id)?.inputType, factText(fact.value), locale),
      };
      // Sıra yük taşıyor: önce kaynak, sonra tohum kümesi, kalan toplanandır.
      // Ziyaretçi bir varsayılanı cevaplarsa olgu böylece "toplanan"a düşer;
      // kaynak kontrolü sona alınsaydı yanlış kutuya girerdi.
      if (fact.source === "system_default") groups.defaults.push(item);
      else if (seededFactIds.has(id)) groups.extracted.push(item);
      else groups.collected.push(item);
    }

    return groups;
  }, [state, code, fieldLabels, seededFactIds, locale]);

  return (
    <div className="flex min-h-0 flex-col lg:h-[40rem] lg:flex-row">
      <div className="flex min-h-0 flex-col border-b border-stone-200 bg-paper-50 lg:w-2/5 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {phase === "prompt" ? (
            <>
              <p className="text-body leading-relaxed text-stone-800">{t("ai.intro")}</p>
              <div className="flex flex-wrap gap-2">
                {DEMO_SCENARIOS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setPrompt(t(item.promptKey));
                      setPicked(item.id);
                    }}
                    className="rounded-full border border-stone-200 bg-paper-100 px-3 py-1.5 text-helper text-stone-600 transition-colors hover:bg-paper-50"
                  >
                    {t(item.labelKey)}
                  </button>
                ))}
              </div>
              <Textarea
                value={prompt}
                onChange={(event) => {
                  setPrompt(event.target.value);
                  setPicked(null);
                }}
                placeholder={t("ai.promptPlaceholder")}
                rows={5}
                aria-label={t("ai.promptLabel")}
              />
            </>
          ) : null}

          {phase !== "prompt" && state ? (
            <>
              <div className="space-y-3">
                {conversation.map((turn, index) => (
                  <ConversationTurn key={index} role={turn.role} text={turn.text} />
                ))}
                {question ? <ConversationTurn role="engine" text={question.text} /> : null}
              </div>

              {ready || capped ? (
                <p className="rounded-[var(--radius)] border border-stone-200 bg-paper-100 px-3.5 py-2.5 text-body text-stone-800">
                  {ready ? tInterview("readyTitle") : t("ai.capped")}
                </p>
              ) : null}

              <div className="space-y-4 border-t border-stone-200 pt-4">
                <FactList title={t("ai.extractedTitle")} items={factGroups.extracted} />
                <FactList title={t("ai.defaultsTitle")} items={factGroups.defaults} />
                <FactList title={t("ai.collectedTitle")} items={factGroups.collected} />
              </div>
            </>
          ) : null}
        </div>

        <div className="border-t border-stone-200 p-4">
          {phase === "prompt" ? (
            <Button className="w-full" onClick={start} disabled={prompt.trim().length === 0}>
              {t("ai.start")}
            </Button>
          ) : null}

          {phase === "interview" && readiness ? (
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between text-helper text-stone-600">
                  <span>{tInterview("readinessTitle")}</span>
                  <span data-numeric>
                    {tInterview("readinessValue", { score: Math.round(readiness.score * 100) })}
                  </span>
                </div>
                <Progress value={Math.round(readiness.score * 100)} className="mt-1.5" />
              </div>

              {question ? (
                <>
                  <p className="text-helper text-stone-600" data-numeric>
                    {tInterview("questionCounter", {
                      count: state ? state.interview.questionCount + 1 : 1,
                      max: MAX_INTERVIEW_QUESTIONS,
                    })}
                  </p>
                  <div className="flex items-end gap-2">
                    <Input
                      type={question.field.inputType === "date" ? "date" : "text"}
                      value={answer}
                      onChange={(event) => setAnswer(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          submitAnswer();
                        }
                      }}
                      placeholder={tInterview("answerPlaceholder")}
                      aria-label={question.text}
                      className="flex-1"
                    />
                    <Button
                      variant="secondary"
                      onClick={submitAnswer}
                      disabled={answer.trim().length === 0}
                    >
                      <Send aria-hidden="true" />
                      {tInterview("send")}
                    </Button>
                  </div>
                </>
              ) : null}

              {ready || capped ? (
                <Button className="w-full" onClick={generate}>
                  {tInterview("generateDraft")}
                </Button>
              ) : null}
            </div>
          ) : null}

          {phase === "generating" ? (
            <p className="text-center text-helper text-stone-600">{tInterview("generating")}</p>
          ) : null}

          {phase === "done" ? (
            <Button variant="ghost" className="w-full" onClick={reset}>
              <RotateCcw aria-hidden="true" />
              {t("ai.restart")}
            </Button>
          ) : null}
        </div>
      </div>

      <div className="h-[32rem] min-h-0 lg:h-auto lg:flex-1">
        {sections.length > 0 && scenario ? (
          <DocumentPreview title={scenario.title[locale]} sections={sections} watermark />
        ) : (
          <div className="flex h-full items-center justify-center bg-paper-100 p-8">
            <p className="max-w-xs text-center text-helper leading-relaxed text-stone-600">
              {t("ai.previewEmpty")}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

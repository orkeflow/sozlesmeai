import type { AppLocale } from "@/i18n/routing";
import {
  documentIntlLocale,
  formatDocumentDate,
} from "@/lib/contracts/document-model";
import {
  emptyInterviewState,
  getField,
  type Fact,
  type FieldInputType,
  type InterviewField,
  type InterviewState,
} from "@/lib/contracts/interview";
import { mergeInterviewStep } from "@/lib/contracts/interview";
import type { ContractSection } from "@/lib/contracts/schema";

import type { DemoScenario } from "./scenarios";

/**
 * Demo senaryosu + görüşme state'i → `ContractSection[]`.
 *
 * `renderTemplateSections` ile aynı disiplin ve aynı `{{token}}` sözleşmesi:
 * SAF tutulur, `next-intl` bağımlılığı yoktur, çözülmüş etiketler dışarıdan
 * girer. Şablon sürümü doğrudan kullanılamadı çünkü o `TemplateField[]`
 * (form alanı: grup, placeholder, maxLength) üzerinden çalışıyor; buradaki
 * girdi `InterviewField` (olgu gereksinimi) ve iki tipin biçim enum'ları
 * farklı — `TemplateFieldType` ile `FieldInputType`.
 */

const TOKEN = /\{\{(\w+)\}\}/g;

/**
 * `<input type="date">` "YYYY-MM-DD" verir. YEREL gece yarısına sabitlenir:
 * `formatDocumentDate` yerel saat dilimini kullanıyor, UTC'ye sabitlemek
 * negatif ofsetli bir tarayıcıda tarihi bir gün geri kaydırırdı.
 */
function formatIsoDate(raw: string, locale: AppLocale): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (!match) return raw;
  const parsed = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(parsed.getTime())) return raw;
  return formatDocumentDate(parsed, locale);
}

/**
 * Kullanıcı serbest metin yazıyor ("18.000 TL", "aylık 4500"). Sayıya
 * çevrilemeyen değer OLDUĞU GİBİ kalır — belgeye kullanıcının cümlesi girer,
 * uydurulmuş bir biçim değil.
 */
function formatAmount(raw: string, locale: AppLocale): string {
  const value = raw.trim();
  if (!/^[\d.,\s]+$/.test(value)) return value;
  const parsed = Number(value.replace(/[.\s]/g, "").replace(",", "."));
  if (!Number.isFinite(parsed)) return value;
  return new Intl.NumberFormat(documentIntlLocale(locale)).format(parsed);
}

export function formatFactValue(
  inputType: FieldInputType | undefined,
  raw: string,
  locale: AppLocale,
): string {
  const value = raw.trim();
  if (!value) return value;
  switch (inputType) {
    case "date":
      return formatIsoDate(value, locale);
    case "currency":
    case "number":
      return formatAmount(value, locale);
    default:
      return value;
  }
}

export function factText(value: Fact["value"]): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (value && typeof value === "object" && !Array.isArray(value) && typeof value.amount === "number") {
    return `${value.amount.toLocaleString("tr-TR")} ${value.currency === "TRY" ? "TL" : value.currency ?? ""}`.trim();
  }
  return "";
}

/**
 * Senaryonun açılış state'i — "modelin ilk mesajdan çıkardığı" olgular ve
 * ürünün varsayılanları. `source` ayrımı gerçek şemanın kendi ayrımı
 * (`FACT_SOURCES`) ve panel iki listeyi ayrı başlıklarla gösteriyor: çıkarılan
 * bilgi ile varsayılan aynı şey değil.
 */
export function seedScenarioState(scenario: DemoScenario, locale: AppLocale): InterviewState {
  const base = emptyInterviewState(locale);
  const facts: Record<string, Fact> = {};

  for (const seed of scenario.extracted[locale]) {
    facts[seed.field] = { value: seed.value, source: "ai_extraction", confidence: 0.9 };
  }
  for (const seed of scenario.defaults[locale]) {
    facts[seed.field] = { value: seed.value, source: "system_default", confidence: 0.6 };
  }

  return {
    ...base,
    status: "interviewing",
    contractType: scenario.contractTypeCode,
    contractTypeConfidence: 1,
    jurisdiction: { country: "TR", city: null },
    facts,
  };
}

/**
 * Bir cevabın state'e işlenmesi. Gerçek rotanın yaptığının aynısı, tek farkı
 * `InterviewStep`i modelin değil senaryonun üretmesi — birleştirme yine
 * `mergeInterviewStep` (soru sayacı, sorulmuş alan listesi ve transkript
 * orada tutuluyor).
 */
export function applyDemoAnswer(
  state: InterviewState,
  field: InterviewField,
  answer: string,
): InterviewState {
  return mergeInterviewStep(
    state,
    {
      contractTypeCode: null,
      contractTypeConfidence: state.contractTypeConfidence,
      jurisdictionCountry: null,
      jurisdictionCity: null,
      extractedFacts: [{ field: field.id, valueJson: JSON.stringify(answer), confidence: 1 }],
      parties: [],
      ambiguities: [],
      assumptions: [],
      // `questionText` null: gerçek rotada buraya BİR SONRAKİ soru yazılır
      // (LLM çağrısı merge'den önce onu da üretmiş olur). Demoda sonraki soru
      // ancak merge'den SONRA hesaplanabildiği için cevaplanmış soruyu buraya
      // yazmak transkripti ters sıraya sokardı; konuşma listesi panelde ayrıca
      // tutuluyor.
      questionText: null,
      questionField: field.id,
    },
    { kind: "field", field },
    answer,
  );
}

export function renderDemoSections(
  scenario: DemoScenario,
  state: InterviewState,
  locale: AppLocale,
  /** alan kimliği → çözülmüş etiket (`dashboard.interview.fields.*`). */
  fieldLabels: Readonly<Record<string, string>>,
  /** "[{label} girilmedi]" kalıbı — şablon yolundakiyle aynı mesaj. */
  missingPattern: string,
): ContractSection[] {
  const sections: ContractSection[] = [];

  for (const article of scenario.articles[locale] ?? scenario.articles.tr) {
    const missing: string[] = [];

    const body = article.body.replace(TOKEN, (_match, id: string) => {
      const label = fieldLabels[id] ?? id;
      const raw = factText(state.facts[id]?.value);
      if (raw.trim()) {
        return formatFactValue(getField(scenario.contractTypeCode, id)?.inputType, raw, locale);
      }
      // FR-04: eksik bilgi UYDURULMAZ. Belgede yumuşak yer tutucu, uyarı
      // `ContractSection.missing` üzerinden — ikisi de şablon yolunun aynısı.
      if (!missing.includes(label)) missing.push(label);
      return missingPattern.replace("{label}", label);
    });

    sections.push({
      key: article.key,
      title: article.title,
      body,
      status: "draft",
      missing,
      // Belgedeki "AI son değiştirdi" vurgusu bir ÖNCEKİ sürümle karşılaştırma
      // ister; demoda önceki sürüm yok, dolayısıyla hiçbir bölüm vurgulanmaz.
      lastEditedBy: "ai",
    });
  }

  return sections;
}

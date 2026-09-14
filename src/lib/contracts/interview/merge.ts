import type { ContractTypeCode } from "./codes";
import type { InterviewField } from "./fields";
import type { Ambiguity, Assumption, Fact, InterviewState, JsonValue, Party } from "./state";

/**
 * Bir görüşme turunun state'e uygulanması — SAF. Rota bunu çağırıp sonucu
 * jsonb'ye yazıyor.
 *
 * Modelden gelen şey `interviewStepInputSchema`ten geçmiş ham adım; buradaki
 * iş onu güvenli biçimde birleştirmek. İki şey BİLEREK modele bırakılmıyor:
 * `status` (readiness'ten türüyor) ve hangi alanın sorulduğu (motor seçiyor,
 * rota `resolveQuestionField` ile doğruluyor).
 */

/** Tür tespitinin kesinleşme eşiği. Altındaysa tür null kalır ve tekrar denenir. */
export const CONTRACT_TYPE_CONFIDENCE_THRESHOLD = 0.7;

export type InterviewStep = {
  contractTypeCode: ContractTypeCode | null;
  contractTypeConfidence: number;
  jurisdictionCountry: string | null;
  jurisdictionCity: string | null;
  extractedFacts: readonly { field: string; valueJson: string; confidence: number }[];
  parties: readonly Party[];
  ambiguities: readonly { type: Ambiguity["type"]; fields: string[]; valuesJson: string[] }[];
  assumptions: readonly {
    field: string;
    valueJson: string;
    reason: string;
    requiresConfirmation: boolean;
  }[];
  questionText: string | null;
  questionField: string | null;
};

/**
 * Model `valueJson`u JSON olarak yazmalı ama her zaman yazmaz — "5000 TL"
 * gibi düz bir string gelirse `JSON.parse` fırlatır. Böyle bir durumda olguyu
 * ATMAK yanlış olurdu (kullanıcının verdiği gerçek bir bilgi), o yüzden ham
 * string olarak saklanıyor.
 */
function parseValue(valueJson: string): JsonValue {
  try {
    return JSON.parse(valueJson) as JsonValue;
  } catch {
    return valueJson;
  }
}

function sameAmbiguity(a: Ambiguity, fields: readonly string[], type: Ambiguity["type"]): boolean {
  return a.type === type && a.fields.length === fields.length && a.fields.every((f, i) => f === fields[i]);
}

export function mergeInterviewStep(
  prev: InterviewState,
  step: InterviewStep,
  /** Motorun seçtiği (ve rotanın doğruladığı) alan; soru sorulmuyorsa null. */
  askedField: InterviewField | null,
  /** Kullanıcının bu turdaki cevabı — transkripte girer. */
  userAnswer: string,
): InterviewState {
  const facts: Record<string, Fact> = { ...prev.facts };
  for (const f of step.extractedFacts) {
    if (!f.field.trim()) continue;
    facts[f.field] = {
      value: parseValue(f.valueJson),
      source: "ai_extraction",
      confidence: f.confidence,
    };
  }

  // Yeni çelişkiler eklenir; aynı alan kümesi için zaten kayıtlı olan
  // ikizlenmez. Kullanıcı bu turda o alanı yeniden cevapladıysa çelişki
  // ÇÖZÜLMÜŞ sayılır — netleştirme sorusu soruldu ve cevaplandı.
  const answeredNow = new Set(step.extractedFacts.map((f) => f.field));
  const ambiguities: Ambiguity[] = prev.ambiguities.map((a) =>
    !a.resolved && a.fields.some((f) => answeredNow.has(f)) ? { ...a, resolved: true } : a,
  );
  for (const incoming of step.ambiguities) {
    if (ambiguities.some((a) => !a.resolved && sameAmbiguity(a, incoming.fields, incoming.type))) continue;
    ambiguities.push({
      type: incoming.type,
      fields: [...incoming.fields],
      values: incoming.valuesJson.map(parseValue),
      resolved: false,
    });
  }

  // Varsayımlar alan başına tekil: aynı alan için yeni bir varsayım eskisini
  // değiştirir, yoksa eklenir.
  const assumptions: Assumption[] = [...prev.assumptions];
  for (const incoming of step.assumptions) {
    const next: Assumption = {
      field: incoming.field,
      value: parseValue(incoming.valueJson),
      reason: incoming.reason,
      requiresConfirmation: incoming.requiresConfirmation,
      confirmed: false,
    };
    const index = assumptions.findIndex((a) => a.field === incoming.field);
    if (index >= 0) assumptions[index] = next;
    else assumptions.push(next);
  }

  // Tür bir kez kesinleştikten sonra GERİ ALINMIYOR: her tur yeniden tartışmak
  // soru listesini ortada değiştirir ve sorulmuş alanlar anlamsızlaşır.
  const contractType =
    prev.contractType ??
    (step.contractTypeCode && step.contractTypeConfidence >= CONTRACT_TYPE_CONFIDENCE_THRESHOLD
      ? step.contractTypeCode
      : null);

  return {
    ...prev,
    contractType,
    contractTypeConfidence: prev.contractType
      ? prev.contractTypeConfidence
      : step.contractTypeConfidence,
    jurisdiction: {
      country: prev.jurisdiction.country ?? step.jurisdictionCountry,
      city: prev.jurisdiction.city ?? step.jurisdictionCity,
    },
    // Taraflar TAM liste olarak geliyor (artımlı değil), ama model boş
    // döndürdüyse bilineni silme.
    parties: step.parties.length > 0 ? [...step.parties] : prev.parties,
    facts,
    ambiguities,
    assumptions,
    interview: {
      questionCount: prev.interview.questionCount + (askedField ? 1 : 0),
      lastQuestion: askedField ? step.questionText : null,
      lastQuestionField: askedField?.id ?? null,
      askedFields: askedField && !prev.interview.askedFields.includes(askedField.id)
        ? [...prev.interview.askedFields, askedField.id]
        : prev.interview.askedFields,
    },
    transcript: [
      ...prev.transcript,
      { role: "user" as const, text: userAnswer },
      ...(askedField && step.questionText
        ? [{ role: "engine" as const, text: step.questionText }]
        : []),
    ].slice(-40), // prompt'u sınırsız büyütme; state zaten tüm olguları taşıyor
  };
}

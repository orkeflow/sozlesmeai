import { isContractTypeCode, type ContractTypeCode } from "./codes";
import { compareFields, type InterviewField } from "./fields";
import type { AskedTarget } from "./merge";
import { getField, getFields } from "./registry";
import { MAX_INTERVIEW_QUESTIONS, type Ambiguity, type InterviewState } from "./state";

/**
 * Görüşmenin karar veren yarısı — SAF. LLM yok, DB yok, React yok.
 *
 * Bölünme kasıtlı (plan kararı 4): hangi alanın sorulacağına burası karar
 * verir, LLM yalnızca (a) cevaptan olgu çıkarır, (b) seçilen alanın sorusunu
 * sözleşmenin dilinde yazar. Böylece readiness, blocker listesi ve soru
 * sınırı deterministik, sunucuda zorlanabilir ve LLM'siz sınanabilir olur;
 * modelin uyduracak alanı daralır.
 */

export type Readiness = {
  /** 0..1. Zorunlular ağır basar — önerilenlerin tamamı skoru tek başına taşımaz. */
  score: number;
  requiredComplete: boolean;
  /** Eksik ZORUNLU alanlar — taslağı bloke eder (spec §16). */
  blockers: readonly InterviewField[];
  /** Eksik ÖNERİLEN alanlar — bloke etmez, uyarı olarak gösterilir. */
  warnings: readonly InterviewField[];
  /** Çözülmemiş çelişkiler; bunlar da taslağı bloke eder (spec §11). */
  openAmbiguities: readonly Ambiguity[];
};

/** Boş string ve boş dizi "bilinmiyor" sayılır; `false` ve `0` GEÇERLİ cevaptır. */
function isAnswered(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

function answeredFieldIds(state: Pick<InterviewState, "facts">): Set<string> {
  const ids = new Set<string>();
  for (const [id, fact] of Object.entries(state.facts)) {
    if (isAnswered(fact.value)) ids.add(id);
  }
  return ids;
}

/** `contracts.contract_type` serbest metin (`text` kolonu); daraltılarak okunur. */
export function toContractTypeCode(value: string | null): ContractTypeCode | null {
  return value && isContractTypeCode(value) ? value : null;
}

export function computeReadiness(
  code: ContractTypeCode | null,
  state: Pick<InterviewState, "facts" | "ambiguities">,
): Readiness {
  const answered = answeredFieldIds(state);
  const fields = getFields(code);

  const blockers = fields
    .filter((f) => f.requirement === "required" && !answered.has(f.id))
    .sort(compareFields);
  const warnings = fields
    .filter((f) => f.requirement === "recommended" && !answered.has(f.id))
    .sort(compareFields);
  const openAmbiguities = state.ambiguities.filter((a) => !a.resolved);

  const required = fields.filter((f) => f.requirement === "required");
  const recommended = fields.filter((f) => f.requirement === "recommended");

  // Zorunlular skorun %80'i, önerilenler %20'si. Optional hiç sayılmaz —
  // spec §16: "eksik alan yalnızca düşük öncelikliyse ready olabilir".
  const requiredRatio =
    required.length === 0 ? 1 : (required.length - blockers.length) / required.length;
  const recommendedRatio =
    recommended.length === 0 ? 1 : (recommended.length - warnings.length) / recommended.length;
  const score = Math.round((requiredRatio * 0.8 + recommendedRatio * 0.2) * 100) / 100;

  return {
    score,
    requiredComplete: blockers.length === 0 && openAmbiguities.length === 0,
    blockers,
    warnings,
    openAmbiguities,
  };
}

/**
 * Sorulabilecek alanlar, spec §9 sırasıyla. Zaten sorulmuş veya zaten
 * cevaplanmış olanlar DIŞARIDA — §3.2 ("bilinen bilgiyi tekrar sorma") bu
 * ürünün tek çekirdek vaadi ve bunu prompt kuralına bırakmak yeterli değil.
 */
export function nextAskableFields(
  code: ContractTypeCode | null,
  state: Pick<InterviewState, "facts" | "interview">,
): readonly InterviewField[] {
  const answered = answeredFieldIds(state);
  const asked = new Set(state.interview.askedFields);
  return getFields(code)
    .filter((f) => f.requirement !== "optional" && !answered.has(f.id) && !asked.has(f.id))
    .sort(compareFields);
}

/** Motorun bir sonraki turda soracağı alan; yoksa sorulacak bir şey kalmamıştır. */
export function nextField(
  code: ContractTypeCode | null,
  state: Pick<InterviewState, "facts" | "interview">,
): InterviewField | null {
  return nextAskableFields(code, state)[0] ?? null;
}

/**
 * Modelin GERÇEKTEN sorduğu şeyi doğrular — kullanıcının bu turdaki cevabı
 * state'e İŞLENDİKTEN SONRA. Geçerli iki hedef var: netleştirilmemiş açık bir
 * çelişkinin alanı (→ `clarify`) ya da hâlâ sorulabilir bir alan (→ `field`).
 * Başka bir şeyse `null` döner ve çağıran modelin metnini KULLANMAZ.
 *
 * Neden birleştirmeden sonra: soru alanı model çağrısından ÖNCE seçildiğinde
 * kullanıcının o turdaki cevabını hesaba katamıyordu. Cevap yeni bir çelişki
 * doğurduğunda model (haklı olarak) netleştirme sordu, sunucu ise bunu
 * önceden seçtiği alanın sorusu diye kaydetti — o alan "soruldu" listesine
 * girip hiç cevaplanmadan atlandı (canlı test, 2026-09-28: zorunlu `tenant`).
 * Eskiden burada duran `resolveQuestionField` alanı değiştirip modelin
 * metnini koruyordu; metin ile kayıt işte orada kopuyordu.
 */
export function resolveAskedTarget(
  code: ContractTypeCode | null,
  state: Pick<InterviewState, "facts" | "interview" | "ambiguities">,
  proposedFieldId: string | null,
): AskedTarget | null {
  if (!proposedFieldId) return null;
  const index = state.ambiguities.findIndex(
    (a) => !a.resolved && !a.clarified && a.fields.includes(proposedFieldId),
  );
  if (index >= 0) {
    return { kind: "clarify", index, field: getField(code, proposedFieldId) ?? null };
  }
  const field = nextAskableFields(code, state).find((f) => f.id === proposedFieldId);
  return field ? { kind: "field", field } : null;
}

/** Karar bir soru gerektiriyorsa motorun kendi hedefi — modelin hedefi geçersizken kullanılır. */
export function decisionTarget(
  code: ContractTypeCode | null,
  decision: InterviewDecision,
): AskedTarget | null {
  if (decision.kind === "ask") return { kind: "field", field: decision.field };
  if (decision.kind === "clarify") {
    const field = decision.ambiguity.fields.map((id) => getField(code, id)).find(Boolean) ?? null;
    return { kind: "clarify", index: decision.index, field };
  }
  return null;
}

export function hasReachedQuestionCap(state: Pick<InterviewState, "interview">): boolean {
  return state.interview.questionCount >= MAX_INTERVIEW_QUESTIONS;
}

/**
 * Henüz netleştirme sorusu sorulmamış ilk açık çelişki. Dizideki konumu da
 * dönüyor: `mergeInterviewStep` hangi kaydı `clarified` işaretleyeceğini
 * buradan biliyor.
 */
export function nextClarification(
  state: Pick<InterviewState, "ambiguities">,
): { ambiguity: Ambiguity; index: number } | null {
  const index = state.ambiguities.findIndex((a) => !a.resolved && !a.clarified);
  return index >= 0 ? { ambiguity: state.ambiguities[index], index } : null;
}

/**
 * Görüşmenin bir sonraki adımı. Dört sonuç: soru sor, çelişkiyi netleştir,
 * taslağa geç, ya da soru sınırına takıldığımız hâlde hâlâ eksik var (spec
 * §15 — eksikleri özetle, kullanıcıya devam seçeneği sun).
 *
 * `clarify` (spec §11) yeni bir alan sormaktan ÖNCE gelir: çelişkili bir
 * değerin üstüne yeni sorular yığmak, kullanıcıya hangisinin geçerli olduğunu
 * hiç sormadan taslağı bloke etmek demekti. Netleştirme soru sayacına GİRMEZ
 * (`MAX_INTERVIEW_QUESTIONS` yeni alanları sayar); maliyet tavanı yine
 * `interview_turn` kotası (14 tur), ve her çelişki yalnızca bir kez sorulur.
 * Soru sınırından SONRA kontrol ediliyor: sınır dolduysa arayüz çelişkiyi
 * zaten listeliyor ve taslak onu yer tutucuyla yazıyor.
 */
export type InterviewDecision =
  | { kind: "ask"; field: InterviewField }
  | { kind: "clarify"; ambiguity: Ambiguity; index: number }
  | { kind: "ready" }
  | { kind: "capped"; blockers: readonly InterviewField[] };

export function decideNextStep(
  code: ContractTypeCode | null,
  state: Pick<InterviewState, "facts" | "ambiguities" | "interview">,
): InterviewDecision {
  const readiness = computeReadiness(code, state);
  if (readiness.requiredComplete) return { kind: "ready" };
  if (hasReachedQuestionCap(state)) return { kind: "capped", blockers: readiness.blockers };
  const clarification = nextClarification(state);
  if (clarification) return { kind: "clarify", ...clarification };
  const field = nextField(code, state);
  // Sorulabilecek alan kalmadıysa (hepsi soruldu ama cevaplanmadı) ısrar
  // etmek yerine eksik listesini göster — sonsuz görüşme yok.
  return field ? { kind: "ask", field } : { kind: "capped", blockers: readiness.blockers };
}

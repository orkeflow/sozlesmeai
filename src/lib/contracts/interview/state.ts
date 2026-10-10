import { z } from "zod";

import { routing, type AppLocale } from "@/i18n/routing";

/**
 * `contract_interviews.state` jsonb'sinin TEK kaynağı — `contract_versions`
 * için `src/lib/contracts/schema.ts` neyse bu da o.
 *
 * SAF: `server-only` yok, React yok. İstemcideki interview paneli de bu
 * tipleri okuyor (`document-model.ts` ile aynı disiplin).
 *
 * Spec §4'ten iki BİLİNÇLİ sapma:
 *
 * 1. `sessionId` yok — oturumun kimliği `contract_id`, ikinci bir kimlik
 *    senkronda tutulacak ikinci bir şey demek.
 * 2. `missingFields` ve `readiness` SAKLANMIYOR. İkisi de `facts` +
 *    registry'den türetiliyor; jsonb'ye yazılsalardı registry'nin ilk
 *    değişiminde sessizce eskirlerdi. `engine.ts` her okumada hesaplıyor.
 *    Yan faydası: taslağa geçiş kapısı kod olur, modelin görüşü değil.
 */

/** Şema sürümü. Değişirse eski satırlar `safeParse`ta düşer ve "baştan başla"ya gider. */
export const INTERVIEW_STATE_VERSION = 1;

/** Spec §15 — zorunlu değil, üst sınır. Bilgi 4 soruda tamamlandıysa 4'te biter. */
export const MAX_INTERVIEW_QUESTIONS = 12;

export const INTERVIEW_STATUSES = [
  "discovering",
  "interviewing",
  "ready_for_draft",
  "draft_ready",
] as const;
export type InterviewStatus = (typeof INTERVIEW_STATUSES)[number];

/**
 * jsonb'ye yazılabilecek değerler. `z.unknown()` yerine bu: `facts` doğrudan
 * jsonb'ye gidiyor, `undefined` veya bir fonksiyon oraya sızarsa yazma anında
 * değil OKUMA anında patlar.
 */
const jsonValueSchema: z.ZodType<JsonValue> = z.lazy(() =>
  z.union([z.string(), z.number(), z.boolean(), z.null(), z.array(jsonValueSchema), z.record(z.string(), jsonValueSchema)]),
);
export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

/** Spec §5. */
export const partySchema = z.object({
  id: z.string().min(1).max(64),
  role: z.string().min(1).max(80),
  type: z.enum(["individual", "company", "organization"]),
  name: z.string().max(200).nullable(),
  email: z.string().max(200).nullable(),
  address: z.string().max(500).nullable(),
  country: z.string().max(80).nullable(),
  taxId: z.string().max(80).nullable(),
});
export type Party = z.infer<typeof partySchema>;

/**
 * Spec §27'nin `contract_facts.source`/`confidence` sütunları — ayrı tablo
 * yerine olgunun yanında. Kaynak ayrımı işe yarıyor: kullanıcının doğruladığı
 * bir olgu, modelin çıkardığından daha güçlü ve çelişkide o kazanır.
 */
export const FACT_SOURCES = ["user", "ai_extraction", "user_confirmation", "system_default"] as const;
export type FactSource = (typeof FACT_SOURCES)[number];

export const factSchema = z.object({
  value: jsonValueSchema,
  source: z.enum(FACT_SOURCES),
  confidence: z.number().min(0).max(1),
});
export type Fact = z.infer<typeof factSchema>;

/**
 * Spec §11. `resolved` olanlar geçmiş kaydı olarak kalır, yeniden sorulmaz.
 *
 * `clarified`: motor bu çelişki için netleştirme sorusunu BİR KEZ sordu. Cevap
 * çelişkiyi çözmediyse ikinci kez sorulmaz — sonsuz netleştirme döngüsü yok;
 * çelişki arayüzde listelenir ve taslakta yer tutucu olur. `.default(false)`
 * sayesinde alan eklenmeden önce yazılmış satırlar da parse ediliyor, yani
 * `INTERVIEW_STATE_VERSION` artırılmadı.
 */
export const ambiguitySchema = z.object({
  type: z.enum(["contradiction", "ambiguous"]),
  fields: z.array(z.string().max(120)),
  values: z.array(jsonValueSchema),
  resolved: z.boolean(),
  clarified: z.boolean().default(false),
});
export type Ambiguity = z.infer<typeof ambiguitySchema>;

/**
 * Spec §12. `requiresConfirmation` hukuken kritik varsayımlar için: sessiz
 * varsayım YASAK, ama zararsız olan (dil = tr) işaretlenip geçilebilir.
 */
export const assumptionSchema = z.object({
  field: z.string().min(1).max(120),
  value: jsonValueSchema,
  reason: z.string().max(500),
  requiresConfirmation: z.boolean(),
  confirmed: z.boolean(),
});
export type Assumption = z.infer<typeof assumptionSchema>;

export const interviewStateSchema = z.object({
  v: z.literal(INTERVIEW_STATE_VERSION),
  status: z.enum(INTERVIEW_STATUSES),
  contractType: z.string().max(40).nullable(),
  contractTypeConfidence: z.number().min(0).max(1),
  /** Spec §13 — tespit edilebiliyorsa state'ten okunur, tekrar sorulmaz. */
  jurisdiction: z.object({
    country: z.string().max(80).nullable(),
    city: z.string().max(80).nullable(),
  }),
  parties: z.array(partySchema),
  facts: z.record(z.string().max(120), factSchema),
  ambiguities: z.array(ambiguitySchema),
  assumptions: z.array(assumptionSchema),
  /** Soruların yazılacağı dil — belgeye giriyor, arayüz diliyle aynı olmak zorunda değil. */
  language: z.enum(routing.locales),
  /** Absent on legacy interviews. Kept in the existing JSON record. */
  guided: z.object({
    purpose: z.string().max(4000),
    confirmed: z.boolean().default(false),
    title: z.string().max(200).default("Yeni sözleşme"),
    currentField: z.string().max(120).nullable().default(null),
    deferred: z.array(z.string().max(120)).default([]),
    history: z.array(z.string().max(120)).default([]),
    draftLockUntil: z.number().optional(),
  }).optional(),
  interview: z.object({
    questionCount: z.number().int().min(0),
    lastQuestion: z.string().max(2000).nullable(),
    lastQuestionField: z.string().max(120).nullable(),
    askedFields: z.array(z.string().max(120)),
  }),
  /** Modele geri verilen konuşma. `contract_messages` bu yolda kullanılmıyor. */
  transcript: z.array(
    z.object({
      role: z.enum(["engine", "user"]),
      text: z.string().max(8000),
    }),
  ),
});

export type InterviewState = z.infer<typeof interviewStateSchema>;

export function emptyInterviewState(locale: AppLocale): InterviewState {
  return {
    v: INTERVIEW_STATE_VERSION,
    status: "discovering",
    contractType: null,
    contractTypeConfidence: 0,
    jurisdiction: { country: null, city: null },
    parties: [],
    facts: {},
    ambiguities: [],
    assumptions: [],
    language: locale,
    interview: { questionCount: 0, lastQuestion: null, lastQuestionField: null, askedFields: [] },
    transcript: [],
  };
}

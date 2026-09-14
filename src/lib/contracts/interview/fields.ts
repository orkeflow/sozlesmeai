import type { useTranslations } from "next-intl";

/**
 * `messages/*.json` → `dashboard.interview` altındaki TAM yol.
 *
 * Namespace'e DARALTILDI, gerekçe `src/lib/contracts/templates/types.ts`teki
 * `MessageKey` yorumunun aynısı: kök anahtar birleşimi `global.d.ts`in
 * `AppConfig["Messages"]` ilavesiyle birlikte TS2590 veriyor. Saklanan her
 * anahtar bu namespace İÇİNDE tam yol olarak yazılır, `.map` içinde şablon
 * literaliyle kurulmaz (`PLANS` çapraz-çarpım tuzağı).
 */
export type InterviewMessageKey = Parameters<
  ReturnType<typeof useTranslations<"dashboard.interview">>
>[0];

/**
 * Alanın taslağı BLOKE edip etmediği (spec §7).
 *
 * - `required`   — bu alan olmadan taslak üretilmez.
 * - `recommended`— sözleşmenin kalitesini artırır, görüşmeyi bloke etmez.
 * - `optional`   — kullanıcı vermediyse sorulmayabilir.
 */
export const FIELD_REQUIREMENTS = ["required", "recommended", "optional"] as const;
export type FieldRequirement = (typeof FIELD_REQUIREMENTS)[number];

/** Panelin hangi girdi bileşenini çizeceği (spec §8 `QuestionCandidate.inputType`). */
export const FIELD_INPUT_TYPES = [
  "text",
  "number",
  "currency",
  "date",
  "single_select",
  "multi_select",
  "boolean",
] as const;
export type FieldInputType = (typeof FIELD_INPUT_TYPES)[number];

export type FieldOption = {
  value: string;
  labelKey: InterviewMessageKey;
};

export type InterviewField = {
  /** `state.facts` anahtarı. Sözleşme türleri arasında paylaşılabilir. */
  id: string;
  requirement: FieldRequirement;
  /**
   * Aynı `requirement` katmanı içindeki soru sırası; küçük olan önce sorulur
   * (spec §9). Katmanlar arası sıra `requirement`ten geliyor, bu yalnızca
   * katman içini çözüyor — iki ayrı enum yerine tek sayı, çünkü §9'un
   * "critical / high / medium / low" ekseni required/recommended ekseniyle
   * neredeyse birebir örtüşüyor ve ikisini birden tutmak onları ayrı ayrı
   * yanlış doldurma fırsatı yaratırdı.
   */
  rank: number;
  inputType: FieldInputType;
  /** `dashboard.interview` içindeki TAM yol. */
  labelKey: InterviewMessageKey;
  /** Yalnızca `single_select` / `multi_select` için. */
  options?: readonly FieldOption[];
};

const REQUIREMENT_ORDER: Record<FieldRequirement, number> = {
  required: 0,
  recommended: 1,
  optional: 2,
};

/** Spec §9 öncelik sırası: önce katman, sonra katman içi `rank`. */
export function compareFields(a: InterviewField, b: InterviewField): number {
  const tier = REQUIREMENT_ORDER[a.requirement] - REQUIREMENT_ORDER[b.requirement];
  return tier !== 0 ? tier : a.rank - b.rank;
}

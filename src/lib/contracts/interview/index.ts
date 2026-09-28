/**
 * Interview Engine'in saf çekirdeği (`ai-contract-interview-engine.md`).
 * LLM katmanı `src/lib/ai/interview-*`, kalıcılık `contract_interviews`.
 */
export { CONTRACT_TYPE_CODES, isContractTypeCode, type ContractTypeCode } from "./codes";
export {
  compareFields,
  FIELD_INPUT_TYPES,
  FIELD_REQUIREMENTS,
  type FieldInputType,
  type FieldOption,
  type FieldRequirement,
  type InterviewField,
  type InterviewMessageKey,
} from "./fields";
export { getField, getFields, isKnownField } from "./registry";
export {
  assumptionSchema,
  ambiguitySchema,
  emptyInterviewState,
  factSchema,
  FACT_SOURCES,
  INTERVIEW_STATE_VERSION,
  INTERVIEW_STATUSES,
  interviewStateSchema,
  MAX_INTERVIEW_QUESTIONS,
  partySchema,
  type Ambiguity,
  type Assumption,
  type Fact,
  type FactSource,
  type InterviewState,
  type InterviewStatus,
  type JsonValue,
  type Party,
} from "./state";
export {
  CONTRACT_TYPE_CONFIDENCE_THRESHOLD,
  mergeInterviewStep,
  type AskedTarget,
  type InterviewStep,
} from "./merge";
export {
  computeReadiness,
  decideNextStep,
  hasReachedQuestionCap,
  nextAskableFields,
  nextClarification,
  nextField,
  decisionTarget,
  resolveAskedTarget,
  toContractTypeCode,
  type InterviewDecision,
  type Readiness,
} from "./engine";

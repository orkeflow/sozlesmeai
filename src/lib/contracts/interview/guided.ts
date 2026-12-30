import { stripNul } from "@/lib/strip-nul";
import { z } from "zod";
import { getField, getFields } from "./registry";
import { computeReadiness, toContractTypeCode } from "./engine";
import { compareFields, type InterviewField } from "./fields";
import type { InterviewState, JsonValue } from "./state";

export const PURPOSES = ["service", "rental", "employment", "nda", "other"] as const;
export const guidedOperationSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("confirm") }),
  z.object({ action: z.literal("navigate"), field: z.string().max(120).nullable() }),
  z.object({ action: z.literal("answer"), field: z.string().min(1).max(120), value: z.union([z.string().overwrite(stripNul).trim().min(1).max(4000), z.number().finite(), z.boolean()]), currency: z.enum(["TRY", "USD", "EUR", "GBP"]).optional(), returnToReview: z.boolean().optional() }),
  z.object({ action: z.literal("defer"), field: z.string().min(1).max(120) }),
  z.object({ action: z.literal("title"), title: z.string().overwrite(stripNul).trim().min(1).max(200) }),
  z.object({ action: z.literal("assumption"), field: z.string().min(1).max(120) }),
  z.object({ action: z.literal("clarify"), index: z.number().int().min(0), value: z.string().overwrite(stripNul).trim().min(1).max(4000) }),
  z.object({ action: z.literal("purpose"), answer: z.string().overwrite(stripNul).trim().min(1).max(4000), purpose: z.enum(PURPOSES).optional() }),
]);
export type GuidedOperation = z.infer<typeof guidedOperationSchema>;

const PARTY_FIELDS = new Set(["provider", "client", "landlord", "tenant", "employer", "employee", "disclosing_party", "receiving_party", "party_a", "party_b"]);
export function fieldStage(field: string): 1 | 2 { return PARTY_FIELDS.has(field) ? 1 : 2; }
export function guidedFields(state: InterviewState): InterviewField[] {
  return [...getFields(toContractTypeCode(state.contractType))].filter(f => f.requirement !== "optional")
    .sort((a, b) => fieldStage(a.id) - fieldStage(b.id) || compareFields(a, b));
}
export function hasValue(value: JsonValue | undefined): boolean {
  return value !== undefined && value !== null && (typeof value !== "string" || value.trim() !== "") && (!Array.isArray(value) || value.length > 0);
}
export function nextGuidedField(state: InterviewState): string | null {
  return guidedFields(state).find(f => !hasValue(state.facts[f.id]?.value) && !state.guided?.deferred.includes(f.id))?.id ?? null;
}
export function guidedReady(state: InterviewState): boolean {
  return Boolean(state.guided?.confirmed && state.contractType && computeReadiness(toContractTypeCode(state.contractType), state).requiredComplete
    && !state.assumptions.some(a => a.requiresConfirmation && !a.confirmed));
}

/** Structured edits are authoritative user answers and never require a model call. */
export function applyGuidedOperation(state: InterviewState, operation: GuidedOperation): InterviewState {
  if (!state.guided || state.status === "draft_ready") throw new Error("invalid_input");
  const guided = { ...state.guided, deferred: [...state.guided.deferred], history: [...state.guided.history] };
  delete guided.draftLockUntil;
  let next: InterviewState = { ...state, guided, facts: { ...state.facts } };
  if (operation.action === "confirm") {
    if (!state.contractType) throw new Error("invalid_input");
    guided.confirmed = true;
    guided.currentField = nextGuidedField(next);
  } else if (operation.action === "title") {
    guided.title = operation.title;
  } else if (operation.action === "assumption") {
    if (!state.assumptions.some(a => a.field === operation.field && a.requiresConfirmation)) throw new Error("invalid_input");
    next.assumptions = state.assumptions.map(a => a.field === operation.field ? { ...a, confirmed: true } : a);
  } else if (operation.action === "clarify") {
    const ambiguity = state.ambiguities[operation.index];
    if (!ambiguity || ambiguity.resolved || ambiguity.fields.some(id => getField(toContractTypeCode(state.contractType), id))) throw new Error("invalid_input");
    next.ambiguities = state.ambiguities.map((a, i) => i === operation.index ? { ...a, resolved: true } : a);
    next.facts[`clarification_${operation.index}`] = { value: operation.value, source: "user", confidence: 1 };
  } else if (operation.action === "navigate") {
    if (operation.field !== null && !guidedFields(state).some(f => f.id === operation.field)) throw new Error("invalid_input");
    guided.currentField = operation.field;
  } else if (operation.action === "answer" || operation.action === "defer") {
    if (!guided.confirmed) throw new Error("invalid_input");
    const field = getField(toContractTypeCode(state.contractType), operation.field);
    if (!field || field.requirement === "optional") throw new Error("invalid_input");
    if (operation.action === "defer") {
      delete next.facts[field.id];
      if (fieldStage(field.id) === 1) next.parties = [];
      if (!guided.deferred.includes(field.id)) guided.deferred.push(field.id);
    } else {
      const value = operation.value;
      if (field.inputType === "boolean" && typeof value !== "boolean") throw new Error("invalid_input");
      if ((field.inputType === "number" || field.inputType === "currency") && (typeof value !== "number" || value < 0)) throw new Error("invalid_input");
      if (field.inputType === "single_select" && !field.options?.some(o => o.value === value)) throw new Error("invalid_input");
      if (field.inputType === "date") {
        if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) throw new Error("invalid_input");
      }
      if (field.inputType === "text" && typeof value !== "string") throw new Error("invalid_input");
      const savedValue = field.inputType === "currency" ? { amount: value, currency: operation.currency ?? "TRY" } : value;
      next.facts[field.id] = { value: savedValue, source: "user", confidence: 1 };
      if (fieldStage(field.id) === 1) next.parties = [];
      next.ambiguities = state.ambiguities.map(a => a.fields.includes(field.id) ? { ...a, resolved: true } : a);
      next.assumptions = state.assumptions.map(a => a.field === field.id ? { ...a, value: savedValue, confirmed: true } : a);
      guided.deferred = guided.deferred.filter(id => id !== field.id);
    }
    if (!guided.history.includes(field.id)) guided.history.push(field.id);
    const following = guided.history[guided.history.indexOf(field.id) + 1];
    guided.currentField = operation.action === "answer" && operation.returnToReview ? null : following ?? nextGuidedField(next);
  } else { throw new Error("invalid_input"); }
  next = { ...next, status: guidedReady(next) ? "ready_for_draft" : "interviewing" };
  return next;
}

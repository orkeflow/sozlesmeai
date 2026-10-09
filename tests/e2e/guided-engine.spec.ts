import { expect, test } from "@playwright/test";
import { emptyInterviewState, interviewStateSchema, getFields } from "../../src/lib/contracts/interview";
import { applyGuidedOperation, guidedReady, nextGuidedField } from "../../src/lib/contracts/interview/guided";

function interview() {
  const state = emptyInterviewState("tr");
  state.contractType = "rental";
  state.guided = { purpose: "Bir taşınmaz kiralamak", confirmed: false, title: "Kira sözleşmesi", currentField: null, history: [], deferred: [] };
  return state;
}
test("eski kayıt okunur ve yeni kayıt gezinme bilgisiyle tekrar yüklenir", () => {
  expect(interviewStateSchema.parse(emptyInterviewState("tr")).guided).toBeUndefined();
  let state = applyGuidedOperation(interview(), { action: "confirm" });
  state = applyGuidedOperation(state, { action: "answer", field: "landlord", value: "Ayşe" });
  const restored = interviewStateSchema.parse(JSON.parse(JSON.stringify(state)));
  expect(restored.guided?.currentField).toBe("tenant");
  expect(restored.facts.landlord.value).toBe("Ayşe");
});
test("erteleme zorunlu bilgiyi tamamlamaz ve sayaç dolunca taslak açılmaz", () => {
  let state = applyGuidedOperation(interview(), { action: "confirm" });
  state = applyGuidedOperation(state, { action: "defer", field: "landlord" });
  expect(nextGuidedField(state)).toBe("tenant");
  state.interview.questionCount = 99;
  expect(guidedReady(state)).toBe(false);
  expect(state.facts.landlord).toBeUndefined();
});
test("düzeltme önceki cevabı değiştirir ve onaylanmamış varsayım taslağı engeller", () => {
  let state = applyGuidedOperation(interview(), { action: "confirm" });
  for (const field of getFields("rental")) {
    if (field.requirement === "required") state.facts[field.id] = { value: "Örnek", source: "user", confidence: 1 };
  }
  state.assumptions = [{ field: "lease_duration", value: "1 yıl", reason: "Örnek", requiresConfirmation: true, confirmed: false }];
  expect(guidedReady(state)).toBe(false);
  state = applyGuidedOperation(state, { action: "answer", field: "landlord", value: "Yeni İsim", returnToReview: true });
  expect(state.facts.landlord.value).toBe("Yeni İsim");
  expect(state.guided?.currentField).toBeNull();
  state = applyGuidedOperation(state, { action: "assumption", field: "lease_duration" });
  expect(guidedReady(state)).toBe(true);
});
test("geçersiz alan, negatif tutar, hatalı tarih ve seçim reddedilir", () => {
  const state = applyGuidedOperation(interview(), { action: "confirm" });
  for (const [field, value] of [["unknown", "x"], ["monthly_rent", -1], ["lease_start", "2026-02-30"], ["property_type", "invalid"]] as const) {
    expect(() => applyGuidedOperation(state, { action: "answer", field, value })).toThrow("invalid_input");
  }
  expect(() => applyGuidedOperation({ ...state, status: "draft_ready" }, { action: "title", title: "x" })).toThrow();
});
test("sıfır tutar geçerlidir ve ertelenen bilgi tamamlandığında eksik listesinden çıkar", () => {
  let state = applyGuidedOperation(interview(), { action: "confirm" });
  state = applyGuidedOperation(state, { action: "defer", field: "monthly_rent" });
  state = applyGuidedOperation(state, { action: "answer", field: "monthly_rent", value: 0 });
  expect(state.facts.monthly_rent.value).toEqual({ amount: 0, currency: "TRY" });
  expect(state.guided?.deferred).not.toContain("monthly_rent");
});
test("yapılandırılmış görüşme uç noktası girdi ve oturum kapılarını uygular", async ({ request }) => {
  const invalid = await request.post("/api/contracts/invalid/guided", { data: { revision: 0, operation: { action: "confirm" } } });
  expect(invalid.status()).toBe(400);
  const unauthorized = await request.post("/api/contracts/00000000-0000-4000-8000-000000000001/guided", { data: { revision: 0, operation: { action: "confirm" } } });
  expect(unauthorized.status()).toBe(401);
});

test("modelin sözlük dışındaki çelişkisi açıklanabilir; zorunlu alan kontrolü korunur", () => {
  const state = applyGuidedOperation(interview(), { action: "confirm" });
  state.ambiguities = [{ type: "contradiction", fields: ["custom_condition"], values: ["A", "B"], resolved: false, clarified: false }];
  const corrected = applyGuidedOperation(state, { action: "clarify", index: 0, value: "B koşulu geçerli" });
  expect(corrected.ambiguities[0].resolved).toBe(true);
  expect(corrected.facts.clarification_0.value).toBe("B koşulu geçerli");
  expect(guidedReady(corrected)).toBe(false);
});

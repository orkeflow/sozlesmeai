import { expect, test } from "@playwright/test";
import { rentalTemplate } from "../../src/lib/contracts/templates/rental";
import { employmentTemplate } from "../../src/lib/contracts/templates/employment";
import { serviceTemplate } from "../../src/lib/contracts/templates/service";
import { ndaTemplate } from "../../src/lib/contracts/templates/nda";
import { renderTemplateSections, type TemplateLabels } from "../../src/lib/contracts/templates/render";
import type { ContractTemplate, TemplateValues } from "../../src/lib/contracts/templates/types";
import { DEMO_SCENARIOS } from "../../src/lib/demo/scenarios";
import { renderDemoSections, seedScenarioState } from "../../src/lib/demo/render";
import { contractDraftingRules } from "../../src/lib/ai/contract-rules";

const labels: TemplateLabels = {
  fieldLabels: {}, optionLabels: { paymentMethod: { bank: "banka havalesi", ptt: "PTT" } },
  articleTitles: {}, missingPattern: "[{label} girilmedi]", emptyOptional: "—",
};
function render(template: ContractTemplate, values: TemplateValues = {}) {
  const filled = Object.fromEntries(template.fields.filter(f => f.required).map(f => [f.name, f.defaultValue ?? (f.type === "date" ? "2026-10-06" : "Örnek")]));
  return renderTemplateSections(template, { ...filled, ...values }, "tr", labels);
}

test("boş isteğe bağlı alanlar eksik hukuki hükümler üretmez", () => {
  const term = render(serviceTemplate).find(s => s.key === "term")!;
  expect(term.body).toContain("belirsiz süreli");
  expect(term.body).not.toContain("— tarihinde");
  const dated = render(serviceTemplate, { endDate: "2027-01-15" }).find(s => s.key === "term")!;
  expect(dated.body).toContain("15 Ocak 2027");
  expect(dated.body).not.toContain("belirsiz süreli");
  const leave = render(employmentTemplate).find(s => s.key === "leave")!;
  expect(leave.body).not.toContain("— gün");
  expect(leave.body).toContain("kanuni asgari");
  const chosen = render(employmentTemplate, { annualLeaveDays: "20" }).find(s => s.key === "leave")!;
  expect(chosen.body).toContain("20 gün");
  expect(chosen.body).not.toContain("ek olarak");
  expect(render(ndaTemplate).find(s => s.key === "confidential_information")!.body).not.toContain("Kapsam: —");
});

test("kira taslağı korumalı güvence ve kiracıya özgü süre sonu bildirimini korur", () => {
  const sections = render(rentalTemplate, { rentAmount: "10000", depositAmount: "20000", paymentMethod: "ptt" });
  expect(sections.find(s => s.key === "deposit")!.body).toContain("vadeli bir tasarruf hesabına");
  expect(sections.find(s => s.key === "deposit")!.body).toContain("üç aylık kira bedelini aşamaz");
  expect(sections.find(s => s.key === "term")!.body).toContain("en az on beş gün");
  expect(sections.find(s => s.key === "term")!.body).toContain("yalnızca sözleşme süresinin dolmasına dayanarak");
  expect(sections.find(s => s.key === "payment")!.body).toContain("PTT yoluyla");
  expect(rentalTemplate.fields.find(f => f.name === "paymentMethod")!.options!.map(o => o.value)).not.toContain("cash");
  expect(render(rentalTemplate).some(s => s.key === "deposit")).toBe(false);
});

test("dört taslağın kritik eksik olguları korunur ve ham token kalmaz", () => {
  for (const template of [rentalTemplate, employmentTemplate, serviceTemplate, ndaTemplate]) {
    const sections = renderTemplateSections(template, {}, "tr", labels);
    expect(sections[0].key).toBe("parties");
    expect(sections[0].missing.length).toBeGreaterThan(0);
    expect(sections.at(-1)!.key).toBe("final_provisions");
    expect(sections.map(s => s.body).join("\n")).not.toContain("{{");
  }
});

test("demo güvence ve fesih metni hazır kira taslağıyla aynı korumaları taşır", () => {
  const scenario = DEMO_SCENARIOS.find(s => s.id === "rental")!;
  const state = seedScenarioState(scenario, "tr");
  const sections = renderDemoSections(scenario, state, "tr", {}, "[{label} girilmedi]");
  expect(sections.find(s => s.key === "deposit")!.body).toContain("vadeli tasarruf hesabına");
  expect(sections.find(s => s.key === "termination")!.body).not.toContain("Taraflardan her biri");
  expect(sections.find(s => s.key === "term")!.body).toContain("en az on beş gün");
  expect(DEMO_SCENARIOS.find(s => s.id === "employment")!.defaults.tr.find(f => f.field === "probation_period")!.value).toContain("kararlaştırılmamıştır");
});

test("üretim kuralları bilinmeyen türde de ortak korumaları ve tür ayrımını taşır", () => {
  expect(contractDraftingRules(null)).toContain("vade, vergi/KDV");
  expect(contractDraftingRules("rental")).toContain("en az 15 gün");
  expect(contractDraftingRules("rental")).not.toContain("İŞ:\n");
  expect(contractDraftingRules("employment")).toContain("otomatik iki ay ekleme");
  expect(contractDraftingRules("service")).toContain("hakların ayrı ayrı");
  expect(contractDraftingRules("freelance")).toBe(contractDraftingRules("service"));
  expect(contractDraftingRules("nda")).toContain("sürenin hangi tarihten başladığını");
});

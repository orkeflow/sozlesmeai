import type { ContractTypeCode } from "./codes";
import type { InterviewField } from "./fields";

/**
 * Sözleşme türü başına GİRDİ iskeleti (spec §6/§7): taslağı yazabilmek için
 * hangi olgular gerekiyor.
 *
 * `contract_types.section_keys` ile KARIŞTIRMAYIN — o ÇIKTI iskeleti (belgede
 * hangi maddeler var) ve DB'de yaşıyor; taslak rotası onu `/suggest`in yaptığı
 * gibi oradan okuyor. İkisi aynı `code` üzerinden eşleşiyor ama farklı şeyler,
 * ve `section_keys` TS'e KOPYALANMIYOR — tek kaynak DB'de kalsın.
 *
 * `src/lib/contracts/templates/`teki `TemplateField` ile de çakışmıyor: o bir
 * FORM alanı (placeholder, grup, maxLength — interview'ın yerine geçtiği
 * arayüzü tarif ediyor), buradaki ise placeholder'ı ve grubu olmayan bir OLGU
 * gereksinimi. Tek ortak nokta `contractTypeCode` birleşimi.
 *
 * Şablon registry'sinden farklı olarak hepsi TEK dosyada: her tür yalnızca
 * ~12 satırlık kısa bir liste, şablonlardaki gibi uzun madde metinleri
 * taşımıyor — altı ayrı dosya burada sadece tören olurdu.
 *
 * Alan kimlikleri türler arasında BİLEREK paylaşılıyor (`payment_terms`,
 * `governing_law`…): aynı olgu iki türde farklı adla durursa hem etiketler
 * ikizlenir hem de modelin çıkardığı olgu yanlış anahtara düşer.
 */

const SERVICE: readonly InterviewField[] = [
  { id: "provider", requirement: "required", rank: 10, inputType: "text", labelKey: "fields.provider" },
  { id: "client", requirement: "required", rank: 20, inputType: "text", labelKey: "fields.client" },
  { id: "service_description", requirement: "required", rank: 30, inputType: "text", labelKey: "fields.serviceDescription" },
  { id: "price", requirement: "required", rank: 40, inputType: "currency", labelKey: "fields.price" },
  { id: "payment_terms", requirement: "required", rank: 50, inputType: "text", labelKey: "fields.paymentTerms" },
  { id: "term_duration", requirement: "required", rank: 60, inputType: "text", labelKey: "fields.termDuration" },
  { id: "start_date", requirement: "recommended", rank: 10, inputType: "date", labelKey: "fields.startDate" },
  { id: "termination_notice", requirement: "recommended", rank: 20, inputType: "text", labelKey: "fields.terminationNotice" },
  { id: "liability_cap", requirement: "recommended", rank: 30, inputType: "text", labelKey: "fields.liabilityCap" },
  { id: "confidentiality", requirement: "recommended", rank: 40, inputType: "boolean", labelKey: "fields.confidentiality" },
  { id: "governing_law", requirement: "recommended", rank: 50, inputType: "text", labelKey: "fields.governingLaw" },
  { id: "contact_details", requirement: "optional", rank: 10, inputType: "text", labelKey: "fields.contactDetails" },
];

const NDA: readonly InterviewField[] = [
  { id: "disclosing_party", requirement: "required", rank: 10, inputType: "text", labelKey: "fields.disclosingParty" },
  { id: "receiving_party", requirement: "required", rank: 20, inputType: "text", labelKey: "fields.receivingParty" },
  { id: "purpose", requirement: "required", rank: 30, inputType: "text", labelKey: "fields.purpose" },
  { id: "confidential_scope", requirement: "required", rank: 40, inputType: "text", labelKey: "fields.confidentialScope" },
  { id: "term_duration", requirement: "required", rank: 50, inputType: "text", labelKey: "fields.termDuration" },
  { id: "mutual", requirement: "recommended", rank: 10, inputType: "boolean", labelKey: "fields.mutual" },
  { id: "exceptions", requirement: "recommended", rank: 20, inputType: "text", labelKey: "fields.exceptions" },
  { id: "remedies", requirement: "recommended", rank: 30, inputType: "text", labelKey: "fields.remedies" },
  { id: "governing_law", requirement: "recommended", rank: 40, inputType: "text", labelKey: "fields.governingLaw" },
  { id: "contact_details", requirement: "optional", rank: 10, inputType: "text", labelKey: "fields.contactDetails" },
];

const FREELANCE: readonly InterviewField[] = [
  { id: "provider", requirement: "required", rank: 10, inputType: "text", labelKey: "fields.provider" },
  { id: "client", requirement: "required", rank: 20, inputType: "text", labelKey: "fields.client" },
  { id: "service_description", requirement: "required", rank: 30, inputType: "text", labelKey: "fields.serviceDescription" },
  { id: "price", requirement: "required", rank: 40, inputType: "currency", labelKey: "fields.price" },
  { id: "payment_terms", requirement: "required", rank: 50, inputType: "text", labelKey: "fields.paymentTerms" },
  { id: "delivery_deadline", requirement: "required", rank: 60, inputType: "text", labelKey: "fields.deliveryDeadline" },
  { id: "ip_ownership", requirement: "recommended", rank: 10, inputType: "text", labelKey: "fields.ipOwnership" },
  { id: "revisions", requirement: "recommended", rank: 20, inputType: "text", labelKey: "fields.revisions" },
  { id: "termination_notice", requirement: "recommended", rank: 30, inputType: "text", labelKey: "fields.terminationNotice" },
  { id: "confidentiality", requirement: "recommended", rank: 40, inputType: "boolean", labelKey: "fields.confidentiality" },
  { id: "governing_law", requirement: "recommended", rank: 50, inputType: "text", labelKey: "fields.governingLaw" },
  { id: "contact_details", requirement: "optional", rank: 10, inputType: "text", labelKey: "fields.contactDetails" },
];

const RENTAL: readonly InterviewField[] = [
  { id: "landlord", requirement: "required", rank: 10, inputType: "text", labelKey: "fields.landlord" },
  { id: "tenant", requirement: "required", rank: 20, inputType: "text", labelKey: "fields.tenant" },
  { id: "property_address", requirement: "required", rank: 30, inputType: "text", labelKey: "fields.propertyAddress" },
  {
    id: "property_type",
    requirement: "required",
    rank: 40,
    inputType: "single_select",
    labelKey: "fields.propertyType",
    // Spec §3.4'ün dallanma örneği: konut mu işyeri mi, sonraki soruları
    // değiştiriyor (aidat/depozito vs. kullanım amacı/ruhsat).
    options: [
      { value: "residential", labelKey: "options.propertyType.residential" },
      { value: "commercial", labelKey: "options.propertyType.commercial" },
    ],
  },
  { id: "monthly_rent", requirement: "required", rank: 50, inputType: "currency", labelKey: "fields.monthlyRent" },
  { id: "lease_start", requirement: "required", rank: 60, inputType: "date", labelKey: "fields.leaseStart" },
  { id: "lease_duration", requirement: "required", rank: 70, inputType: "text", labelKey: "fields.leaseDuration" },
  { id: "deposit_amount", requirement: "recommended", rank: 10, inputType: "currency", labelKey: "fields.depositAmount" },
  { id: "payment_day", requirement: "recommended", rank: 20, inputType: "number", labelKey: "fields.paymentDay" },
  { id: "utilities_responsibility", requirement: "recommended", rank: 30, inputType: "text", labelKey: "fields.utilitiesResponsibility" },
  { id: "maintenance_responsibility", requirement: "recommended", rank: 40, inputType: "text", labelKey: "fields.maintenanceResponsibility" },
  { id: "termination_notice", requirement: "recommended", rank: 50, inputType: "text", labelKey: "fields.terminationNotice" },
  { id: "contact_details", requirement: "optional", rank: 10, inputType: "text", labelKey: "fields.contactDetails" },
];

const EMPLOYMENT: readonly InterviewField[] = [
  { id: "employer", requirement: "required", rank: 10, inputType: "text", labelKey: "fields.employer" },
  { id: "employee", requirement: "required", rank: 20, inputType: "text", labelKey: "fields.employee" },
  { id: "position_title", requirement: "required", rank: 30, inputType: "text", labelKey: "fields.positionTitle" },
  { id: "start_date", requirement: "required", rank: 40, inputType: "date", labelKey: "fields.startDate" },
  { id: "salary", requirement: "required", rank: 50, inputType: "currency", labelKey: "fields.salary" },
  {
    id: "employment_duration",
    requirement: "required",
    rank: 60,
    inputType: "single_select",
    labelKey: "fields.employmentDuration",
    options: [
      { value: "indefinite", labelKey: "options.employmentDuration.indefinite" },
      { value: "fixed_term", labelKey: "options.employmentDuration.fixedTerm" },
    ],
  },
  { id: "working_hours", requirement: "required", rank: 70, inputType: "text", labelKey: "fields.workingHours" },
  { id: "workplace_address", requirement: "recommended", rank: 10, inputType: "text", labelKey: "fields.workplaceAddress" },
  { id: "probation_period", requirement: "recommended", rank: 20, inputType: "text", labelKey: "fields.probationPeriod" },
  { id: "annual_leave", requirement: "recommended", rank: 30, inputType: "text", labelKey: "fields.annualLeave" },
  { id: "confidentiality", requirement: "recommended", rank: 40, inputType: "boolean", labelKey: "fields.confidentiality" },
  { id: "termination_notice", requirement: "recommended", rank: 50, inputType: "text", labelKey: "fields.terminationNotice" },
  { id: "contact_details", requirement: "optional", rank: 10, inputType: "text", labelKey: "fields.contactDetails" },
];

const RESIGNATION: readonly InterviewField[] = [
  { id: "employee", requirement: "required", rank: 10, inputType: "text", labelKey: "fields.employee" },
  { id: "employer", requirement: "required", rank: 20, inputType: "text", labelKey: "fields.employer" },
  { id: "position_title", requirement: "required", rank: 30, inputType: "text", labelKey: "fields.positionTitle" },
  { id: "last_working_day", requirement: "required", rank: 40, inputType: "date", labelKey: "fields.lastWorkingDay" },
  { id: "notice_period", requirement: "recommended", rank: 10, inputType: "text", labelKey: "fields.noticePeriod" },
  { id: "handover_details", requirement: "recommended", rank: 20, inputType: "text", labelKey: "fields.handoverDetails" },
  { id: "outstanding_receivables", requirement: "recommended", rank: 30, inputType: "text", labelKey: "fields.outstandingReceivables" },
  { id: "confidentiality", requirement: "recommended", rank: 40, inputType: "boolean", labelKey: "fields.confidentiality" },
  { id: "contact_details", requirement: "optional", rank: 10, inputType: "text", labelKey: "fields.contactDetails" },
];

/**
 * ── Şekle bağlı türler ────────────────────────────────────────────────────
 *
 * Bu dördünün hazır şablonu YOK ve olmayacak: tapu, noter ve el yazısı şartı
 * bir PDF ile karşılanamaz (`contract_types.form_requirement`). Yine de tam
 * bir alan kümeleri var, çünkü kullanıcı bir ön anlaşma veya hazırlık metni
 * isteyebilir ve motorun o durumda da anlamlı soru sorması gerekir — ekranda
 * ayrıca "bu belge tek başına geçerli değildir" uyarısı çıkar.
 *
 * Alan kimlikleri mümkün olduğunca mevcut kümelerden yeniden kullanılıyor
 * (`party_a`, `party_b`, `price`, `payment_terms`, `property_address`…) —
 * dosya başındaki "aynı olgu iki türde farklı adla durmasın" kuralı.
 */
const REAL_ESTATE_SALE: readonly InterviewField[] = [
  { id: "party_a", requirement: "required", rank: 10, inputType: "text", labelKey: "fields.partyA" },
  { id: "party_b", requirement: "required", rank: 20, inputType: "text", labelKey: "fields.partyB" },
  { id: "property_address", requirement: "required", rank: 30, inputType: "text", labelKey: "fields.propertyAddress" },
  { id: "deed_record", requirement: "required", rank: 40, inputType: "text", labelKey: "fields.deedRecord" },
  { id: "price", requirement: "required", rank: 50, inputType: "currency", labelKey: "fields.price" },
  { id: "payment_terms", requirement: "required", rank: 60, inputType: "text", labelKey: "fields.paymentTerms" },
  { id: "property_type", requirement: "recommended", rank: 10, inputType: "single_select", labelKey: "fields.propertyType",
    options: [
      { value: "residential", labelKey: "options.propertyType.residential" },
      { value: "commercial", labelKey: "options.propertyType.commercial" },
    ],
  },
  { id: "delivery_deadline", requirement: "recommended", rank: 20, inputType: "date", labelKey: "fields.deliveryDeadline" },
  { id: "encumbrances", requirement: "recommended", rank: 30, inputType: "text", labelKey: "fields.encumbrances" },
  { id: "contact_details", requirement: "optional", rank: 10, inputType: "text", labelKey: "fields.contactDetails" },
];

const VEHICLE_SALE: readonly InterviewField[] = [
  { id: "party_a", requirement: "required", rank: 10, inputType: "text", labelKey: "fields.partyA" },
  { id: "party_b", requirement: "required", rank: 20, inputType: "text", labelKey: "fields.partyB" },
  { id: "vehicle_identity", requirement: "required", rank: 30, inputType: "text", labelKey: "fields.vehicleIdentity" },
  { id: "price", requirement: "required", rank: 40, inputType: "currency", labelKey: "fields.price" },
  { id: "payment_terms", requirement: "required", rank: 50, inputType: "text", labelKey: "fields.paymentTerms" },
  { id: "delivery_deadline", requirement: "recommended", rank: 10, inputType: "date", labelKey: "fields.deliveryDeadline" },
  { id: "encumbrances", requirement: "recommended", rank: 20, inputType: "text", labelKey: "fields.encumbrances" },
  { id: "contact_details", requirement: "optional", rank: 10, inputType: "text", labelKey: "fields.contactDetails" },
];

const SURETY: readonly InterviewField[] = [
  // party_a = kefil, party_b = alacaklı. Asıl borçlu ÜÇÜNCÜ kişi, o yüzden
  // ayrı bir alan: kefalet sözleşmesinin tarafı değil ama konusu.
  { id: "party_a", requirement: "required", rank: 10, inputType: "text", labelKey: "fields.partyA" },
  { id: "party_b", requirement: "required", rank: 20, inputType: "text", labelKey: "fields.partyB" },
  { id: "principal_debtor", requirement: "required", rank: 30, inputType: "text", labelKey: "fields.principalDebtor" },
  { id: "principal_debt", requirement: "required", rank: 40, inputType: "text", labelKey: "fields.principalDebt" },
  // TBK m.583: azami miktar kefilin EL YAZISIYLA yazılmadıkça sözleşme
  // geçersiz. Burada olgu olarak toplanıyor, ama belgeye basılması onu
  // geçerli KILMAZ — ekrandaki şekil uyarısının sebebi tam olarak bu.
  { id: "surety_max_amount", requirement: "required", rank: 50, inputType: "currency", labelKey: "fields.suretyMaxAmount" },
  { id: "surety_type", requirement: "required", rank: 60, inputType: "single_select", labelKey: "fields.suretyType",
    options: [
      { value: "ordinary", labelKey: "options.suretyType.ordinary" },
      { value: "joint", labelKey: "options.suretyType.joint" },
    ],
  },
  { id: "term_duration", requirement: "recommended", rank: 10, inputType: "text", labelKey: "fields.termDuration" },
  { id: "contact_details", requirement: "optional", rank: 10, inputType: "text", labelKey: "fields.contactDetails" },
];

const LIMITED_SHARE_TRANSFER: readonly InterviewField[] = [
  { id: "party_a", requirement: "required", rank: 10, inputType: "text", labelKey: "fields.partyA" },
  { id: "party_b", requirement: "required", rank: 20, inputType: "text", labelKey: "fields.partyB" },
  { id: "company_title", requirement: "required", rank: 30, inputType: "text", labelKey: "fields.companyTitle" },
  { id: "share_details", requirement: "required", rank: 40, inputType: "text", labelKey: "fields.shareDetails" },
  { id: "price", requirement: "required", rank: 50, inputType: "currency", labelKey: "fields.price" },
  { id: "payment_terms", requirement: "recommended", rank: 10, inputType: "text", labelKey: "fields.paymentTerms" },
  { id: "warranties", requirement: "recommended", rank: 20, inputType: "text", labelKey: "fields.warranties" },
  { id: "contact_details", requirement: "optional", rank: 10, inputType: "text", labelKey: "fields.contactDetails" },
];

/**
 * Tür daha belirlenmemişken (`contracts.contract_type` null) kullanılan küme.
 * Sözleşme türünden bağımsız olarak her sözleşmenin ihtiyacı olan asgari
 * bilgi — motor böylece "tür henüz yok" durumunda da anlamlı bir soru
 * sırası üretebiliyor, boş liste döndürüp tıkanmıyor.
 */
const UNTYPED: readonly InterviewField[] = [
  { id: "contract_purpose", requirement: "required", rank: 10, inputType: "text", labelKey: "fields.contractPurpose" },
  { id: "party_a", requirement: "required", rank: 20, inputType: "text", labelKey: "fields.partyA" },
  { id: "party_b", requirement: "required", rank: 30, inputType: "text", labelKey: "fields.partyB" },
];

const REGISTRY: Record<ContractTypeCode, readonly InterviewField[]> = {
  service: SERVICE,
  nda: NDA,
  freelance: FREELANCE,
  rental: RENTAL,
  employment: EMPLOYMENT,
  resignation: RESIGNATION,
  real_estate_sale: REAL_ESTATE_SALE,
  vehicle_sale: VEHICLE_SALE,
  surety: SURETY,
  limited_share_transfer: LIMITED_SHARE_TRANSFER,
};

/** Tür null ise tür-bağımsız asgari küme döner — asla boş dizi değil. */
export function getFields(code: ContractTypeCode | null): readonly InterviewField[] {
  return code ? REGISTRY[code] : UNTYPED;
}

export function getField(code: ContractTypeCode | null, fieldId: string): InterviewField | undefined {
  return getFields(code).find((f) => f.id === fieldId);
}

/**
 * Model registry'nin tanımadığı bir alan kimliği döndürebilir (serbest biçimli
 * olgu çıkarıyor). Etiket çözerken ham kimliğe düşmek için —
 * `src/lib/credits/reasons.ts`teki `isKnownReason` ile aynı gerekçe: izin
 * listesi asla eksiksiz olamaz.
 */
export function isKnownField(code: ContractTypeCode | null, fieldId: string): boolean {
  return getField(code, fieldId) !== undefined;
}

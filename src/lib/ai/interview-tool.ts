import "server-only";

import { z } from "zod";

import { CONTRACT_TYPE_CODES } from "@/lib/contracts/interview";
import type { LlmToolDef } from "@/lib/ai/provider";

/**
 * Görüşme motorunun TEK aracı (spec §17). Model her turda bunu çağırır;
 * düz metin yanıtı kabul edilmez.
 *
 * ─── Strict (structured outputs) alt kümesi: İKİ TUZAK ───
 *
 * (Kural OpenAI için yazıldı ama ona özgü değil — Anthropic'in `strict: true`su
 * da aynısını istiyor; bkz. contract-tools.ts başlığı.)
 *
 * 1. `minItems`/`maxItems` YAZILAMAZ — 400 döner. Bu kural zaten
 *    `contract-tools.ts`te kayıtlı; sayısal sınırlar aşağıdaki zod
 *    aynasında ve `description` metninde yaşıyor.
 *
 * 2. SERBEST BİÇİMLİ NESNE YAZILAMAZ. Strict alt küme her nesnenin tüm
 *    özelliklerinin `required` içinde ve `additionalProperties: false`
 *    olmasını istiyor; `Record<string, unknown>`in karşılığı YOK. Spec
 *    §17'nin `extractedFacts: {}` yazdığı yeri olduğu gibi şemaya koymak
 *    ilk çağrıda 400 verirdi. Bu yüzden olgular DİZİ:
 *      [{ field: "price", valueJson: "{\\"amount\\":5000}" }]
 *    ve `valueJson` sunucuda `JSON.parse` ile açılıyor (try içinde —
 *    modelin ürettiği string her zaman geçerli JSON olmayabilir).
 *
 * Opsiyonel alanlar `required`dan çıkarılarak değil, `type: [..., "null"]`
 * ile ifade edilir; strict alt küme eksik `required` kabul etmiyor.
 *
 * 3. NULLABLE BİR ENUM `type` ALMAZ. `enum` tek başına kısıtlıyor; yanına bir
 *    `type: ["string", "null"]` yazmak 400 veriyor ("Enum value 'service'
 *    does not match declared type"). Null değeri enum'un İÇİNE yazılır.
 *    Bu kural canlıda, `contractTypeCode` bütün görüşme yolunu düşürdükten
 *    sonra öğrenildi — ayrıntısı o alanın yorumunda.
 */

/** Kaç olgu/çelişki/varsayım kabul edileceği — şemaya değil buraya yazılır. */
export const MAX_EXTRACTED_FACTS = 25;
export const MAX_PARTIES = 6;
export const MAX_AMBIGUITIES = 5;
export const MAX_ASSUMPTIONS = 5;

const factItemSchema = {
  type: "object",
  properties: {
    field: {
      type: "string",
      description:
        "Olgunun makine-okunur anahtarı (ör. 'payment_terms', 'price'). Sistem mesajında verilen alan listesindeki bir kimlik varsa MUTLAKA onu kullan; yoksa snake_case yeni bir kimlik üret.",
    },
    valueJson: {
      type: "string",
      description:
        'Değerin JSON kodlanmış hâli. Metin için "\\"Ahmet\\"", sayı için "5000", nesne için "{\\"amount\\":5000,\\"currency\\":\\"USD\\"}". DÜZ metin değil, JSON yaz.',
    },
    confidence: {
      type: "number",
      description: "0 ile 1 arası. Kullanıcı açıkça söylediyse 1'e yakın, çıkarım yaptıysan düşür.",
    },
  },
  required: ["field", "valueJson", "confidence"],
  additionalProperties: false,
} as const;

const partyItemSchema = {
  type: "object",
  properties: {
    id: { type: "string", description: "Kısa kimlik, ör. 'party_a'." },
    role: { type: "string", description: "Sözleşmedeki rolü, ör. 'kiraya_veren', 'service_provider'." },
    type: { type: "string", enum: ["individual", "company", "organization"] },
    name: { type: ["string", "null"], description: "Bilinmiyorsa null — UYDURMA." },
    email: { type: ["string", "null"] },
    address: { type: ["string", "null"] },
    country: { type: ["string", "null"] },
    taxId: { type: ["string", "null"], description: "TCKN / vergi no." },
  },
  required: ["id", "role", "type", "name", "email", "address", "country", "taxId"],
  additionalProperties: false,
} as const;

const ambiguityItemSchema = {
  type: "object",
  properties: {
    type: { type: "string", enum: ["contradiction", "ambiguous"] },
    fields: { type: "array", items: { type: "string" }, description: "İlgili alan kimlikleri." },
    valuesJson: {
      type: "array",
      items: { type: "string" },
      description: "Çelişen değerlerin JSON kodlanmış hâlleri, ör. [\"30\",\"45\"].",
    },
  },
  required: ["type", "fields", "valuesJson"],
  additionalProperties: false,
} as const;

const assumptionItemSchema = {
  type: "object",
  properties: {
    field: { type: "string" },
    valueJson: { type: "string" },
    reason: { type: "string", description: "Bu varsayımı neden yaptığın, tek cümle." },
    requiresConfirmation: {
      type: "boolean",
      description:
        "Hukuken kritik bir alan için varsayım yapıyorsan true. Sessiz varsayım YASAK.",
    },
  },
  required: ["field", "valueJson", "reason", "requiresConfirmation"],
  additionalProperties: false,
} as const;

export const INTERVIEW_TOOL: LlmToolDef = {
  name: "interview_step",
  description:
    "Kullanıcının son cevabını işleyip görüşmenin bir sonraki adımını döndürür. HER turda çağrılır; düz metin yanıt verme.",
  inputSchema: {
    type: "object",
    properties: {
      contractTypeCode: {
        /**
         * `type` BİLEREK YOK — `enum` tek başına zaten kısıtlıyor ve ikisini
         * birlikte yazmak `strict: true` altında 400 veriyor:
         *   "Enum value 'service' does not match declared type '['string','null']'"
         *
         * Bu satır 2026-09-20'ye kadar `type: ["string", "null"]` taşıyordu ve
         * hata GÖRÜLMEMİŞTİ, çünkü sağlayıcı hesabında bakiye yokken istekler
         * şema değerlendirilmeden reddediliyordu. Bakiye gelir gelmez GÖRÜŞME
         * YOLUNUN TAMAMI bu tek satır yüzünden 500 verdi.
         *
         * Dört biçim canlı API'ye soruldu: `type` dizisi + enum → 400;
         * yalnızca enum → kabul, model alanı doğru dolduruyor; `anyOf` →
         * kabul ama model alanı boş bırakıyor; enum'suz `type` dizisi → kabul
         * ama model aracı hiç çağırmıyor. Yani bu, üçü arasında çalışan tek
         * seçenek değil, en iyi davrananı.
         *
         * KURAL (yukarıdaki strict alt küme listesine ek): nullable bir enum
         * `type` ALMAZ; null değeri enum'un içine yazılır.
         */
        enum: [...CONTRACT_TYPE_CODES, null],
        description:
          "Tespit ettiğin sözleşme türü. Emin değilsen null bırak — yanlış tür, yanlış soru listesi demek.",
      },
      contractTypeConfidence: {
        type: "number",
        description: "Tür tespitine güvenin, 0-1. 0.7'nin altındaysa tür kesinleşmiş sayılmaz.",
      },
      jurisdictionCountry: { type: ["string", "null"], description: "Konuşmadan ÇIKARILDIYSA; sorma." },
      jurisdictionCity: { type: ["string", "null"] },
      extractedFacts: {
        type: "array",
        items: factItemSchema,
        description:
          "Bu turda ÖĞRENDİĞİN olgular. Zaten bilinenleri tekrar gönderme. En fazla 25. Bilmediğin bir bilgiyi ASLA uydurma — bu listeye yalnızca kullanıcının söylediği veya açıkça ima ettiği şeyler girer.",
      },
      parties: {
        type: "array",
        items: partyItemSchema,
        description: "Bilinen taraflar (tam liste, artımlı değil). En fazla 6.",
      },
      ambiguities: {
        type: "array",
        items: ambiguityItemSchema,
        description:
          "Kullanıcının verdiği çelişkili veya belirsiz bilgiler. Çelişki gördüğünde UYDURMA bir tercih yapma, buraya yaz. En fazla 5.",
      },
      assumptions: {
        type: "array",
        items: assumptionItemSchema,
        description: "Yaptığın makul ve zararsız varsayımlar. En fazla 5.",
      },
      questionText: {
        type: ["string", "null"],
        description:
          "Kullanıcıya sorulacak TEK soru, sözleşmenin dilinde, kısa ve doğal. Sistem mesajı hangi alanın sorulacağını söylüyor — o alanı sor. Sorulacak bir şey kalmadıysa null.",
      },
      questionField: {
        type: ["string", "null"],
        description: "Sorduğun alanın kimliği. Sistem mesajındaki önerilen alanla aynı olmalı.",
      },
    },
    required: [
      "contractTypeCode",
      "contractTypeConfidence",
      "jurisdictionCountry",
      "jurisdictionCity",
      "extractedFacts",
      "parties",
      "ambiguities",
      "assumptions",
      "questionText",
      "questionField",
    ],
    additionalProperties: false,
  },
};

/**
 * Sunucu tarafı ayna. Sayısal sınırlar BURADA uygulanıyor (şemaya
 * yazılamadığı için) — `contract-tools.ts`/`suggest-tool.ts` ile aynı
 * doktrin.
 */
export const interviewStepInputSchema = z.object({
  contractTypeCode: z.enum(CONTRACT_TYPE_CODES).nullable(),
  contractTypeConfidence: z.number().min(0).max(1),
  jurisdictionCountry: z.string().max(80).nullable(),
  jurisdictionCity: z.string().max(80).nullable(),
  extractedFacts: z
    .array(
      z.object({
        field: z.string().min(1).max(120),
        valueJson: z.string().max(4000),
        confidence: z.number().min(0).max(1),
      }),
    )
    .max(MAX_EXTRACTED_FACTS),
  parties: z
    .array(
      z.object({
        id: z.string().min(1).max(64),
        role: z.string().min(1).max(80),
        type: z.enum(["individual", "company", "organization"]),
        name: z.string().max(200).nullable(),
        email: z.string().max(200).nullable(),
        address: z.string().max(500).nullable(),
        country: z.string().max(80).nullable(),
        taxId: z.string().max(80).nullable(),
      }),
    )
    .max(MAX_PARTIES),
  ambiguities: z
    .array(
      z.object({
        type: z.enum(["contradiction", "ambiguous"]),
        fields: z.array(z.string().max(120)).max(10),
        valuesJson: z.array(z.string().max(2000)).max(10),
      }),
    )
    .max(MAX_AMBIGUITIES),
  assumptions: z
    .array(
      z.object({
        field: z.string().min(1).max(120),
        valueJson: z.string().max(2000),
        reason: z.string().max(500),
        requiresConfirmation: z.boolean(),
      }),
    )
    .max(MAX_ASSUMPTIONS),
  questionText: z.string().max(2000).nullable(),
  questionField: z.string().max(120).nullable(),
});

export type InterviewStepInput = z.infer<typeof interviewStepInputSchema>;

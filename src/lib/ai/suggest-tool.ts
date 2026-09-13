import "server-only";

import { z } from "zod";

import type { LlmToolDef } from "@/lib/ai/provider";
import type { AppLocale } from "@/i18n/routing";

/**
 * AI madde önerisi — `/api/contracts/[id]/suggest`.
 *
 * `review-tool.ts`in kardeşi (tek çağrı, tek zorlanmış araç), ama işi farklı:
 * risk kontrolü VAR OLAN metindeki tutarsızlığı işaretler, bu araç EKSİK
 * maddeyi bulup METNİNİ yazar. Çıktısı doğrudan belgeye girebildiği için iki
 * şey buradan ayrılıyor:
 *   1. Sistem promptu LOCALE ALIR (review'unki almıyor, o yalnızca TR) —
 *      önerilen madde sözleşmenin dilinde olmak zorunda.
 *   2. Her öneri `missing` taşır (FR-04): model taraf adı/tutar/tarih gibi
 *      bilmediği bir bilgiyi UYDURMAZ, gövdeye köşeli parantezli yer tutucu
 *      yazıp alan adını buraya koyar. Dizi `ContractSection.missing`e geçer.
 *
 * `rationale` belgeye YAZILMAZ — yalnızca öneri kartında gösterilir
 * (design.md §5: her AI çıktısı açıklanabilir olmalı).
 */
export const SUGGESTION_KINDS = ["add_clause", "revise_clause"] as const;

/**
 * Sunucu tarafı sınır. Şemaya `maxItems` YAZILAMAZ: OpenAI'ın strict
 * (structured outputs) alt kümesi `minItems`/`maxItems`i 400 ile reddediyor
 * ve bu araç oradan geçiyor (bkz. CLAUDE.md — aynı sebeple CONTRACT_TOOLS'tan
 * da sökülmüştü). Sınır açıklama metninde + aşağıdaki slice'ta.
 */
export const MAX_SUGGESTIONS = 5;

export const SUGGEST_TOOL: LlmToolDef = {
  name: "propose_suggestions",
  description:
    "Taslağa eklenebilecek veya iyileştirilebilecek maddeleri önerir. En fazla 5 öneri döndür. Bu bir hukuki görüş veya geçerlilik garantisi DEĞİLDİR.",
  inputSchema: {
    type: "object",
    properties: {
      suggestions: {
        type: "array",
        items: {
          type: "object",
          properties: {
            kind: {
              type: "string",
              enum: [...SUGGESTION_KINDS],
              description:
                "add_clause: belgede olmayan yeni bir madde. revise_clause: var olan bir bölümün yerine geçecek metin.",
            },
            sectionKey: {
              type: "string",
              description:
                "revise_clause için var olan bölümün key'i; add_clause için yeni bölümün key'i (snake_case).",
            },
            title: { type: "string", description: "Madde başlığı, sözleşmenin dilinde." },
            body: { type: "string", description: "Maddenin tam metni, sözleşmenin dilinde." },
            missing: {
              type: "array",
              items: { type: "string" },
              description:
                "Metinde köşeli parantezle yer tutucu bırakılan, kullanıcıdan alınması gereken bilgilerin adları. Yoksa boş dizi.",
            },
            rationale: {
              type: "string",
              description: "Bu öneri neden yapılıyor — tek cümle, kullanıcıya gösterilir.",
            },
          },
          required: ["kind", "sectionKey", "title", "body", "missing", "rationale"],
          additionalProperties: false,
        },
      },
    },
    required: ["suggestions"],
    additionalProperties: false,
  },
};

export const suggestionsInputSchema = z.object({
  suggestions: z.array(
    z.object({
      kind: z.enum(SUGGESTION_KINDS),
      sectionKey: z.string().min(1).max(80),
      title: z.string().min(1).max(200),
      body: z.string().min(1).max(8000),
      missing: z.array(z.string().max(200)),
      rationale: z.string().max(500),
    }),
  ),
});

export type SuggestionInput = z.infer<typeof suggestionsInputSchema>["suggestions"][number];

const TR = (contractType: string | null, standardSectionKeys: string[]) => `Sen bir sözleşme taslağını inceleyip EKSİK veya ZAYIF maddeler için somut öneriler üreten bir asistansın.

${contractType ? `Sözleşme türü: ${contractType}.` : "Sözleşme türü belirtilmemiş."}
${
  standardSectionKeys.length > 0
    ? `Bu tür için standart bölüm iskeleti: ${standardSectionKeys.join(", ")}. Yeni bir bölüm önerirken ÖNCELİKLE bu listeden, belgede henüz bulunmayan anahtarları kullan; paralel bir isimlendirme icat etme.`
    : "Bu tür için tanımlı bir bölüm iskeleti yok; anahtarları snake_case olarak sen belirle."
}

KURALLAR:
- Belgede ZATEN olan bir maddeyi yeniden önerme. Var olan bir maddeyi iyileştiriyorsan kind="revise_clause" ve o bölümün mevcut key'ini kullan.
- Bilmediğin hiçbir bilgiyi UYDURMA. Taraf adı, tutar, tarih, süre gibi belgede olmayan bir değere ihtiyaç duyuyorsan metne köşeli parantezli bir yer tutucu yaz (örn. "[gecikme faizi oranı]") ve o bilginin adını "missing" dizisine ekle.
- En fazla 5 öneri ver; azı çoğundan iyidir. Gerçekten eklenecek bir şey yoksa boş bir suggestions dizisiyle yine bu aracı çağır.
- Madde metnini sözleşme diliyle, belgedeki diğer maddelerin üslubuyla aynı tonda yaz.
- Hukuki görüş verme; "hatasız", "yasal olarak garantili" gibi kesinlik iddiaları kullanma.

Cevabını HER ZAMAN propose_suggestions aracını çağırarak ver — serbest metin yazma, başka bir araç kullanma. Öneri metinlerini TÜRKÇE yaz.`;

const EN = (contractType: string | null, standardSectionKeys: string[]) => `You review a contract draft and propose concrete clauses that are MISSING or WEAK.

${contractType ? `Contract type: ${contractType}.` : "Contract type not specified."}
${
  standardSectionKeys.length > 0
    ? `Standard section skeleton for this type: ${standardSectionKeys.join(", ")}. When proposing a new section, prefer keys from this list that are not yet in the document; do not invent a parallel naming scheme.`
    : "No section skeleton is defined for this type; choose snake_case keys yourself."
}

RULES:
- Never re-propose a clause the document already has. If you are improving an existing clause, use kind="revise_clause" with that section's existing key.
- Never fabricate information. If a clause needs a party name, amount, date or duration that is not in the document, write a bracketed placeholder (e.g. "[late payment interest rate]") and add the name of that information to the "missing" array.
- Give at most 5 suggestions; fewer is better than more. If there is genuinely nothing to add, still call this tool with an empty suggestions array.
- Write clause text in contract register, matching the tone of the existing sections.
- Don't give legal advice; avoid claiming the draft is "error-free" or "legally guaranteed".

ALWAYS answer by calling the propose_suggestions tool — no free text, no other tool. Write the suggestion text in ENGLISH.`;

export function buildSuggestSystemPrompt(
  locale: AppLocale,
  contractType: string | null,
  standardSectionKeys: string[],
): string {
  return locale === "en" ? EN(contractType, standardSectionKeys) : TR(contractType, standardSectionKeys);
}

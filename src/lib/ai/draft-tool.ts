import "server-only";

import { z } from "zod";
import { contractDraftingRules } from "./contract-rules";

import type { LlmToolDef, LlmSystemBlock } from "@/lib/ai/provider";
import type { AppLocale } from "@/i18n/routing";
import { sectionToolInputSchema } from "@/lib/contracts/schema";
import type { ContractTypeCode, InterviewState } from "@/lib/contracts/interview";

/**
 * Taslak motoru — `/api/contracts/[id]/draft`.
 *
 * Spec §18'in ayrımı: görüşme motoru "hangi bilgiler eksik?" sorusunu, bu
 * motor "bu bilgilerle sözleşme nasıl yazılmalı?" sorusunu yanıtlıyor. İkisi
 * ayrı rota, ayrı model, ayrı `maxTokens`, ayrı kota.
 *
 * `claude-opus-5` üzerinde çalışır (bkz. TASK_MODELS). Sözleşme başına TEK
 * çağrı olduğu için sonnet'e göre fiyat farkı amortize oluyor ve bu, ürünün
 * fiyatının dayandığı asıl metin. Aracın çağrılma garantisi `/review`daki
 * gibi prompt'un "HER ZAMAN aracı çağır" kuralı + `toolCalls[0]` kontrolü.
 */

/** Sunucu tarafı sınır — şemaya `maxItems` yazılamıyor (strict alt küme). */
export const MAX_DRAFT_SECTIONS = 30;

export const DRAFT_TOOL: LlmToolDef = {
  name: "write_contract_draft",
  description:
    "Toplanan bilgilerle sözleşme taslağının TÜM bölümlerini yazar. En fazla 30 bölüm. Bu bir hukuki görüş veya geçerlilik garantisi DEĞİLDİR.",
  inputSchema: {
    type: "object",
    properties: {
      sections: {
        type: "array",
        items: {
          type: "object",
          properties: {
            key: {
              type: "string",
              description:
                "Kısa, makine-okunur bölüm anahtarı. Sistem mesajındaki standart bölüm listesinde karşılığı varsa MUTLAKA onu kullan.",
            },
            title: { type: "string", description: "Bölümün görünen başlığı." },
            body: { type: "string", description: "Bölümün tam metni." },
            status: { type: "string", enum: ["draft"], description: "Her zaman 'draft'." },
            missing: {
              type: "array",
              items: { type: "string" },
              description:
                "Bu bölümde eksik kalan bilgilerin kısa adları. Bilmediğin bir taraf adı/tutar/tarih için gövdeye köşeli parantezli yer tutucu yaz ve alanı buraya ekle — ASLA uydurma.",
            },
          },
          required: ["key", "title", "body", "status", "missing"],
          additionalProperties: false,
        },
      },
    },
    required: ["sections"],
    additionalProperties: false,
  },
};

export const draftInputSchema = z.object({
  sections: z.array(sectionToolInputSchema).min(1).max(MAX_DRAFT_SECTIONS),
});

export type DraftInput = z.infer<typeof draftInputSchema>;

const RULES_TR = `Sen SözleşmeAI'nin Sözleşme Yazma Motorusun.

Sana bir görüşmeden toplanmış yapılandırılmış bilgiler veriliyor. İşin, bu bilgilerle Türk hukuku pratiğine uygun, okunabilir ve eksiksiz bir sözleşme TASLAĞI yazmak.

Kurallar:
1. YALNIZCA sana verilen bilgileri kullan. Taraf adı, tutar, tarih, adres gibi bir bilgi verilmediyse UYDURMA: gövdeye "[taraf adı girilmedi]" biçiminde köşeli parantezli bir yer tutucu yaz ve o alanı bölümün "missing" dizisine ekle.
2. İLK BÖLÜM HER ZAMAN taraflar olmalı ve anahtarı "parties" olmalı. Gövdesinde her taraf "Rol: Değer" biçiminde kendi satırında yazılmalı (ör. "Kiraya Veren: Ahmet Yılmaz"). İmza bloğu bu satırlardan türetiliyor.
3. Sistem mesajında standart bölüm listesi verildiyse o anahtarları kullan; paralel bir isimlendirme icat etme.
4. Her bölüm kendi başına okunabilir olsun. Madde numarası YAZMA — numaralandırmayı belge katmanı yapıyor.
5. Kesin hukuki tavsiye verme; bir maddenin her durumda geçerli olduğunu iddia etme; "hatasız sözleşme" türü garanti cümlesi kurma.
6. Varsayım listesi verildiyse o varsayımları metne yedir ama ilgili alanı "missing"e de ekle ki kullanıcı görsün.
7. Çelişkili bilgi kalmışsa kendi tercihini dayatma: yer tutucu bırak ve "missing"e yaz.
8. HER ZAMAN write_contract_draft aracını çağır. Düz metin yazma.`;

const RULES_EN = `You are the Contract Drafting Engine for SozlesmeAI.

You are given structured information gathered in an interview. Your job is to write a readable, complete contract DRAFT from it, consistent with Turkish contract practice.

Rules:
1. Use ONLY the information you were given. If a party name, amount, date or address was not provided, DO NOT invent it: write a bracketed placeholder such as "[party name not provided]" in the body and add that field to the section's "missing" array.
2. THE FIRST SECTION MUST ALWAYS be the parties, with the key "parties". In its body each party goes on its own line as "Role: Value" (e.g. "Landlord: Ahmet Yılmaz"). The signature block is derived from those lines.
3. If the system message lists standard section keys, use them; do not invent a parallel naming scheme.
4. Each section must read on its own. Do NOT write article numbers — the document layer numbers them.
5. Give no definitive legal advice, never claim a clause is valid in all circumstances, and never write an "error-free contract" style guarantee.
6. If assumptions were listed, fold them into the text but also add the field to "missing" so the user can see them.
7. If contradictory information remains, do not impose your own choice: leave a placeholder and list it in "missing".
8. ALWAYS call the write_contract_draft tool. Never write plain text.`;

function jsonSafe(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return "null";
  }
}

/**
 * `cacheable: true` HİÇBİR BLOKTA YOK ve bu sezgiye aykırı olduğu için
 * açıklanmalı: Anthropic'te önbellek YAZIMI girdinin ~1,25 katı ücretleniyor,
 * bu yol ise sözleşme başına TEK çağrı — 5 dakikalık TTL içinde geri okuyacak
 * ikinci bir çağrı yok. Yani bayrak ~5.000 girdi token'ı üzerinde saf bir zam
 * olurdu. Üstelik `provider/anthropic.ts`in `toUsage()`ı
 * `cache_creation_input_tokens`i `inputTokens` içine katlıyor, dolayısıyla o
 * zam maliyet raporunda EKSİK görünürdü: hem para harcatır hem harcattığını
 * gizlerdi.
 */
export function buildDraftSystemBlocks(args: {
  locale: AppLocale;
  code: ContractTypeCode | null;
  /** `contract_types.section_keys` — DB'den okunuyor, TS'e kopyalanmıyor. */
  sectionKeys: readonly string[];
  state: InterviewState;
  /**
   * Görüşme soru sınırında ya da tur kotasında bittiyse hâlâ eksik olan
   * ZORUNLU alan kimlikleri. Boşsa blok hiç yazılmaz.
   */
  missingRequired: readonly string[];
}): LlmSystemBlock[] {
  const { locale, code, sectionKeys, state, missingRequired } = args;
  const tr = locale === "tr";
  const blocks: LlmSystemBlock[] = [{ text: tr ? RULES_TR : RULES_EN }];
  blocks.push({ text: contractDraftingRules(code) });

  const context: string[] = [];
  context.push(tr ? "=== SÖZLEŞME BİLGİLERİ ===" : "=== CONTRACT INFORMATION ===");
  context.push((tr ? "Tür: " : "Type: ") + (code ?? (tr ? "belirlenmedi" : "undetermined")));

  if (sectionKeys.length > 0) {
    context.push(
      (tr ? "\nStandart bölüm anahtarları (bu sırayı izle): " : "\nStandard section keys (follow this order): ") +
        sectionKeys.join(", "),
    );
  }

  if (state.parties.length > 0) {
    context.push(tr ? "\nTARAFLAR:" : "\nPARTIES:");
    context.push(jsonSafe(state.parties));
  }

  context.push(tr ? "\nOLGULAR:" : "\nFACTS:");
  context.push(
    jsonSafe(Object.fromEntries(Object.entries(state.facts).map(([k, v]) => [k, v.value]))),
  );

  if (state.jurisdiction.country || state.jurisdiction.city) {
    context.push(
      (tr ? "\nYargı yeri: " : "\nJurisdiction: ") +
        [state.jurisdiction.city, state.jurisdiction.country].filter(Boolean).join(", "),
    );
  }

  const assumptions = state.assumptions.filter((a) => !a.requiresConfirmation || a.confirmed);
  if (assumptions.length > 0) {
    context.push(tr ? "\nVARSAYIMLAR (metne yedir, ama missing'e de yaz):" : "\nASSUMPTIONS (fold in, but also list in missing):");
    context.push(assumptions.map((a) => `- ${a.field} = ${jsonSafe(a.value)} (${a.reason})`).join("\n"));
  }

  if (missingRequired.length > 0) {
    context.push(
      tr
        ? "\nEKSİK ZORUNLU BİLGİLER (görüşmede toplanamadı — UYDURMA, ilgili bölüme köşeli parantezli yer tutucu yaz ve missing'e ekle):"
        : "\nMISSING REQUIRED INFORMATION (not collected in the interview — DO NOT invent it; write a bracketed placeholder in the relevant section and list it in missing):",
    );
    context.push(missingRequired.map((id) => `- ${id}`).join("\n"));
  }

  const open = state.ambiguities.filter((a) => !a.resolved);
  if (open.length > 0) {
    context.push(tr ? "\nÇÖZÜLMEMİŞ ÇELİŞKİLER (tercih YAPMA, yer tutucu bırak):" : "\nUNRESOLVED CONTRADICTIONS (do NOT choose, leave a placeholder):");
    context.push(open.map((a) => `- ${a.fields.join(", ")}: ${a.values.map((v) => jsonSafe(v)).join(" / ")}`).join("\n"));
  }

  context.push(
    tr
      ? `\nSözleşmeyi ${state.language === "tr" ? "TÜRKÇE" : "İNGİLİZCE"} yaz.`
      : `\nWrite the contract in ${state.language === "tr" ? "TURKISH" : "ENGLISH"}.`,
  );

  blocks.push({ text: context.join("\n") });
  return blocks;
}

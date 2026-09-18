import "server-only";

import { CONTRACT_TYPE_CODES } from "@/lib/contracts/interview";
import type { LlmToolDef } from "@/lib/ai/provider";

/**
 * strict:true + additionalProperties:false + required — claude-api skill'in
 * "yapılandırılmış çıktı" kuralı. Şema src/lib/contracts/schema.ts'teki zod
 * tanımıyla ELLE senkron tutulur (strict tool şemaları zod'dan otomatik
 * türetilmiyor); sunucu tarafında tool sonucu yine de sectionSchema'dan
 * geçirilir (bkz. app/api/contracts/[id]/turn/route.ts). `strict` bayrağının
 * kendisi artık sağlayıcı adaptörlerinin işi (bkz. src/lib/ai/provider/).
 *
 * DİKKAT — `minItems`/`maxItems` GİBİ SAYISAL SINIRLAR BURAYA YAZILAMAZ.
 * Strict alt küme bu anahtarları kabul etmez ve 400 döner. Kural 2026-09-13'te
 * OpenAI'ın strict (structured outputs) alt kümesi yüzünden yazıldı ama
 * SAĞLAYICIYA ÖZGÜ DEĞİL: Anthropic'in `strict: true`su da aynı üç şeyi
 * istiyor — her alan `required` içinde, her düzeyde `additionalProperties:
 * false`, sayısal sınır yok. OpenAI sökülünce kural yerinde kaldı, yalnızca
 * sahibi değişti. Sınır iki yerde yaşar: modele `description` metniyle
 * söylenir, sunucuda zod ile zorlanır.
 */
const sectionInputSchema = {
  type: "object",
  properties: {
    key: {
      type: "string",
      description: "Kısa, makine-okunur bölüm anahtarı (ör. 'payment'). Var olan bir anahtarla aynıysa o bölüm GÜNCELLENİR.",
    },
    title: { type: "string", description: "Bölümün görünen başlığı." },
    body: { type: "string", description: "Bölümün tam metni." },
    status: { type: "string", enum: ["draft", "approved"] },
    missing: {
      type: "array",
      items: { type: "string" },
      description: "Bu bölümde eksik veya belirsiz kalan bilgilerin kısa açıklamaları. Bilinmeyen bilgi UYDURULMAZ, buraya yazılır.",
    },
  },
  required: ["key", "title", "body", "status", "missing"],
  additionalProperties: false,
} as const;

export const CONTRACT_TOOLS: LlmToolDef[] = [
  {
    name: "propose_contract_type",
    description:
      "Kullanıcının anlattığı ihtiyaca göre uygun sözleşme türünü önerir (FR-03). Kullanıcı onaylayana veya değiştirene kadar tür kesinleşmiş sayılmaz.",
    inputSchema: {
      type: "object",
      properties: {
        // Kodların TAMAMI — tek kaynak `interview/codes.ts` (H7 kapandı).
        // Bu liste uzun süre üç koddaydı ve `contract_types` CHECK'i
        // 2026-09-12'den beri altısına izin verdiği hâlde kira/iş/istifa
        // sözleşmesini sohbette anlatan kullanıcının `contract_type`'ı null
        // kalıyordu; sonuç olarak `/suggest` boş bir `section_keys` okuyup
        // sessizce zayıflamış öneri üretiyordu.
        //
        // 2026-09-14'ten beri listede şekle bağlı türler de var (kefalet,
        // taşınmaz/araç satışı, limited pay devri). Onların hazır şablonu
        // YOK; burada bulunmalarının tek sebebi, model ihtiyacı doğru
        // sınıflandırsın ki ekran "bu belge tek başına geçerli değildir"
        // uyarısını gösterebilsin (`contract_types.form_requirement`).
        code: { type: "string", enum: [...CONTRACT_TYPE_CODES] },
        reason: { type: "string", description: "Bu türün neden uygun olduğuna dair tek cümlelik gerekçe." },
      },
      required: ["code", "reason"],
      additionalProperties: false,
    },
  },
  {
    name: "ask_missing_info",
    description:
      "Taslak için eksik olan bilgileri kullanıcıya kısa ve sıralı sorular halinde sorar (FR-02). Aynı bilgiyi tekrar sorma — sohbet geçmişinde zaten cevaplanmışsa bu aracı kullanma.",
    inputSchema: {
      type: "object",
      properties: {
        questions: {
          type: "array",
          items: { type: "string" },
          description: "En az 1, en fazla 4 kısa soru. Bu sınır şemada değil burada zorlanır (bkz. dosya başlığı).",
        },
      },
      required: ["questions"],
      additionalProperties: false,
    },
  },
  {
    name: "upsert_sections",
    description:
      "Sözleşme taslağının bir veya daha fazla bölümünü yazar/günceller (FR-04, FR-05). Yeni bir taslak oluştururken TÜM bölümleri; bir düzenleme isteğinde YALNIZCA değişen bölümleri gönder.",
    inputSchema: {
      type: "object",
      properties: {
        sections: { type: "array", items: sectionInputSchema },
      },
      required: ["sections"],
      additionalProperties: false,
    },
  },
];

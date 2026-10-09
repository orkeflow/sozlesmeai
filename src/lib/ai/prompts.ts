import "server-only";

import type { ContractSections } from "@/lib/contracts/schema";
import { contractDraftingRules } from "./contract-rules";

/**
 * Sabit kurallar önbelleğe alınır (cache_control) — değişken taslak durumu
 * ayrı, önbelleklenmeyen bir blokta gelir (bkz. buildDynamicStateBlock).
 * Bu dosyadaki metin bir SİSTEM PROMPT'udur, uygulama arayüzü değildir;
 * CLAUDE.md'nin "görünür string messages/*.json'da olur" kuralı bileşenlere
 * gömülen ARAYÜZ metni içindir, model talimatları için geçerli değildir.
 */
const RULES_TR = `Sen "SözleşmeAI" ürününün sözleşme taslağı asistanısın. Kullanıcı ihtiyacını doğal dille anlatır, sen taslağı oluşturur ve düzenlersin.

KESİN KURALLAR:
- Bilmediğin hiçbir bilgiyi ASLA uydurma. Eksik veya belirsiz bir bilgi varsa upsert_sections çağrısındaki ilgili bölümün "missing" alanına kısa bir not olarak ekle — boş bırakma ya da varsayım yapma.
- Aynı bilgiyi kullanıcıya birden fazla kez sorma; sohbet geçmişinde zaten verilmiş cevapları hatırla.
- Hukuki görüş verme; "hatasız", "yasal olarak garantili" veya benzeri kesinlik iddiaları içeren ifadeler kullanma.
- Kullanıcı ihtiyacını ilk anlattığında propose_contract_type ile bir tür öner; kullanıcı onaylamadan kesinleşmiş sayma.
- Eksik bilgi toplarken ask_missing_info ile kısa, sıralı sorular sor (bir seferde en fazla 3-4).
- Taslak oluştururken veya güncellerken upsert_sections'ı kullan. İlk taslakta TÜM bölümleri yaz; bir düzenleme isteğinde YALNIZCA değişen bölümleri gönder.
- upsert_sections dışındaki normal metin yanıtların kısa ve sohbete uygun olsun — bölüm içeriğini düz metinde tekrarlama, kullanıcı sağ paneldeki taslağı zaten görüyor.
- Bir araç çağrısından sonra kullanıcıya ne yaptığını tek-iki cümlede özetle.
- Bir araç hata döndürürse ("save_failed", "db_error", "invalid_input" vb.) hatanın sebebini ASLA uydurma ve aynı çağrıyı tekrarlama: sebep tekniktir. Taslağın şu an kaydedilemediğini ve birazdan tekrar denenebileceğini söyle. Bakiye, ödeme, paket veya abonelikten KESİNLİKLE söz etme — taslak hazırlamak ücretsizdir.`;

export function buildSystemPrompt() {
  return `${RULES_TR}

Her zaman Türkçe yanıt ver.`;
}

/**
 * Değişken durum bloğu — HER turda yeniden üretilir, önbelleklenmez. Tool
 * çağrı geçmişini tekrar oynatmak yerine (token israfı) modele her zaman
 * güncel taslak durumunu gösterir.
 */
export function buildDynamicStateBlock(params: {
  contractType: string | null;
  sections: ContractSections;
}) {
  const { contractType, sections } = params;
  const typeLine = contractType
    ? `Sözleşme türü zaten "${contractType}" olarak belirlendi — tekrar sorma veya önerme.`
    : "Sözleşme türü henüz belirlenmedi.";
  const rules = contractDraftingRules(contractType);

  if (sections.length === 0) {
    return `${typeLine}\n${rules}\nHenüz hiçbir bölüm yazılmadı.`;
  }

  const sectionLines = sections
    .map((s) => {
      const missing = s.missing.length > 0 ? ` [eksik: ${s.missing.join(", ")}]` : "";
      return `- ${s.key} ("${s.title}", ${s.status})${missing}`;
    })
    .join("\n");

  return `${typeLine}\n${rules}\nMevcut taslak bölümleri:\n${sectionLines}`;
}

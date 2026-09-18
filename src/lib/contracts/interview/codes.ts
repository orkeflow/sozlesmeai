/**
 * Sözleşme türü kodları — `contract_types(code)` CHECK'inin TS aynası
 * (20260914100000_contract_type_form_requirement.sql:3).
 *
 * Bu dosya BİLEREK küçük ve saf: `server-only` yok, React yok, zod yok.
 * Hem sunucu rotaları hem istemcideki interview paneli import ediyor; ağır
 * bir bağımlılık buraya girerse istemci paketine de girer.
 *
 * Tek kaynak olması önemli: `propose_contract_type` tool'unun enum'u,
 * interview tool'unun enum'u ve registry hep buradan besleniyor. H7 sapması
 * 2026-09-14'te KAPANDI: `contract-tools.ts` artık enum'unu elle yazmıyor,
 * bu diziden türetiyor — aksi hâlde iki AI yolu farklı tür kümeleri görür.
 *
 * Son dört kodun HAZIR ŞABLONU YOK ve olmayacak: şekle bağlı sözleşmeler
 * (tapu / noter / el yazısı) bir PDF ile geçerli hale gelemez. Sözlükte
 * durmalarının tek sebebi, modelin ihtiyacı sınıflandırıp ekrandaki şekil
 * uyarısını tetikleyebilmesi — `contract_types.form_requirement`.
 *
 * `resignation` 2026-09-18'DE ÇIKARILDI: ürün artık dilekçe üretmiyor.
 * İstifa belgesi tek taraflı bir dilekçeydi; hazır şablonu ve
 * `contract_types` satırı da aynı gün silindi (20260918120000). Kod burada
 * kalsaydı model ihtiyacı yine `resignation` diye sınıflandırır, DB'deki FK
 * reddeder ve kullanıcı sebebini göremediği bir hatayla karşılaşırdı.
 */
export const CONTRACT_TYPE_CODES = [
  "service",
  "nda",
  "freelance",
  "rental",
  "employment",
  "real_estate_sale",
  "vehicle_sale",
  "surety",
  "limited_share_transfer",
] as const;

export type ContractTypeCode = (typeof CONTRACT_TYPE_CODES)[number];

export function isContractTypeCode(value: string): value is ContractTypeCode {
  return (CONTRACT_TYPE_CODES as readonly string[]).includes(value);
}

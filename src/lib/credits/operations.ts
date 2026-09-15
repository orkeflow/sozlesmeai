/**
 * `contracts.origin` → ücretlendirme işlemi ve AI yetkisi.
 *
 * 2026-09-15'ten beri PDF'in ücreti sözleşmenin DOĞUŞ YOLUNA bağlı:
 *   origin 'ai'       → pdf_generate_ai       (10 kredi, AI özellikleri açık)
 *   origin 'template' → pdf_generate_template ( 3 kredi, AI özellikleri KAPALI)
 *
 * RAKAMLAR BURADA YOK ve olmamalı: 10 ve 3 `operation_costs` tablosunda veri
 * olarak yaşıyor (20260907160000'den beri süren doktrin — bir işlemin kredi
 * maliyetini değiştirmek bir migration'dır, bir deploy değil). Bu dosya
 * yalnızca "hangi origin hangi İŞLEM ADINI kullanır" eşlemesini tutuyor.
 *
 * Tek dosyada olmasının sebebi altı rotanın (pdf/turn/review/suggest/interview/
 * draft) aynı ternary'yi kopyalamak zorunda kalması; kopyaların biri güncellenmeyi
 * unutulursa sonuç sessiz bir fiyat hatası olur.
 */
import { z } from "zod";

/** `contracts.origin` CHECK'inin TS aynası — DB'deki eşlemenin değil, DEĞER
 *  KÜMESİNİN aynası (aynı kural `form-requirement.ts`te yazılı). */
export const contractOriginSchema = z.enum(["ai", "template"]);
export type ContractOrigin = z.infer<typeof contractOriginSchema>;

/**
 * DB'den gelen `string`i daraltır. Beklenmedik bir değer 'ai'ya düşer ve bu
 * yön BİLEREK seçildi: 'ai' pahalı taraf ve AI'ı açık bırakıyor, yani hata
 * "fazla ücret + çalışan ürün" (görünür) olur, "az ücret + çalışan ürün"
 * (sessiz gelir kaybı) değil. Kolonun DB default'u da aynı yönde.
 */
export function toContractOrigin(value: unknown): ContractOrigin {
  return contractOriginSchema.safeParse(value).data ?? "ai";
}

/**
 * `can_afford` ve `consume_credits`in `p_operation` argümanı.
 *
 * Dönüş tipi bilerek dar: `can_afford` bilinmeyen bir işlem adında artık
 * `false` dönüyor (20260915110000), yani elle yazılmış bir dize yazım hatası
 * kullanıcıyı sessizce 402'ye düşürürdü. Birleşim tipi bunu derleme zamanına
 * taşıyor.
 */
export function pdfOperationFor(origin: ContractOrigin): "pdf_generate_ai" | "pdf_generate_template" {
  return origin === "template" ? "pdf_generate_template" : "pdf_generate_ai";
}

/**
 * Şablondan doğan sözleşmede AI yolları kapalıdır (ürün kararı 2026-09-15):
 * /turn, /review, /suggest, /interview, /draft 403 `ai_not_available` döner ve
 * ilgili düğmeler HİÇ render edilmez.
 *
 * Elle düzenleme, sürüm geçmişi, onay, PDF, arşiv ve paylaşım bu katmanda da
 * açıktır — kapatılan şey AI, ürünün geri kalanı değil.
 */
export function aiEnabledFor(origin: ContractOrigin): boolean {
  return origin === "ai";
}

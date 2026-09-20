/**
 * PDF ücretlendirmesinin işlem adı.
 *
 * 2026-09-20'den beri TEK FİYAT: sözleşmenin nasıl doğduğuna (`contracts.origin`)
 * bakılmaksızın PDF'i tek bir işlem adıyla ücretlendiriliyor ve AI özellikleri her
 * sözleşmede açık. Bu dosya 2026-09-15 ile 2026-09-20 arasında origin → işlem adı /
 * AI yetkisi eşlemesini tutuyordu; iki katman kalkınca eşlenecek bir şey kalmadı.
 *
 * RAKAM BURADA YOK ve olmamalı: 5 kredi `operation_costs` tablosunda veri olarak
 * yaşıyor (20260907160000'den beri süren doktrin — bir işlemin kredi maliyetini
 * değiştirmek bir migration'dır, bir deploy değil).
 *
 * Sabit olmasının sebebi altı çağrı yerinin (pdf/turn/review/suggest/interview/draft)
 * aynı dizeyi elle yazmak zorunda kalması: `can_afford` bilinmeyen işlem adında
 * `false` dönüyor (20260915110000), yani bir yazım hatası kullanıcıyı sessizce 402'ye
 * düşürürdü. Tek sabit bunu derleme zamanına taşıyor.
 */
export const PDF_OPERATION = "pdf_generate" as const;

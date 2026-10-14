/**
 * Ödeme öncesi cayma onayının SÜRÜMÜ — `pdf_payment_consents.policy_version`
 * ve `document_packs.consent_policy_version`.
 *
 * Kaydedilen şey onayın kendisi değil, HANGİ METNE verildiği: bu değer, o gün
 * yayında olan iade politikasına (`legal.refunds`) ve üç onay kutusu metnine
 * karşılık gelir — tek belge ödemesi (`dashboard.contractScreen.pdf.consentLabel`),
 * paketten belge kullanımı (`pdf.spendConsentLabel`) ve paket satın alma öncesi
 * bilgilendirme (`dashboard.pages.settings.documents.consentLabel`). Tek bir İade
 * Politikası olduğu için üçü aynı sürümü taşır; paketten kullanım onayı `pack:`
 * referansıyla ayırt edilir. Metinlerden biri anlamca değişirse bu tarih de
 * değişir — eski kayıtlar eski metne bağlı kalır.
 *
 * 2026-10-09: Lemon Squeezy ile yeniden açıldı (önceki sürüm "2026-09-30",
 * Paddle dönemi iade metnine bağlıydı). 2026-10-14: belge paketleri (yeni İade
 * Politikası maddesi ve iki yeni onay metni). Bu tarih, `legal.refunds.lastUpdated`
 * ve `legal.effectiveDate` deploy günüyle BİRLİKTE değişir (/lawyer
 * 2026-10-14-belge-paketleri.md).
 *
 * Saf sabit, `server-only` yok: istemci checkout isteğinde gönderir, sunucu
 * aynı değerle karşılaştırır (başka bir sürümü kabul etmez).
 */
export const PDF_CONSENT_POLICY_VERSION = "2026-10-14";

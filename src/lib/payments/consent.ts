/**
 * Ödeme öncesi cayma onayının SÜRÜMÜ — `pdf_payment_consents.policy_version`.
 *
 * Kaydedilen şey onayın kendisi değil, HANGİ METNE verildiği: bu değer, o gün
 * yayında olan iade politikasına (`legal.refunds`) ve onay kutusu metnine
 * (`dashboard.contractScreen.pdf.consentLabel`) karşılık gelir. Metinlerden
 * biri anlamca değişirse bu tarih de değişir — eski kayıtlar eski metne
 * bağlı kalır.
 *
 * 2026-10-09: Lemon Squeezy ile yeniden açıldı (önceki sürüm "2026-09-30",
 * Paddle dönemi iade metnine bağlıydı).
 *
 * Saf sabit, `server-only` yok: istemci checkout isteğinde gönderir, sunucu
 * aynı değerle karşılaştırır (başka bir sürümü kabul etmez).
 */
export const PDF_CONSENT_POLICY_VERSION = "2026-10-09";

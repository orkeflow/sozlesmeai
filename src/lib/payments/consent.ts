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
 * 2026-10-15: sözleşme hakkı + Aylık Sınırsız (/lawyer hak-ve-abonelik). Bu
 * sürüme kaydedilen beş metin: hak satın alma (`billing.rights.consentLabel`),
 * sözleşme ekranından satın alma (`…pdf.purchaseConsentLabel` +
 * `…pdf.immediateConsentLabel`), haktan anında harcama
 * (`…pdf.spendConsentLabel`), abonelik bilgilendirmesi
 * (`billing.subscription.consentLabel`) ve aboneliğin hemen başlaması
 * (`billing.subscription.startConsentLabel`) — hepsi `legal.refunds` ile.
 * DAĞITIM GÜNÜNE taşınır, `legal.refunds.lastUpdated` ve `legal.effectiveDate`
 * ile birlikte.
 *
 * 2026-10-16: aynı beş metin, cayma hak başına (/lawyer R9 Seçenek 1:
 * kullanılmamış haklarda 14 gün cayma korunur) — deploy günü.
 *
 * Saf sabit, `server-only` yok: istemci checkout isteğinde gönderir, sunucu
 * aynı değerle karşılaştırır (başka bir sürümü kabul etmez).
 */
export const PDF_CONSENT_POLICY_VERSION = "2026-10-16";

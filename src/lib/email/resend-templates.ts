/**
 * Resend Templates sözleşmesi: hangi e-posta hangi şablon alias'ıyla gider ve
 * şablon hangi değişkenleri bekler. Uygulama (`templates.ts`) ve seed betiği
 * (`scripts/seed-resend-templates.mjs`) bu TEK listeyi okur.
 *
 * Saf modül, import yok: düz Node seed betiği bu dosyayı TypeScript olarak
 * doğrudan içe aktarıyor.
 *
 * Resend şablonlarında koşul ve dil sürümü yok (docs/email-resend.md "Resend
 * Templates"), bu yüzden:
 * - her dil ayrı bir şablon (`-tr` / `-en`);
 * - notlu paylaşım ayrı bir şablon (`share-note-*`), notsuzda boş bir alıntı
 *   kutusu kalmasın diye.
 *
 * Bir alias'ı ya da değişken adını değiştirmek panelde VAR OLAN şablonları
 * güncellemez: panelde de elle değiştirilir. Şablonda kullanılan bir değişken
 * gönderimde yoksa Resend e-postayı reddeder.
 */

export const TEMPLATE_VARIABLES = {
  pdfReady: ["CONTRACT_TITLE", "CTA_URL"],
  share: ["SENDER", "SENDER_EMAIL", "CONTRACT_TITLE", "CTA_URL"],
  shareNote: ["SENDER", "SENDER_EMAIL", "CONTRACT_TITLE", "CTA_URL", "NOTE"],
  contact: ["NAME", "VISITOR_EMAIL", "VISITOR_LOCALE", "MESSAGE"],
  /*
   * Abonelik (2026-10-14, /lawyer hak-ve-abonelik R3): abonelik sözleşmesinin
   * kalıcı veri saklayıcıdaki kopyası (6502 m. 52/2; Abonelik Yön. 5/1, 6) ve
   * sona erdirme bildirimi (Yön. 25/1). Satıcı adresi ve telefonu
   * `legal.entity`ten gelir — ikisi de boşken e-posta eksik künyeyle gider
   * (açılış engeli, docs/open-items.md).
   */
  subscriptionStarted: [
    "SELLER",
    "SELLER_ADDRESS",
    "SELLER_PHONE",
    "SELLER_EMAIL",
    "START_DATE",
    "PRICE_LINE",
    "RENEWS_AT",
    "CTA_URL",
    "TERMS_URL",
    "REFUNDS_URL",
  ],
  subscriptionCancelled: ["END_DATE", "CTA_URL"],
  subscriptionEndedNow: ["END_DATE", "CTA_URL"],
} as const;

export type TemplateKind = keyof typeof TEMPLATE_VARIABLES;

export type TemplateVariables<K extends TemplateKind> = Record<(typeof TEMPLATE_VARIABLES)[K][number], string>;

const ALIAS_BASE: Record<TemplateKind, string> = {
  pdfReady: "pdf-ready",
  share: "share",
  shareNote: "share-note",
  contact: "contact",
  subscriptionStarted: "subscription-started",
  subscriptionCancelled: "subscription-cancelled",
  subscriptionEndedNow: "subscription-ended-now",
};

/** Tüm e-postalar yalnızca Türkçe (İngilizce sürüm 2026-10-02'de kaldırıldı). */
export const TEMPLATE_LOCALES: Record<TemplateKind, readonly string[]> = {
  pdfReady: ["tr"],
  share: ["tr"],
  shareNote: ["tr"],
  contact: ["tr"],
  subscriptionStarted: ["tr"],
  subscriptionCancelled: ["tr"],
  subscriptionEndedNow: ["tr"],
};

export function templateAlias(kind: TemplateKind, locale: string): string {
  return `${ALIAS_BASE[kind]}-${locale}`;
}

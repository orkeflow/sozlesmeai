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
} as const;

export type TemplateKind = keyof typeof TEMPLATE_VARIABLES;

export type TemplateVariables<K extends TemplateKind> = Record<(typeof TEMPLATE_VARIABLES)[K][number], string>;

const ALIAS_BASE: Record<TemplateKind, string> = {
  pdfReady: "pdf-ready",
  share: "share",
  shareNote: "share-note",
  contact: "contact",
};

/** İletişim e-postası yalnızca Türkçe: destek kutusunu okuyan taraf için. */
export const TEMPLATE_LOCALES: Record<TemplateKind, readonly string[]> = {
  pdfReady: ["tr", "en"],
  share: ["tr", "en"],
  shareNote: ["tr", "en"],
  contact: ["tr"],
};

export function templateAlias(kind: TemplateKind, locale: string): string {
  return `${ALIAS_BASE[kind]}-${locale}`;
}

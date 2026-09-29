import "server-only";

import { getTranslations } from "next-intl/server";

import type { AppLocale } from "@/i18n/routing";
import { siteOrigin } from "@/lib/site-url";
import { renderEmail } from "./layout";

/**
 * Uygulama e-postaları. Metinler `messages/*.json` → `email` ad alanında;
 * `getTranslations({ locale, namespace })` açık dil biçimiyle çağrılıyor, çünkü
 * çağıranların ikisi `[locale]` segmentinin dışında (Creem webhook'u) ya da
 * alıcının dili isteğin dilinden farklı olabiliyor — PDF'in
 * `contract-html.ts`'teki deseni.
 *
 * Bağlantılar `siteOrigin()`den kurulur, `getBaseUrl()`den değil: webhook'ta
 * istek başlığı Creem'in, kullanıcının değil.
 */

export type BuiltEmail = { subject: string; html: string; text: string };

async function common(locale: AppLocale) {
  const t = await getTranslations({ locale, namespace: "email.common" });
  return {
    fallbackHint: t("fallbackHint"),
    automated: t("automated"),
    draftNotice: t("draftNotice"),
  };
}

/** Ödeme alındı — Creem webhook'u `grant` başarılı olduktan sonra. */
export async function buildPdfReadyEmail(input: {
  locale: AppLocale;
  contractId: string;
  contractTitle: string;
}): Promise<BuiltEmail> {
  const t = await getTranslations({ locale: input.locale, namespace: "email.pdfReady" });
  const c = await common(input.locale);
  const url = `${siteOrigin()}/${input.locale}/contracts/${input.contractId}`;

  const { html, text } = renderEmail({
    locale: input.locale,
    origin: siteOrigin(),
    preheader: t("preheader"),
    heading: t("heading"),
    paragraphs: [t("p1"), t("p2")],
    details: [{ label: t("contractLabel"), value: input.contractTitle }],
    cta: { label: t("cta"), url, fallbackHint: c.fallbackHint },
    footer: [t("receipt"), c.draftNotice, c.automated],
  });
  return { subject: t("subject", { title: input.contractTitle }), html, text };
}

/** Sözleşmeyi e-postayla paylaş — alıcı, gönderenin seçtiği adres. */
export async function buildShareEmail(input: {
  locale: AppLocale;
  senderName: string;
  senderEmail: string;
  contractTitle: string;
  token: string;
  note: string | null;
}): Promise<BuiltEmail> {
  const t = await getTranslations({ locale: input.locale, namespace: "email.share" });
  const c = await common(input.locale);
  const url = `${siteOrigin()}/${input.locale}/s/${input.token}`;
  const sender = input.senderName;

  const { html, text } = renderEmail({
    locale: input.locale,
    origin: siteOrigin(),
    preheader: t("preheader", { sender }),
    heading: t("heading", { sender }),
    paragraphs: [t("p1"), t("p2")],
    details: [{ label: t("contractLabel"), value: input.contractTitle }],
    quote: input.note ? { label: t("noteLabel", { sender }), text: input.note } : undefined,
    cta: { label: t("cta"), url, fallbackHint: c.fallbackHint },
    footer: [t("sentBy", { sender, email: input.senderEmail }), c.draftNotice],
  });
  return { subject: t("subject", { sender, title: input.contractTitle }), html, text };
}

/** İletişim formu — destek kutusuna. Dili sabit: kutuyu okuyan taraf. */
export async function buildContactEmail(input: {
  name: string;
  email: string;
  message: string;
  visitorLocale: AppLocale;
}): Promise<BuiltEmail> {
  const locale: AppLocale = "tr";
  const t = await getTranslations({ locale, namespace: "email.contact" });

  const { html, text } = renderEmail({
    locale,
    origin: siteOrigin(),
    preheader: t("preheader", { name: input.name }),
    heading: t("heading"),
    paragraphs: [t("p1")],
    details: [
      { label: t("nameLabel"), value: input.name },
      { label: t("emailLabel"), value: input.email },
      { label: t("localeLabel"), value: input.visitorLocale },
    ],
    quote: { label: t("messageLabel"), text: input.message },
    footer: [t("footer")],
  });
  return { subject: t("subject", { name: input.name }), html, text };
}

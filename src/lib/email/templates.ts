import "server-only";

import { getTranslations } from "next-intl/server";

import type { AppLocale } from "@/i18n/routing";
import {
  PRICE_SUBSCRIPTION_FIRST_MONTH_TRY,
  PRICE_SUBSCRIPTION_MONTHLY_TRY,
  formatTry,
} from "@/lib/billing/price";
import { siteOrigin } from "@/lib/site-url";
import { renderEmail, type EmailContent } from "./layout";

/**
 * Uygulama e-postaları: konu + HTML + düz metin, gönderim anında burada kurulur
 * (2026-12-11'den beri; öncesinde gövde Resend panelindeki şablonlardaydı).
 * Metinler `messages/*.json` → `email.*`; tasarım `layout.ts` → `renderEmail()`.
 *
 * `getTranslations({ locale, namespace })` açık dil biçimiyle çağrılıyor, çünkü
 * çağıranlardan biri `[locale]` segmentinin dışında (ödeme webhook'u) ve
 * alıcının dili isteğin dilinden farklı olabiliyor.
 *
 * Değerler HAM geçirilir: `renderEmail()` her metni, etiketi, değeri ve
 * bağlantıyı kendisi kaçışlar (çift kaçış olmasın). Konu satırı HTML değil;
 * başlık enjeksiyonunu `gmail.ts` engeller.
 *
 * Bağlantılar `siteOrigin()`den kurulur, `getBaseUrl()`den değil: webhook'ta
 * istek başlığı ödeme sağlayıcısının, kullanıcının değil.
 */

export type BuiltEmail = { subject: string; html: string; text: string };

type Body = Omit<EmailContent, "locale" | "origin">;

function build(locale: AppLocale, subject: string, body: Body): BuiltEmail {
  return { subject, ...renderEmail({ locale, origin: siteOrigin(), ...body }) };
}

function common(locale: AppLocale) {
  return getTranslations({ locale, namespace: "email.common" });
}

/** Ödeme alındı — ödeme webhook'u, hak bir sözleşmeye harcandıktan sonra. */
export async function buildPdfReadyEmail(input: {
  locale: AppLocale;
  contractId: string;
  contractTitle: string;
}): Promise<BuiltEmail> {
  const t = await getTranslations({ locale: input.locale, namespace: "email.pdfReady" });
  const c = await common(input.locale);
  const url = `${siteOrigin()}/${input.locale}/contracts/${input.contractId}`;

  return build(input.locale, t("subject", { title: input.contractTitle }), {
    preheader: t("preheader"),
    heading: t("heading"),
    paragraphs: [t("p1"), t("p2")],
    details: [{ label: t("contractLabel"), value: input.contractTitle }],
    cta: { label: t("cta"), url, fallbackHint: c("fallbackHint") },
    footer: [c("draftNotice"), c("automated")],
  });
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

  return build(input.locale, t("subject", { sender, title: input.contractTitle }), {
    preheader: t("preheader", { sender }),
    heading: t("heading", { sender }),
    paragraphs: [t("p1"), t("p2")],
    details: [{ label: t("contractLabel"), value: input.contractTitle }],
    quote: input.note ? { label: t("noteLabel", { sender }), text: input.note } : undefined,
    cta: { label: t("cta"), url, fallbackHint: c("fallbackHint") },
    footer: [t("sentBy", { sender, email: input.senderEmail }), c("draftNotice")],
  });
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

  return build(locale, t("subject", { name: input.name }), {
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
}

/* ── Abonelik (2026-10-14, /lawyer hak-ve-abonelik R3) ──────────────────── */

/** E-postadaki tarihler: Türkçe uzun biçim, İstanbul saati (alıcı Türkiye'de). */
function formatEmailDate(iso: string | Date, locale: AppLocale): string {
  return new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : locale, {
    dateStyle: "long",
    timeZone: "Europe/Istanbul",
  }).format(typeof iso === "string" ? new Date(iso) : iso);
}

/**
 * "Aboneliğin başladı" — abonelik sözleşmesinin temel koşullarının KALICI
 * kopyası (6502 m. 52/2; Abonelik Yön. 5/1, 6). Bağlantı tek başına yetmez:
 * koşullar gövdede yazılı (`email.subscriptionStarted.p1…p7`).
 * Satıcı künyesi `legal.entity`ten (adres/telefon boşsa boş gider — açılış
 * engeli). Fiyat satırı ekrandaki kartla aynı mesajdan ve `price.ts`ten.
 */
export async function buildSubscriptionStartedEmail(input: {
  locale: AppLocale;
  startedAt: Date;
  renewsAt: string | null;
}): Promise<BuiltEmail> {
  const t = await getTranslations({ locale: input.locale, namespace: "email.subscriptionStarted" });
  const c = await common(input.locale);
  const tEntity = await getTranslations({ locale: input.locale, namespace: "legal.entity" });
  const tSub = await getTranslations({ locale: input.locale, namespace: "billing.subscription" });
  const origin = siteOrigin();

  const legalName = tEntity("legalName");
  const seller = legalName || `${tEntity("ownerName")} (${tEntity("tradeName")})`;
  const monthly = PRICE_SUBSCRIPTION_MONTHLY_TRY;
  const first = PRICE_SUBSCRIPTION_FIRST_MONTH_TRY;
  const priceLine =
    monthly === null
      ? ""
      : first !== null
        ? tSub("priceWithIntro", { first: formatTry(first), monthly: formatTry(monthly) })
        : tSub("price", { monthly: formatTry(monthly) });

  return build(input.locale, t("subject"), {
    preheader: t("preheader"),
    heading: t("heading"),
    paragraphs: [t("p1"), t("p2"), t("p3"), t("p4"), t("p5"), t("p6"), t("p7")],
    details: [
      { label: t("planLabel"), value: t("planValue") },
      { label: t("startLabel"), value: formatEmailDate(input.startedAt, input.locale) },
      { label: t("priceLabel"), value: priceLine },
      {
        label: t("renewsLabel"),
        value: input.renewsAt ? formatEmailDate(input.renewsAt, input.locale) : "",
      },
      { label: t("sellerLabel"), value: seller },
      { label: t("addressLabel"), value: tEntity("address") },
      { label: t("phoneLabel"), value: tEntity("phone") },
      { label: t("emailLabel"), value: tEntity("email") },
    ],
    cta: { label: t("cta"), url: `${origin}/${input.locale}/billing`, fallbackHint: c("fallbackHint") },
    footer: [
      t("termsLine", { terms: `${origin}/${input.locale}/terms` }),
      t("refundsLine", { refunds: `${origin}/${input.locale}/refunds` }),
      c("automated"),
    ],
  });
}

/**
 * Sona erdirme bildirimi (Abonelik Yön. 25/1). `now`: abone "hemen sona
 * ersin" dedi — kalan günlerin iadesi metinde; çağıran destek kutusunu gizli
 * kopyaya ekler (iadeyi operatör yapar).
 */
export async function buildSubscriptionEndEmail(input: {
  locale: AppLocale;
  mode: "period_end" | "now";
  endsAt: string | Date;
}): Promise<BuiltEmail> {
  const t = await getTranslations({
    locale: input.locale,
    namespace: input.mode === "now" ? "email.subscriptionEndedNow" : "email.subscriptionCancelled",
  });
  const c = await common(input.locale);

  return build(input.locale, t("subject"), {
    preheader: t("preheader"),
    heading: t("heading"),
    // subscriptionCancelled p3: "hemen sona ersin + kalan gün iadesi" seçeneği —
    // LS portalından yapılan iptal dönem sonunda biter (/lawyer 2026-10-15 R13-b).
    paragraphs: [t("p1"), t("p2"), t("p3")],
    details: [{ label: t("endLabel"), value: formatEmailDate(input.endsAt, input.locale) }],
    cta: { label: t("cta"), url: `${siteOrigin()}/${input.locale}/billing`, fallbackHint: c("fallbackHint") },
    footer: [c("automated")],
  });
}

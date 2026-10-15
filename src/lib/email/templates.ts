import "server-only";

import { getTranslations } from "next-intl/server";

import type { AppLocale } from "@/i18n/routing";
import {
  PRICE_SUBSCRIPTION_FIRST_MONTH_TRY,
  PRICE_SUBSCRIPTION_MONTHLY_TRY,
  formatTry,
} from "@/lib/billing/price";
import { siteOrigin } from "@/lib/site-url";
import { escapeHtml, escapeMultiline } from "./layout";
import { templateAlias, type TemplateKind, type TemplateVariables } from "./resend-templates";
import type { EmailTemplateRef } from "./send";

/**
 * Uygulama e-postaları. 2026-09-29'dan beri gövde (tasarım + metin) Resend
 * panelindeki şablonlarda; burada yalnızca hangi şablonun seçileceği, değişken
 * değerleri ve konu satırı var. Konu kodda kalıyor, çünkü değişken taşıyor
 * (`{title}`, `{sender}`) ve Resend konuya değişken koydurmuyor. Konular
 * `messages/*.json` → `email.*.subject`; `getTranslations({ locale, namespace })`
 * açık dil biçimiyle çağrılıyor, çünkü çağıranlardan biri `[locale]` segmentinin
 * dışında (ödeme webhook'u) ve alıcının dili isteğin dilinden farklı olabiliyor.
 *
 * Değişken değerleri ŞABLONA HAM BASILIYOR (`{{{VAR}}}`), bu yüzden kullanıcı
 * metni burada kaçışlanıyor: sözleşme adı, gönderen adı, not, iletişim mesajı.
 * Konu satırı HTML değil, orada kaçışlama yok.
 *
 * Bağlantılar `siteOrigin()`den kurulur, `getBaseUrl()`den değil: webhook'ta
 * istek başlığı ödeme sağlayıcısının, kullanıcının değil.
 */

export type BuiltEmail = { subject: string; template: EmailTemplateRef };

function template<K extends TemplateKind>(
  kind: K,
  locale: AppLocale,
  variables: TemplateVariables<K>,
): EmailTemplateRef {
  return { id: templateAlias(kind, locale), variables };
}

/**
 * Ödeme alındı — ödeme webhook'u `grant` başarılı olduktan sonra.
 *
 * ÇAĞIRANI YOK (2026-09-30): ödeme sağlayıcısı kaldırıldı ve webhook rotası
 * onunla gitti. Şablon (`pdf-ready-*`) Resend panelinde durduğu için bu da
 * duruyor; yeni sağlayıcının webhook'u buradan gönderecek.
 */
export async function buildPdfReadyEmail(input: {
  locale: AppLocale;
  contractId: string;
  contractTitle: string;
}): Promise<BuiltEmail> {
  const t = await getTranslations({ locale: input.locale, namespace: "email.pdfReady" });
  const url = `${siteOrigin()}/${input.locale}/contracts/${input.contractId}`;

  return {
    subject: t("subject", { title: input.contractTitle }),
    template: template("pdfReady", input.locale, {
      CONTRACT_TITLE: escapeHtml(input.contractTitle),
      CTA_URL: escapeHtml(url),
    }),
  };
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
  const url = `${siteOrigin()}/${input.locale}/s/${input.token}`;
  const base = {
    SENDER: escapeHtml(input.senderName),
    SENDER_EMAIL: escapeHtml(input.senderEmail),
    CONTRACT_TITLE: escapeHtml(input.contractTitle),
    CTA_URL: escapeHtml(url),
  };

  return {
    subject: t("subject", { sender: input.senderName, title: input.contractTitle }),
    template: input.note
      ? template("shareNote", input.locale, { ...base, NOTE: escapeMultiline(input.note) })
      : template("share", input.locale, base),
  };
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

  return {
    subject: t("subject", { name: input.name }),
    template: template("contact", locale, {
      NAME: escapeHtml(input.name),
      VISITOR_EMAIL: escapeHtml(input.email),
      VISITOR_LOCALE: escapeHtml(input.visitorLocale),
      MESSAGE: escapeMultiline(input.message),
    }),
  };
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
 * koşullar şablonun gövdesinde yazılı; burada yalnızca değişkenler.
 * Satıcı künyesi `legal.entity`ten (adres/telefon boşsa boş gider — açılış
 * engeli). Fiyat satırı ekrandaki kartla aynı mesajdan ve `price.ts`ten.
 */
export async function buildSubscriptionStartedEmail(input: {
  locale: AppLocale;
  startedAt: Date;
  renewsAt: string | null;
}): Promise<BuiltEmail> {
  const t = await getTranslations({ locale: input.locale, namespace: "email.subscriptionStarted" });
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

  return {
    subject: t("subject"),
    template: template("subscriptionStarted", input.locale, {
      SELLER: escapeHtml(seller),
      SELLER_ADDRESS: escapeHtml(tEntity("address")),
      SELLER_PHONE: escapeHtml(tEntity("phone")),
      SELLER_EMAIL: escapeHtml(tEntity("email")),
      START_DATE: escapeHtml(formatEmailDate(input.startedAt, input.locale)),
      PRICE_LINE: escapeHtml(priceLine),
      RENEWS_AT: escapeHtml(input.renewsAt ? formatEmailDate(input.renewsAt, input.locale) : ""),
      CTA_URL: escapeHtml(`${origin}/${input.locale}/billing`),
      TERMS_URL: escapeHtml(`${origin}/${input.locale}/terms`),
      REFUNDS_URL: escapeHtml(`${origin}/${input.locale}/refunds`),
    }),
  };
}

/**
 * Sona erdirme bildirimi (Abonelik Yön. 25/1). `now`: abone "hemen sona
 * ersin" dedi — kalan günlerin iadesi şablonun metninde; çağıran destek
 * kutusunu gizli kopyaya ekler (iadeyi operatör yapar).
 */
export async function buildSubscriptionEndEmail(input: {
  locale: AppLocale;
  mode: "period_end" | "now";
  endsAt: string | Date;
}): Promise<BuiltEmail> {
  const kind = input.mode === "now" ? "subscriptionEndedNow" : "subscriptionCancelled";
  const t = await getTranslations({
    locale: input.locale,
    namespace: input.mode === "now" ? "email.subscriptionEndedNow" : "email.subscriptionCancelled",
  });

  return {
    subject: t("subject"),
    template: template(kind, input.locale, {
      END_DATE: escapeHtml(formatEmailDate(input.endsAt, input.locale)),
      CTA_URL: escapeHtml(`${siteOrigin()}/${input.locale}/billing`),
    }),
  };
}

import type { AppLocale } from "@/i18n/routing";
import { documentIntlLocale, formatDocumentDate } from "@/lib/contracts/document-model";

import type { FieldInputType } from "./fields";

/**
 * `<input type="date">` "YYYY-MM-DD" verir. YEREL gece yarısına sabitlenir:
 * `formatDocumentDate` yerel saat dilimini kullanıyor, UTC'ye sabitlemek
 * negatif ofsetli bir tarayıcıda tarihi bir gün geri kaydırırdı.
 */
function formatIsoDate(raw: string, locale: AppLocale): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (!match) return raw;
  const parsed = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(parsed.getTime())) return raw;
  return formatDocumentDate(parsed, locale);
}

/**
 * Kullanıcı serbest metin yazıyor ("18.000 TL", "aylık 4500"). Sayıya
 * çevrilemeyen değer OLDUĞU GİBİ kalır — belgeye kullanıcının cümlesi girer,
 * uydurulmuş bir biçim değil.
 */
function formatAmount(raw: string, locale: AppLocale): string {
  const value = raw.trim();
  if (!/^[\d.,\s]+$/.test(value)) return value;
  const parsed = Number(value.replace(/[.\s]/g, "").replace(",", "."));
  if (!Number.isFinite(parsed)) return value;
  return new Intl.NumberFormat(documentIntlLocale(locale)).format(parsed);
}

export function formatFactValue(
  inputType: FieldInputType | undefined,
  raw: string,
  locale: AppLocale,
): string {
  const value = raw.trim();
  if (!value) return value;
  switch (inputType) {
    case "date":
      return formatIsoDate(value, locale);
    case "currency":
    case "number":
      return formatAmount(value, locale);
    default:
      return value;
  }
}

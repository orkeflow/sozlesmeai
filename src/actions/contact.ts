"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { getLocale, getTranslations } from "next-intl/server";
import { hasLocale } from "next-intl";

import { routing } from "@/i18n/routing";
import { createClient } from "@/lib/supabase/server";
import { logAppError } from "@/lib/dev/error-log";
import { isValidEmail, type FieldErrors } from "@/lib/validation";
import { EmailConfigError } from "@/lib/email/config";
import { sendEmail } from "@/lib/email/send";
import { buildContactEmail } from "@/lib/email/templates";

export type ContactFormState =
  | {
      fieldErrors?: FieldErrors;
      formError?: "quota" | "unavailable" | "generic";
      success?: true;
    }
  | undefined;

const NAME_MAX = 80;
const MESSAGE_MAX = 4000;

/**
 * IP özeti — ham IP hiçbir yerde saklanmıyor. Tuz sabit: amaç geri
 * döndürülemezlik ve kısa ömürlü bir kota anahtarı, kimlik doğrulama değil.
 */
function ipKey(ip: string): string {
  return createHash("sha256").update(`sozlesmeai-contact:${ip}`).digest("hex");
}

/**
 * /contact formu (2026-09-26, Resend). Eskiden sayfa bilerek yalnızca `mailto:`
 * taşıyordu — "teslim edecek sağlayıcı yokken form bir stub olurdu". Artık var.
 *
 * - Mesaj `legal.entity.email`e (destek kutusu) gider; adresin tek kaynağı o
 *   anahtar, burada ikinci bir kopya yok. `reply_to` ziyaretçinin adresi.
 * - Ziyaretçiye otomatik yanıt YOK: formu, istediği adrese bizim alan adımızdan
 *   e-posta attırmanın aracına çevirirdi.
 * - Honeypot (`website`) doluysa sessizce başarı döner: bota ipucu verilmez.
 * - Kota: IP özeti başına saatte 3 (`claim_email_send('contact')`,
 *   20260926120000). Anonim yol olduğu için sınır DB'de.
 */
export async function sendContactAction(
  _prev: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  const honeypot = String(formData.get("website") ?? "");

  const fieldErrors: FieldErrors = {};
  if (name.length === 0) fieldErrors.name = "required";
  else if (name.length > NAME_MAX) fieldErrors.name = "nameTooLong";
  if (email.length === 0) fieldErrors.email = "required";
  else if (!isValidEmail(email)) fieldErrors.email = "emailInvalid";
  if (message.length === 0) fieldErrors.message = "required";
  else if (message.length > MESSAGE_MAX) fieldErrors.message = "messageTooLong";
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  if (honeypot.length > 0) return { success: true };

  const requestHeaders = await headers();
  const ip =
    requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    requestHeaders.get("x-real-ip")?.trim() ||
    "unknown";

  const supabase = await createClient();
  const { data: allowed, error: quotaError } = await supabase.rpc("claim_email_send", {
    p_kind: "contact",
    p_key: ipKey(ip),
  });
  if (quotaError) {
    logAppError("contact: claim_email_send", quotaError.code, quotaError.message);
    return { formError: "generic" };
  }
  if (!allowed) return { formError: "quota" };

  const requestLocale = await getLocale();
  const visitorLocale = hasLocale(routing.locales, requestLocale) ? requestLocale : routing.defaultLocale;
  const tEntity = await getTranslations({ locale: routing.defaultLocale, namespace: "legal.entity" });
  const supportAddress = tEntity("email");

  try {
    const built = await buildContactEmail({ name, email, message, visitorLocale });
    await sendEmail({ to: supportAddress, ...built, replyTo: email });
    return { success: true };
  } catch (error) {
    if (error instanceof EmailConfigError) return { formError: "unavailable" };
    logAppError("contact: sendContactAction", error instanceof Error ? error.message : String(error));
    return { formError: "generic" };
  }
}

import "server-only";

/**
 * E-posta yapılandırması (Gmail API, 2026-12-11) — LLM sağlayıcısındaki
 * disiplinle: hiçbir değer MODÜL IMPORT'unda okunmaz, yalnızca ilk çağrıda.
 * Değerler yokken uygulama boot olabilmeli; e-posta yapılandırılmamış bir
 * ortamda paylaşım ve iletişim "kullanılamıyor" döner, ödeme e-postası atlanır.
 *
 * Yetki: Google Cloud hizmet hesabı + Workspace "alan geneli yetki" (yalnızca
 * `gmail.send` kapsamı). Hizmet hesabı `EMAIL_FROM`'daki kutunun
 * (`destek@sozlesmeai.com`) adına gönderir. Kurulum: docs/email-google.md.
 */

/** E-posta yapılandırması eksik. Çağıranlar bunu 503'e / "kullanılamıyor"a çevirir. */
export class EmailConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EmailConfigError";
  }
}

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new EmailConfigError(`${name} tanımlı değil`);
  return value;
}

/** Gönderen: `SözleşmeAI <destek@sozlesmeai.com>` biçiminde. Adres, hizmet
 *  hesabının adına gönderdiği Workspace kutusudur. */
export function emailFrom(): string {
  return required("EMAIL_FROM");
}

export type GoogleServiceAccount = { clientEmail: string; privateKey: string };

/**
 * Hizmet hesabının JSON anahtarındaki `client_email` ve `private_key`.
 * Vercel/.env tek satır tuttuğu için anahtardaki satır sonları `\n` olarak
 * yazılır; burada gerçek satır sonuna çevrilir.
 */
export function googleServiceAccount(): GoogleServiceAccount {
  const clientEmail = required("GOOGLE_SA_CLIENT_EMAIL");
  const privateKey = required("GOOGLE_SA_PRIVATE_KEY").replace(/\\n/g, "\n");
  if (!privateKey.includes("PRIVATE KEY")) {
    throw new EmailConfigError("GOOGLE_SA_PRIVATE_KEY bir PEM anahtarı değil");
  }
  return { clientEmail, privateKey };
}

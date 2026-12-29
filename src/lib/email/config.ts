import "server-only";

/**
 * E-posta yapılandırması (Gmail API, 2026-12-11) — LLM sağlayıcısındaki
 * disiplinle: hiçbir değer MODÜL IMPORT'unda okunmaz, yalnızca ilk çağrıda.
 * Değerler yokken uygulama boot olabilmeli; e-posta yapılandırılmamış bir
 * ortamda paylaşım ve iletişim "kullanılamıyor" döner, ödeme e-postası atlanır.
 *
 * Yetki: Google Cloud OAuth istemcisi + `destek@sozlesmeai.com` hesabının bir
 * kez verdiği izinle alınan YENİLEME TOKEN'ı (kapsam yalnızca `gmail.send`).
 * Token `node scripts/google-oauth-token.mjs` ile alınır. Kurulum:
 * docs/email-google.md.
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

/** Gönderen: `SözleşmeAI <destek@sozlesmeai.com>` biçiminde. Yenileme token'ı
 *  bu kutunun hesabıyla alınmış olmalı. */
export function emailFrom(): string {
  return required("EMAIL_FROM");
}

export type GoogleOAuthCredentials = { clientId: string; clientSecret: string; refreshToken: string };

export function googleOAuthCredentials(): GoogleOAuthCredentials {
  return {
    clientId: required("GOOGLE_OAUTH_CLIENT_ID"),
    clientSecret: required("GOOGLE_OAUTH_CLIENT_SECRET"),
    refreshToken: required("GOOGLE_OAUTH_REFRESH_TOKEN"),
  };
}

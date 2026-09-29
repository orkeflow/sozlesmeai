import "server-only";

/**
 * Resend yapılandırması — Creem entegrasyonunun (payments/creem/config.ts)
 * disipliniyle: hiçbir değer MODÜL IMPORT'unda okunmaz, yalnızca ilk çağrıda.
 * Anahtar yokken uygulama boot olabilmeli; e-posta yapılandırılmamış bir ortamda
 * paylaşım ve iletişim 503 döner, ödeme e-postası yalnızca atlanır.
 *
 * SDK KULLANILMIYOR: entegrasyonun tamamı tek bir `POST /emails` (şablonla) ve bir
 * `GET /domains` (check:email). Bağımlılık eklemek, sürüm yükseltmelerinde
 * taşınacak bir yüzey yaratırdı — Creem'deki gerekçenin aynısı.
 */

export const RESEND_API_URL = "https://api.resend.com";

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

export function resendApiKey(): string {
  return required("RESEND_API_KEY");
}

/** Gönderen: `SözleşmeAI <destek@sozlesmeai.com>` biçiminde. Alan adı
 *  Resend'de doğrulanmış olmalı (npm run check:email). */
export function emailFrom(): string {
  return required("EMAIL_FROM");
}

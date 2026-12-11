import "server-only";

import { emailFrom } from "./config";
import { sendViaGmail } from "./gmail";

export type EmailMessage = {
  to: string;
  subject: string;
  /** `templates.ts` builder'larının çıktısı — kaçışlanmış HTML ve düz metin. */
  html: string;
  text: string;
  /** Yanıtın gideceği adres (iletişim formunda ziyaretçi, paylaşımda gönderen). */
  replyTo?: string;
  /**
   * Gizli kopya. Tek kullanım: aboneliğin "hemen" sona erdirildiği e-postanın
   * destek kutusuna kopyası — kalan günlerin iadesini operatör yapar
   * (2026-10-14, /lawyer hak-ve-abonelik).
   */
  bcc?: string;
};

/**
 * Tek bir e-posta gönderir (Gmail API, `EMAIL_FROM` kutusunun adına).
 * Ham sağlayıcı hatası istemciye ASLA dönmez; çağıran `logAppError` ile loglar.
 * Yapılandırma eksikse `EmailConfigError` fırlatır.
 *
 * Tekrar gönderim koruması burada değil: Gmail'de idempotency başlığı yok.
 * Yeniden teslim edilen olaylardan gönderen tek yer ödeme webhook'u ve o,
 * gönderimden önce `claim_email_delivery` ile anahtarı alır.
 */
export async function sendEmail(message: EmailMessage): Promise<{ id: string }> {
  return sendViaGmail({ from: emailFrom(), ...message });
}

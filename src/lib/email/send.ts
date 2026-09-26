import "server-only";

import { z } from "zod";

import { RESEND_API_URL, emailFrom, resendApiKey } from "./config";

export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Yanıtın gideceği adres — gönderen adresimiz posta almıyor. */
  replyTo?: string;
  /**
   * Resend `Idempotency-Key` başlığı: aynı anahtarla 24 saat içindeki ikinci
   * istek yeni bir e-posta ÜRETMEZ. Creem webhook'unun 5 denemeli tekrar
   * teslimleri tek bir "PDF hazır" e-postasına bu sayede iner.
   */
  idempotencyKey?: string;
};

const sendResponseSchema = z.object({ id: z.string().min(1) });

/**
 * Tek bir e-posta gönderir. Ham sağlayıcı hatası istemciye ASLA dönmez;
 * çağıran `logAppError` ile loglar (payments/creem/checkout.ts'teki disiplin).
 * Yapılandırma eksikse `EmailConfigError` fırlatır.
 */
export async function sendEmail(message: EmailMessage): Promise<{ id: string }> {
  const headers: Record<string, string> = {
    authorization: `Bearer ${resendApiKey()}`,
    "content-type": "application/json",
  };
  if (message.idempotencyKey) headers["idempotency-key"] = message.idempotencyKey;

  const response = await fetch(`${RESEND_API_URL}/emails`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      from: emailFrom(),
      to: [message.to],
      subject: message.subject,
      html: message.html,
      text: message.text,
      ...(message.replyTo ? { reply_to: message.replyTo } : {}),
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`resend: ${response.status} ${body.slice(0, 500)}`);
  }

  const parsed = sendResponseSchema.safeParse(await response.json());
  if (!parsed.success) throw new Error("resend: yanıt beklenen şekilde değil");
  return parsed.data;
}

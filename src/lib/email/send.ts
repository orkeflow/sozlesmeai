import "server-only";

import { z } from "zod";

import { RESEND_API_URL, emailFrom, resendApiKey } from "./config";

/**
 * Resend'de YAYINLANMIŞ bir şablon. `id` şablonun kimliği ya da alias'ı
 * (`pdf-ready-tr` gibi, bkz. templates.ts). Şablonda kullanılan her değişken
 * burada olmalı, yoksa Resend 422 döner. Değerler HTML'e ham basılır:
 * kullanıcı metni çağıranda kaçışlanır.
 */
export type EmailTemplateRef = {
  id: string;
  variables: Record<string, string>;
};

export type EmailMessage = {
  to: string;
  /** Şablonun varsayılan konusunu ezer; Resend'de konu değişken taşıyamıyor. */
  subject: string;
  template: EmailTemplateRef;
  /** Yanıtın gideceği adres — gönderen adresimiz posta almıyor. */
  replyTo?: string;
  /**
   * Gizli kopya. Tek kullanım: aboneliğin "hemen" sona erdirildiği e-postanın
   * destek kutusuna kopyası — kalan günlerin iadesini operatör yapar
   * (2026-10-14, /lawyer hak-ve-abonelik).
   */
  bcc?: string;
  /**
   * Resend `Idempotency-Key` başlığı: aynı anahtarla 24 saat içindeki ikinci
   * istek yeni bir e-posta ÜRETMEZ. Bir ödeme webhook'unun tekrar
   * teslimleri tek bir "PDF hazır" e-postasına bu sayede iner.
   */
  idempotencyKey?: string;
};

const sendResponseSchema = z.object({ id: z.string().min(1) });

/**
 * Tek bir e-posta gönderir. Ham sağlayıcı hatası istemciye ASLA dönmez;
 * çağıran `logAppError` ile loglar.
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
      // `template` ile html/text birlikte gönderilemez; düz metin sürümünü
      // Resend şablonun HTML'inden üretir.
      template: message.template,
      ...(message.replyTo ? { reply_to: message.replyTo } : {}),
      ...(message.bcc ? { bcc: [message.bcc] } : {}),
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

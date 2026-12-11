import "server-only";

import { createSign, randomUUID } from "node:crypto";

import { z } from "zod";

import { googleServiceAccount } from "./config";

/**
 * Gmail API ile gönderim — SDK yok: bir token isteği (hizmet hesabı JWT'si)
 * ve bir `messages.send`. Bağımlılık eklemek, sürüm yükseltmelerinde taşınacak
 * bir yüzey yaratırdı (Resend döneminin kararı, aynen).
 *
 * Hizmet hesabı alan geneli yetkiyle `sender` kutusunun kimliğine bürünür
 * (`sub`); kapsam YALNIZCA `gmail.send` — kutuyu okuyamaz.
 */

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SEND_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send";
const SCOPE = "https://www.googleapis.com/auth/gmail.send";

export type MimeMessage = {
  /** `EMAIL_FROM` biçimi: `Görünen Ad <adres>` ya da yalnızca adres. */
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  bcc?: string;
};

const addressSchema = z.string().email();

/** `Ad <adres>` → parçalar. Adres doğrulanır; görünen adda CR/LF olamaz. */
export function parseMailbox(value: string): { name: string; address: string } {
  const match = /^\s*(.*?)\s*<([^<>]+)>\s*$/.exec(value);
  const name = match ? match[1].replace(/^"|"$/g, "") : "";
  const address = (match ? match[2] : value).trim();
  assertHeaderSafe(name);
  if (!addressSchema.safeParse(address).success) throw new Error(`gmail: geçersiz adres: ${address}`);
  return { name, address };
}

/** Başlık enjeksiyonu: hiçbir başlık değeri satır sonu taşıyamaz. */
function assertHeaderSafe(value: string): void {
  if (/[\r\n]/.test(value)) throw new Error("gmail: başlık değerinde satır sonu var");
}

/** RFC 2047: ASCII dışı metni `=?UTF-8?B?…?=` parçalarına böler (≤ 75 karakter). */
export function encodeHeaderWord(value: string): string {
  assertHeaderSafe(value);
  if (/^[\x20-\x7e]*$/.test(value)) return value;
  const words: string[] = [];
  let chunk = "";
  for (const char of value) {
    if (Buffer.byteLength(chunk + char, "utf8") > 45) {
      words.push(chunk);
      chunk = "";
    }
    chunk += char;
  }
  if (chunk) words.push(chunk);
  return words.map((w) => `=?UTF-8?B?${Buffer.from(w, "utf8").toString("base64")}?=`).join("\r\n ");
}

function formatMailbox(value: string): string {
  const { name, address } = parseMailbox(value);
  return name ? `${encodeHeaderWord(name)} <${address}>` : address;
}

function base64Body(value: string): string {
  return (Buffer.from(value, "utf8").toString("base64").match(/.{1,76}/g) ?? []).join("\r\n");
}

/** RFC 5322 ileti: multipart/alternative (düz metin + HTML), UTF-8, base64. */
export function buildMime(message: MimeMessage): string {
  const boundary = `sozlesmeai-${randomUUID()}`;
  const headers = [
    `From: ${formatMailbox(message.from)}`,
    `To: ${formatMailbox(message.to)}`,
    ...(message.replyTo ? [`Reply-To: ${formatMailbox(message.replyTo)}`] : []),
    // Gmail gizli kopyayı teslim ederken başlığı iletiden siler.
    ...(message.bcc ? [`Bcc: ${formatMailbox(message.bcc)}`] : []),
    `Subject: ${encodeHeaderWord(message.subject)}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ];
  const part = (type: string, body: string) =>
    [`--${boundary}`, `Content-Type: ${type}; charset=UTF-8`, "Content-Transfer-Encoding: base64", "", base64Body(body)].join(
      "\r\n",
    );
  return [...headers, "", part("text/plain", message.text), part("text/html", message.html), `--${boundary}--`, ""].join(
    "\r\n",
  );
}

/* ── Token ─────────────────────────────────────────────────────────────── */

const tokenResponseSchema = z.object({ access_token: z.string().min(1), expires_in: z.number() });

let cached: { sender: string; token: string; expiresAt: number } | null = null;

function base64url(value: string | Buffer): string {
  return Buffer.from(value).toString("base64url");
}

/** Hizmet hesabının `sender` adına `gmail.send` erişim token'ı. Bellekte, bitimine 60 sn kalana dek tutulur. */
export async function gmailAccessToken(sender: string): Promise<string> {
  const now = Date.now();
  if (cached && cached.sender === sender && cached.expiresAt - 60_000 > now) return cached.token;

  const { clientEmail, privateKey } = googleServiceAccount();
  const iat = Math.floor(now / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64url(
    JSON.stringify({ iss: clientEmail, sub: sender, scope: SCOPE, aud: TOKEN_URL, iat, exp: iat + 3600 }),
  );
  const signature = createSign("RSA-SHA256").update(`${header}.${claims}`).sign(privateKey);
  const assertion = `${header}.${claims}.${base64url(signature)}`;

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
    cache: "no-store",
  });
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`gmail-token: ${response.status} ${body.slice(0, 300)}`);
  }
  const parsed = tokenResponseSchema.safeParse(await response.json());
  if (!parsed.success) throw new Error("gmail-token: yanıt beklenen şekilde değil");

  cached = { sender, token: parsed.data.access_token, expiresAt: now + parsed.data.expires_in * 1000 };
  return cached.token;
}

/* ── Gönderim ──────────────────────────────────────────────────────────── */

const sendResponseSchema = z.object({ id: z.string().min(1) });

export async function sendViaGmail(message: MimeMessage): Promise<{ id: string }> {
  const raw = buildMime(message);
  const token = await gmailAccessToken(parseMailbox(message.from).address);

  const response = await fetch(SEND_URL, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ raw: base64url(raw) }),
    cache: "no-store",
  });
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`gmail: ${response.status} ${body.slice(0, 500)}`);
  }
  const parsed = sendResponseSchema.safeParse(await response.json());
  if (!parsed.success) throw new Error("gmail: yanıt beklenen şekilde değil");
  return parsed.data;
}

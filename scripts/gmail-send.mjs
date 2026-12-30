/**
 * Düz Node betikleri için Gmail API gönderimi (check-email, statute-watch-mail).
 *
 * Uygulama `src/lib/email/gmail.ts` kullanır; o dosya `server-only` olduğu için
 * buradan çağrılamaz. Kurallar aynı: başlıkta satır sonu yok, adres doğrulanır,
 * yetki yalnızca `gmail.send`. Bağımlılık yok — Railway imajına tek başına girer.
 */
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SEND_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send";
const TIMEOUT_MS = 30_000;

/** `Ad <adres>` ya da `adres` → yalnızca adres. Geçersizse hata. */
export function mailAddress(value) {
  const address = (value.match(/<([^<>]+)>\s*$/)?.[1] ?? value).trim();
  if (/[\r\n]/.test(value) || !/^[^@\s<>,;]+@[^@\s<>,;]+\.[^@\s<>,;]+$/.test(address)) {
    throw new Error(`geçersiz adres: ${JSON.stringify(value)}`);
  }
  return address;
}

/** RFC 2047: her parça ≤ 75 karakter, UTF-8 karakter ortasından bölünmez. */
function headerWord(value) {
  if (/[\r\n]/.test(value)) throw new Error("başlık değerinde satır sonu var");
  const words = [];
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

export function buildTextMail({ from, to, subject, text }) {
  return [
    `From: ${headerWord("SözleşmeAI")} <${mailAddress(from)}>`,
    `To: ${mailAddress(to)}`,
    `Subject: ${headerWord(subject)}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    (Buffer.from(text, "utf8").toString("base64").match(/.{1,76}/g) ?? []).join("\r\n"),
  ].join("\r\n");
}

export async function gmailAccessToken({ clientId, clientSecret, refreshToken }) {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.access_token) {
    throw new Error(`token alınamadı: ${res.status} ${body.error ?? ""} ${body.error_description ?? ""}`.trim());
  }
  return body.access_token;
}

/** Gönderir, Gmail ileti kimliğini döndürür. */
export async function sendTextMail(token, mail) {
  const raw = Buffer.from(buildTextMail(mail), "utf8").toString("base64url");
  const res = await fetch(SEND_URL, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ raw }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`gönderilemedi: ${res.status} ${json.error?.message ?? ""}`);
  return json.id;
}

#!/usr/bin/env node
/**
 * node scripts/google-oauth-token.mjs — Gmail API yenileme token'ını alır ve .env'ye yazar.
 *
 * Bir kez çalıştırılır (ve izin geri alınırsa / token düşerse yeniden):
 *   1. .env'den GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET, EMAIL_FROM okunur.
 *   2. Tarayıcıda Google izin ekranı açılır. EMAIL_FROM'daki hesapla
 *      (destek@sozlesmeai.com) giriş yapılır, "İzin ver" denir.
 *   3. Google 127.0.0.1:53682'ye döner; kod token'a çevrilir. İzin veren hesap
 *      EMAIL_FROM değilse token YAZILMAZ.
 *   4. GOOGLE_OAUTH_REFRESH_TOKEN .env'ye yazılır. Token ekrana basılmaz.
 *
 * İstemci türü "Web application" ise Google Cloud → Credentials → istemci →
 * "Authorized redirect URIs"e  http://127.0.0.1:53682  eklenmiş olmalı
 * (yoksa Google `redirect_uri_mismatch` der). "Desktop app" türünde gerekmez.
 *
 * Kapsam: gmail.send (göndermek) + openid email (izni veren hesabı doğrulamak).
 */
import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";

const ENV = ".env";
const PORT = 53682;
const REDIRECT = `http://127.0.0.1:${PORT}`;
const SCOPES = ["openid", "email", "https://www.googleapis.com/auth/gmail.send"];

try {
  process.loadEnvFile(ENV);
} catch {
  fail(".env okunamadı; betiği proje kökünden çalıştır.");
}
const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID?.trim();
const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET?.trim();
const from = process.env.EMAIL_FROM?.trim() ?? "";
const sender = (from.match(/<([^>]+)>\s*$/)?.[1] ?? from).trim().toLowerCase();
if (!clientId || !clientSecret) fail("GOOGLE_OAUTH_CLIENT_ID / GOOGLE_OAUTH_CLIENT_SECRET .env'de yok.");
if (!sender.includes("@")) fail(`EMAIL_FROM'dan adres okunamadı: ${from}`);

const state = randomBytes(16).toString("hex");
const verifier = randomBytes(32).toString("base64url");
const challenge = createHash("sha256").update(verifier).digest("base64url");
const authUrl =
  "https://accounts.google.com/o/oauth2/v2/auth?" +
  new URLSearchParams({
    client_id: clientId,
    redirect_uri: REDIRECT,
    response_type: "code",
    scope: SCOPES.join(" "),
    access_type: "offline",
    prompt: "consent",
    login_hint: sender,
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  });

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", REDIRECT);
  if (url.pathname !== "/") {
    res.writeHead(404).end();
    return;
  }
  const done = (status, message) => {
    res.writeHead(status, { "content-type": "text/html; charset=utf-8" });
    res.end(`<!doctype html><meta charset="utf-8"><p style="font-family:sans-serif">${message}</p>`);
  };
  try {
    if (url.searchParams.get("error")) throw new Error(`Google: ${url.searchParams.get("error")}`);
    if (url.searchParams.get("state") !== state) throw new Error("state uyuşmadı");
    const code = url.searchParams.get("code");
    if (!code) throw new Error("kod yok");

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: REDIRECT,
        code_verifier: verifier,
      }),
    });
    const body = await tokenRes.json();
    if (!tokenRes.ok) throw new Error(`token: ${tokenRes.status} ${body.error ?? ""} ${body.error_description ?? ""}`);
    if (!body.refresh_token) throw new Error("Google yenileme token'ı vermedi (prompt=consent ile yeniden dene).");
    if (!String(body.scope ?? "").includes("gmail.send")) throw new Error("gmail.send izni verilmedi.");

    const claims = JSON.parse(Buffer.from(String(body.id_token).split(".")[1], "base64url").toString("utf8"));
    const email = String(claims.email ?? "").toLowerCase();
    if (email !== sender) throw new Error(`izni ${email || "?"} verdi; ${sender} ile giriş yapılmalı. Token yazılmadı.`);

    writeEnv("GOOGLE_OAUTH_REFRESH_TOKEN", body.refresh_token);
    done(200, `Tamam: ${email} için Gmail gönderim izni alındı. Bu sekmeyi kapatabilirsin.`);
    console.log(`✓ ${email} için yenileme token'ı .env'ye yazıldı (GOOGLE_OAUTH_REFRESH_TOKEN, gösterilmedi).`);
    finish(0);
  } catch (error) {
    done(400, `Olmadı: ${String(error.message).replace(/</g, "&lt;")}`);
    console.error(`✗ ${error.message}`);
    finish(1);
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Tarayıcıda Google izin ekranı açılıyor. ${sender} ile giriş yap ve izin ver.`);
  console.log("Açılmazsa bu adresi tarayıcına yapıştır:\n");
  console.log(authUrl + "\n");
  // rundll32 adresi kabuk yorumlamadan açar (& karakterleri güvende).
  if (process.platform === "win32") spawn("rundll32", ["url.dll,FileProtocolHandler", authUrl], { detached: true, stdio: "ignore" }).unref();
});
server.on("error", (error) => fail(`127.0.0.1:${PORT} açılamadı: ${error.message}`));
setTimeout(() => fail("5 dakika içinde izin verilmedi."), 5 * 60_000).unref();

function writeEnv(name, value) {
  const raw = readFileSync(ENV, "utf8");
  const eol = raw.includes("\r\n") ? "\r\n" : "\n";
  const kept = raw
    .split(/\r?\n/)
    .filter((line) => !line.startsWith(`${name}=`))
    .join(eol)
    .replace(/(\r?\n)*$/, eol);
  writeFileSync(ENV, `${kept}${name}=${value}${eol}`);
}

function finish(code) {
  server.close();
  process.exitCode = code;
  setTimeout(() => process.exit(code), 200);
}

function fail(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}

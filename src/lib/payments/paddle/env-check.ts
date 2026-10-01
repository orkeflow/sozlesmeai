/**
 * Paddle env tutarlılık kontrolü (2026-10-01) — FAIL FAST.
 *
 * `next.config.ts` bunu en üstte çağırır; Next `.env*` dosyalarını config'ten
 * ÖNCE yükler (`next/dist/server/config.js`, `loadEnvConfig`). Böylece
 * `next dev`, `next build` ve `next start` uyuşmazlıkta hiç başlamaz; Vercel'de
 * build düşer, hatalı deployment canlıya çıkmaz, öncekisi hizmette kalır.
 *
 * Sandbox ve canlı anahtarların karışmasını önekten yakalar: sandbox anahtarı
 * canlı ortamda (ya da tersi) duruyorsa uygulama açılmaz.
 *
 * HATA METNİ YALNIZCA DEĞİŞKEN ADI VE BEKLENEN ÖNEKİ İÇERİR — değerin kendisi
 * (ya da bir parçası) asla yazılmaz.
 *
 * `server-only` YOK: config bağlamında `server-only` importu fırlatır. Modül
 * saf; yalnızca kendisine verilen env nesnesini okur.
 */

export const PADDLE_ENV_VARS = [
  "PADDLE_ENV",
  "PADDLE_API_KEY",
  "NEXT_PUBLIC_PADDLE_CLIENT_TOKEN",
  "PADDLE_PRICE_ID_PDF",
  "PADDLE_WEBHOOK_SECRET",
] as const;

const PREFIXES = {
  sandbox: { PADDLE_API_KEY: "pdl_sdbx_", NEXT_PUBLIC_PADDLE_CLIENT_TOKEN: "test_" },
  production: { PADDLE_API_KEY: "pdl_live_", NEXT_PUBLIC_PADDLE_CLIENT_TOKEN: "live_" },
} as const;

/** Sorunları ad düzeyinde listeler; boş dizi = tutarlı. Değer döndürmez. */
export function paddleEnvProblems(env: Record<string, string | undefined> = process.env): string[] {
  const problems: string[] = [];
  const read = (name: string) => env[name]?.trim() ?? "";

  for (const name of PADDLE_ENV_VARS) {
    if (!read(name)) problems.push(`${name} tanımlı değil`);
  }

  const mode = read("PADDLE_ENV");
  if (!mode) return problems;
  if (mode !== "sandbox" && mode !== "production") {
    problems.push(`PADDLE_ENV yalnızca "sandbox" ya da "production" olabilir`);
    return problems;
  }

  for (const [name, prefix] of Object.entries(PREFIXES[mode])) {
    const value = read(name);
    if (value && !value.startsWith(prefix)) {
      problems.push(`${name}, PADDLE_ENV=${mode} için "${prefix}" ile başlamalı`);
    }
  }
  return problems;
}

export function assertPaddleEnv(env: Record<string, string | undefined> = process.env): void {
  const problems = paddleEnvProblems(env);
  if (problems.length === 0) return;
  throw new Error(
    `Paddle yapılandırması tutarsız, uygulama başlatılmadı:\n- ${problems.join("\n- ")}\n` +
      `(bkz. .env.example → "Ödeme: Paddle Billing")`,
  );
}

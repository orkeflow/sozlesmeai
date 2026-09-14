import type { Instrumentation } from "next";

/**
 * Next 16'nın resmî sunucu-hata kancası — bkz.
 * `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/instrumentation.md`.
 * `src/` kullanan projede dosya BURAYA konur (kök `src/instrumentation.ts`),
 * `next.config.ts`'e bayrak gerekmez.
 *
 * Kapsamı: Next'in **yakaladığı** hatalar — render sırasında fırlayan,
 * server action'dan çıkan, route handler'dan kaçan her şey, yani `error.tsx`
 * sınırına giden her şey. Uygulamanın kendi `try/catch`'inde yutup
 * `Response.json({error})` döndürdüğü hatalar buraya ULAŞMAZ; onlar
 * `logAppError` ile çağrı noktasından kaydediliyor (bkz. `lib/dev/error-log.ts`).
 *
 * `error-log` dinamik import ediliyor ve önce `NEXT_RUNTIME` kontrol ediliyor:
 * Next bu dosyayı edge çalışma zamanı için de yüklüyor, oradaki bir statik
 * `node:fs` importu paketlemeyi bozardı.
 */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NODE_ENV === "production") return;

  try {
    const { recordError } = await import("@/lib/dev/error-log");
    const digest =
      typeof err === "object" && err !== null && "digest" in err ? String(err.digest) : null;

    recordError(
      {
        scope: `${context.routeType}: ${context.routePath || request.path}`,
        code: digest,
        route: `${request.method} ${request.path}`,
      },
      [err],
    );
  } catch {
    // Kayıt katmanı isteği düşüremez (lib/dev/error-log.ts başlığı).
  }
};

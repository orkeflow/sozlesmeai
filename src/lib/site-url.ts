import "server-only";

import { headers } from "next/headers";

/**
 * Uygulamanın mutlak kökü — dışarıya verilen her geri dönüş adresinin tabanı.
 *
 * `NEXT_PUBLIC_SITE_URL` tanımlıysa O kazanır. Sebebi Supabase tarafında
 * öğrenildi: GoTrue bu değeri "Redirect URLs" allow-list'iyle karşılaştırıyor
 * ve eşleşmezse SESSİZCE atıp Dashboard'daki Site URL'e düşüyor (hata
 * döndürmüyor, e-posta yine gidiyor) — `Host` başlığından türetilen kök ise
 * her origin'de değişir (apex/www, preview dağıtımı, LAN IP, localhost) ve
 * hepsinin ayrı ayrı listede olması gerekir. Sabit bir env değeri bu sınıf
 * hatayı kökten kapatır.
 *
 * Host hiç yoksa `http://null/...` gibi reddedilecek bir dize üretmemek için
 * localhost'a düşülür.
 *
 * BURADA, `src/actions/auth.ts` içinde DEĞİL: aynı kuralı artık Creem'e
 * gönderilen `success_url` de kullanıyor (src/app/api/credits/checkout). İkinci
 * bir kopya, yukarıdaki "sessizce düşer" tuzağının ikinci bir kopyası olurdu.
 */
export async function getBaseUrl() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");

  const h = await headers();
  const host = h.get("host");
  if (!host) return "http://localhost:3000";

  const proto = h.get("x-forwarded-proto") ?? (process.env.NODE_ENV === "production" ? "https" : "http");
  return `${proto}://${host}`;
}

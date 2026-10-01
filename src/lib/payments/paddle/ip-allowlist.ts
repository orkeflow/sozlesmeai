import "server-only";

import { z } from "zod";

import { paddleApiBaseUrl } from "@/lib/payments/paddle/config";

/**
 * Paddle webhook IP allowlist'i (2026-10-01).
 *
 * Liste KODDA YOK: kaynak Paddle'ın `GET /ips` uç noktası (`data.ipv4_cidrs`,
 * /32 CIDR'ler). Sandbox ve canlının listeleri farklı; `paddleApiBaseUrl()`
 * `PADDLE_ENV`'e göre doğru olanı seçer. Paddle listeyi değiştirebilir, o
 * yüzden önbellek kısa ömürlü.
 *
 * Bu ikinci savunma: asıl kanıt imza (`verifyPaddleSignature`). Allowlist,
 * imzası tutmayacak trafiğin gövdesini okumadan reddeder.
 */

const CACHE_TTL_MS = 60 * 60 * 1000;

const ipsResponseSchema = z.object({
  data: z.object({ ipv4_cidrs: z.array(z.string()) }),
});

let cached: { cidrs: string[]; fetchedAt: number; baseUrl: string } | null = null;

/**
 * Güncel liste. Uç nokta düşerse ve elde daha önce alınmış bir liste varsa
 * (süresi geçmiş olsa da) o kullanılır; hiç liste yoksa fırlatır — çağıran
 * 503 döner ve Paddle teslimi sonra tekrar dener.
 */
export async function paddleWebhookCidrs(now: number = Date.now()): Promise<string[]> {
  const baseUrl = paddleApiBaseUrl();
  if (cached && cached.baseUrl === baseUrl && now - cached.fetchedAt < CACHE_TTL_MS) return cached.cidrs;

  try {
    const response = await fetch(`${baseUrl}/ips`, { cache: "no-store" });
    if (!response.ok) throw new Error(`paddle: ips ${response.status}`);
    const parsed = ipsResponseSchema.safeParse(await response.json());
    if (!parsed.success || parsed.data.data.ipv4_cidrs.length === 0) throw new Error("paddle: ips response shape");
    cached = { cidrs: parsed.data.data.ipv4_cidrs, fetchedAt: now, baseUrl };
    return cached.cidrs;
  } catch (error) {
    if (cached && cached.baseUrl === baseUrl) return cached.cidrs;
    throw error;
  }
}

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const octet = Number(part);
    if (octet > 255) return null;
    value = value * 256 + octet;
  }
  return value;
}

/** `ip` listedeki CIDR'lerden birinin içinde mi. IPv6 ya da bozuk değer → false. */
export function ipv4InCidrs(ip: string, cidrs: readonly string[]): boolean {
  // IPv4-mapped IPv6 (`::ffff:1.2.3.4`) bazı proxy'lerde böyle gelir.
  const address = ipv4ToInt(ip.startsWith("::ffff:") ? ip.slice(7) : ip);
  if (address === null) return false;
  return cidrs.some((cidr) => {
    const [base, bitsText = "32"] = cidr.split("/");
    const network = ipv4ToInt(base);
    const bits = Number(bitsText);
    if (network === null || !Number.isInteger(bits) || bits < 0 || bits > 32) return false;
    const size = 2 ** (32 - bits);
    return Math.floor(address / size) === Math.floor(network / size);
  });
}

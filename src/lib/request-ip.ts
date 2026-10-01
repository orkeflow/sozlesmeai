/**
 * İsteği yapanın IP'si. Vercel `x-forwarded-for` ve `x-real-ip` başlıklarını
 * kendisi yazar (istemcinin gönderdiğinin üstüne), yani orada güvenilir;
 * başlık yoksa (ör. yerelde doğrudan istek) `null`.
 */
export function clientIp(headers: Headers): string | null {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip")?.trim() || null;
}

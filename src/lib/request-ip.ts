/**
 * İsteği yapanın IP'si. Önce `x-vercel-forwarded-for`: Vercel onu kendisi yazar
 * ve istemcinin gönderdiği bir kopyayı ezer. `x-forwarded-for`un ilk girdisi
 * yalnızca Vercel arkasında güvenilir (başka bir proxy'de istemci yazabilir),
 * o yüzden en sonda. Başlık yoksa (ör. yerelde doğrudan istek) `null`.
 */
export function clientIp(headers: Headers): string | null {
  return (
    headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip")?.trim() ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    null
  );
}

import { withApiErrors } from "@/lib/db/safe";
import { fetchPdfPricePreview } from "@/lib/payments/paddle/price-preview";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * GET /api/paddle/price-preview — landing fiyat kartı için TEK kaynak.
 *
 * Ülke `x-vercel-ip-country`'den BU ROTADA okunur, landing sayfasının kendi
 * Server Component'inde DEĞİL — sayfa böylece statik/ISR kalabiliyor, yalnızca
 * bu küçük (ve zaten her istekte dinamik olan) rota per-visitor çalışıyor.
 * Başlık yoksa ülke hiç gönderilmez; Paddle ziyaretçinin IP'sinden kendi
 * saptıyor. Uydurma bir "OTHERS" değeri YOK.
 */
export const GET = withApiErrors("paddle/price-preview", async function GET(request: Request) {
  const countryCode = request.headers.get("x-vercel-ip-country") ?? undefined;
  const formattedTotal = await fetchPdfPricePreview(countryCode);
  if (!formattedTotal) {
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  return Response.json({ formattedTotal });
});

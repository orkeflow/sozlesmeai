import { z } from "zod";

import { interviewAnswerSchema, runInterviewTurn } from "@/lib/ai/interview-turn";
import { routing } from "@/i18n/routing";
import { uuidSchema } from "@/lib/db/schemas";
import { withApiErrors } from "@/lib/db/safe";

export const dynamic = "force-dynamic";
/**
 * Vercel fonksiyon süresi. Varsayılan sınır bu iş için yetersiz: görüşme turu kısa ama sağlayıcı gecikmesi 5-30 sn arasında.
 * `maxDuration` ayarlanmazsa istek sağlayıcı cevap vermeden kesilir ve
 * kullanıcı sebebi anlaşılmayan bir hata görür.
 *
 * Vercel dışı bir ortamda (VPS/Docker) bu satırın hiçbir etkisi yoktur.
 */
export const maxDuration = 60;


const interviewRequestSchema = z.object({
  answer: interviewAnswerSchema,
  locale: z.enum(routing.locales).default(routing.defaultLocale),
  /** İstemcinin elindeki sürüm — iyimser eşzamanlılık (bkz. interview-turn.ts). */
  revision: z.number().int().min(0),
});

/**
 * POST /api/contracts/[id]/interview — görüşme motorunun bir turu.
 *
 * GÖVDE ARTIK BURADA DEĞİL: on dört kapı, LLM çağrısı, birleştirme ve yazma
 * `src/lib/ai/interview-turn.ts`e taşındı, çünkü `createContractAction` da ilk
 * turu koşturuyor (gerekçe o dosyanın başlığında). Bu rota yalnızca HTTP
 * kabuğu: uuid + gövde ayrıştırma, sonra sonucun durum koduna çevrilmesi.
 * Kapı sırası, durum kodları ve 200 gövdesi DEĞİŞMEDİ.
 *
 * İSKELET `/suggest`TEN KOPYALANDI, `/turn`dan DEĞİL. İki gerekçe:
 *
 * 1. Dönen şey tek bir yapılandırılmış nesne (spec §17); akıtılacak düzyazı
 *    yok. NDJSON akışı burada hiçbir şey kazandırmaz ve HTTP durum kodlarını
 *    KAYBETTİRİR — `/turn` 200 dönüp gövdenin içinde `{type:"error"}`
 *    yolluyor, istemcinin 402/409/429'u ayırt edememesinin sebebi tam da bu.
 * 2. `/turn`ün kullanıcı mesajını modele hiç göndermeme hatası (H0'da
 *    düzeltildi) geçmişi DB'den okuyup son turu unutmaktan doğuyordu. Burada
 *    o şekil yok: cevap istek gövdesiyle geliyor ve `messages` dizisi
 *    transkriptten + BU cevaptan elle kuruluyor. Cevabın state'e yazılması
 *    LLM çağrısından SONRA — yani ne iki kez girer ne de hiç girmez.
 *
 * `/suggest`ten TEK ANLAMLI FARK: onun `no_draft` kapısı (en az bir
 * `contract_versions` satırı şart) buraya KOPYALANMAZ. Görüşme, tanımı gereği
 * hiç sürüm yokken çalışır.
 */
export const POST = withApiErrors("contracts/interview", async function POST(
  request: Request,
  ctx: RouteContext<"/api/contracts/[id]/interview">,
) {
  const { id: rawContractId } = await ctx.params;
  const parsedId = uuidSchema.safeParse(rawContractId);
  if (!parsedId.success) {
    return Response.json({ error: "invalid_input" }, { status: 400 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return Response.json({ error: "invalid_body" }, { status: 400 });
  }
  const parsedBody = interviewRequestSchema.safeParse(rawBody);
  if (!parsedBody.success) {
    return Response.json({ error: "invalid_input" }, { status: 400 });
  }
  const { answer, locale, revision } = parsedBody.data;

  const result = await runInterviewTurn({
    contractId: parsedId.data,
    answer,
    locale,
    revision,
  });

  if (!result.ok) {
    return Response.json({ error: result.error, ...result.extra }, { status: result.status });
  }
  return Response.json(result.data);
});

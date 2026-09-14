import "server-only";

import type { LlmProvider, LlmRequest, LlmResult } from "./types";
import { logAppError } from "@/lib/dev/error-log";

/**
 * Sağlayıcı yedeklemesi (spec §21'in `fallback.ts`i).
 *
 * NEDEN: iki sağlayıcı hesabı da bugün kredisiz (CLAUDE.md "Standing caveat")
 * ve biri dolduğunda diğeri boş kalabiliyor. Tek bir hesabın bakiyesi bittiği
 * anda ÜRÜNÜN TAMAMININ durması, önlenebilir bir tek hata noktası.
 *
 * ─── NE ZAMAN DEVREDİYOR, NE ZAMAN DEVRETMİYOR ───
 *
 * Yalnızca HESABA/ALTYAPIYA bağlı hatalarda: kota bitti, bakiye yetersiz,
 * anahtar geçersiz, sağlayıcı 5xx veriyor, bağlantı düştü.
 *
 * İSTEĞİN KENDİSİ hatalıysa DEVRETMİYOR ve bu ayrım işin özü: tool şeması,
 * prompt ve mesaj dizisi iki sağlayıcıya da AYNI gidiyor. Şema reddi (OpenAI
 * strict alt kümesi), bağlam uzunluğu aşımı veya içerik filtresi ikinci
 * sağlayıcıda da aynen başarısız olur — devretmek yalnızca gecikmeyi ikiye
 * katlar ve asıl hatayı ikinci sağlayıcının farklı sözcüklerinin arkasına
 * gizler. O yüzden bu durumlarda İLK hata olduğu gibi fırlatılıyor.
 *
 * ─── AKIŞTA KURAL DAHA KATI ───
 *
 * `streamTurn` yalnızca HİÇ metin akmadıysa devredebilir. Kullanıcı ekranda
 * yarım bir cümle gördükten sonra ikinci sağlayıcıyı baştan başlatmak, o
 * cümleyi ya tekrarlar ya da ortasından değiştirir. Metin aktıysa hata
 * fırlatılır; `/turn` bunu zaten yakalayıp akışa `error` olayı yazıyor.
 */

/**
 * Devredilebilir hata mı?
 *
 * Sınıflandırma SAĞLAYICI SDK'LARININ ÜRETTİĞİ metne bakıyor ve bu kırılgan
 * bir yer — `src/lib/db/errors.ts`in "Postgres'in kendi ürettiği mesajları
 * ASLA eşleştirme" kuralının tam tersini yapıyor gibi görünebilir. Fark şu:
 * orada mesaj DIŞARI çıkıyordu (kullanıcıya sızma riski), burada yalnızca
 * "ikinci sağlayıcıyı deneyeyim mi" kararına giriyor ve yanlış sınıflandırma
 * en kötü ihtimalle bir çağrı israfı. Yine de önce HTTP durum kodu
 * kullanılıyor, metin yalnızca kod yoksa.
 */
function isProviderOutage(error: unknown): boolean {
  const status = (error as { status?: number })?.status;
  if (typeof status === "number") {
    // 401/403 geçersiz veya yetkisiz anahtar, 402 bakiye, 429 kota/hız,
    // 5xx sağlayıcı arızası. 400 KASITLI DIŞARIDA: istek hatalı demek.
    return status === 401 || status === 403 || status === 402 || status === 429 || status >= 500;
  }

  const message = (error instanceof Error ? error.message : String(error ?? "")).toLowerCase();
  if (!message) return false;

  // Ağ katmanı — hiç yanıt alınamadı.
  if (/econnrefused|enotfound|etimedout|econnreset|socket hang up|fetch failed|network/.test(message)) {
    return true;
  }

  // Faturalandırma/kota — bugün iki hesapta da görülen tam metinler
  // (OpenAI: "insufficient_quota", Anthropic: "credit balance is too low").
  return /insufficient_quota|credit balance|quota|billing|rate.?limit|overloaded/.test(message);
}

function label(error: unknown): string {
  const status = (error as { status?: number })?.status;
  const message = error instanceof Error ? error.message : String(error ?? "");
  return status ? `${status} ${message}` : message;
}

export function withFallback(
  primary: LlmProvider,
  secondary: LlmProvider,
  /** Log için: hangi görevin devrettiğini bilmek gerekiyor. */
  task: string,
): LlmProvider {
  return {
    async createMessage(req: LlmRequest): Promise<LlmResult> {
      try {
        return await primary.createMessage(req);
      } catch (error) {
        if (!isProviderOutage(error)) throw error;
        logAppError(`llm-fallback: ${task}`, `birincil sağlayıcı düştü (${label(error)}), ikincil deneniyor`, error);
        return await secondary.createMessage(req);
      }
    },

    async streamTurn(req: LlmRequest, onText: (delta: string) => void): Promise<LlmResult> {
      let emitted = false;
      const trackingOnText = (delta: string) => {
        if (delta) emitted = true;
        onText(delta);
      };

      try {
        return await primary.streamTurn(req, trackingOnText);
      } catch (error) {
        // Metin aktıysa devretme — yukarıdaki "AKIŞTA KURAL DAHA KATI" notu.
        if (emitted || !isProviderOutage(error)) throw error;
        logAppError(`llm-fallback: ${task}`, `birincil akış düştü (${label(error)}), ikincil deneniyor`, error);
        return await secondary.streamTurn(req, onText);
      }
    },
  };
}

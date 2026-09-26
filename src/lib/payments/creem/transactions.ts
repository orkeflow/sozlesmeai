import "server-only";

import { z } from "zod";

import { logAppError } from "@/lib/dev/error-log";
import { creemApiKey, creemBaseUrl } from "./config";

/**
 * Creem'in işlem listesi — /admin finans grubunun GELİR kaynağı (2026-09-26).
 *
 * Neden defter değil: webhook `credit_ledger`'a yalnızca "+5 kredi, reason
 * purchase" yazar, tahsil edilen tutarı yazmaz. Adet × fiyat hesabı repoya
 * üçüncü bir el-senkron fiyat kopyası sokardı ve test modunda yapılmış bir
 * ödemeyi de gelir sayardı (canlı DB'deki tek `purchase` satırı öyle). Creem
 * paranın alındığı yer; live anahtar yalnızca live işlemleri görür.
 *
 * Uç nokta: `GET /v1/transactions/search` — dokümanda yayımlanmamış ama resmi
 * SDK'nın (`creem@1.13.0`, `transactionsSearch`) kullandığı yol; 2026-09-26'da
 * live anahtarla 200 döndüğü doğrulandı. Tarih filtresi YOK (yalnızca
 * customer_id / order_id / product_id), o yüzden sayfalar dolaşılıp pencere
 * burada kesilir.
 *
 * ASLA FIRLATMAZ: hata, zaman aşımı, eksik env ya da beklenmeyen şekilde
 * `null` döner. Bu ekranın isteğe bağlı bir parçası (finans kartları) Creem'e
 * bağımlı olabilir, ekranın kendisi olamaz — CLAUDE.md'deki
 * `getContractInterview` olayının dersi.
 */

const PAGE_SIZE = 50;
/** 50 × 40 = 2000 işlem. Aşılırsa toplam EKSİK olur, eksik gelir de yanlış
 *  bir kâr gösterir — o yüzden sınırda `null` dönülür, kısmi toplam değil. */
const MAX_PAGES = 40;

const transactionSchema = z.object({
  id: z.string(),
  amount: z.number(),
  amount_paid: z.number().nullish(),
  tax_amount: z.number().nullish(),
  refunded_amount: z.number().nullish(),
  currency: z.string(),
  type: z.string(),
  status: z.string(),
  customer: z.string().nullish(),
  created_at: z.number(),
});

const pageSchema = z.object({
  items: z.array(transactionSchema),
  pagination: z.object({ total_pages: z.number() }),
});

export type CreemTransaction = {
  id: string;
  /** Müşterinin ödediği tutar, sent (vergi dahil), iadeler düşülmüş. */
  paidCents: number;
  /** Bu tutarın içindeki satış vergisi, sent. */
  taxCents: number;
  currency: string;
  customer: string | null;
  createdAt: Date;
};

/** Gelir sayılan durumlar. `refunded` / `chargedBack` para geri gittiği için
 *  dışarıda; `partialRefund` iade edilen kısım düşülerek içeride. */
const REVENUE_STATUSES = new Set(["paid", "partialRefund"]);

/** SDK alanı yalnızca "timestamp" diyor; saniye mi milisaniye mi yazılmamış.
 *  Büyüklükten ayırt edilir — 1e12 ms 2001'e, 1e12 s 33658 yılına denk gelir. */
function toDate(timestamp: number): Date {
  return new Date(timestamp < 1e12 ? timestamp * 1000 : timestamp);
}

/**
 * `since` sonrasındaki, gelir sayılan tek seferlik ödemeler. Creem
 * yapılandırılmamışsa ya da okunamıyorsa `null`.
 */
export async function listCreemRevenueTransactions(since: Date): Promise<CreemTransaction[] | null> {
  try {
    const apiKey = creemApiKey();
    const out: CreemTransaction[] = [];

    for (let page = 1; ; page++) {
      if (page > MAX_PAGES) {
        logAppError("creem/transactions", `sayfa sınırı (${MAX_PAGES}) aşıldı; toplam eksik kalacağı için gösterilmiyor`);
        return null;
      }

      const url = `${creemBaseUrl()}/transactions/search?page_number=${page}&page_size=${PAGE_SIZE}`;
      const response = await fetch(url, {
        headers: { "x-api-key": apiKey },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) {
        logAppError("creem/transactions", `HTTP ${response.status}`, await response.text());
        return null;
      }

      const parsed = pageSchema.safeParse(await response.json());
      if (!parsed.success) {
        logAppError("creem/transactions", "beklenmeyen yanıt şekli", parsed.error);
        return null;
      }

      for (const tx of parsed.data.items) {
        if (tx.type !== "payment" || !REVENUE_STATUSES.has(tx.status)) continue;
        const createdAt = toDate(tx.created_at);
        if (createdAt < since) continue;
        out.push({
          id: tx.id,
          paidCents: (tx.amount_paid ?? tx.amount) - (tx.refunded_amount ?? 0),
          taxCents: tx.tax_amount ?? 0,
          currency: tx.currency.toUpperCase(),
          customer: tx.customer ?? null,
          createdAt,
        });
      }

      if (page >= parsed.data.pagination.total_pages) return out;
    }
  } catch (error) {
    logAppError("creem/transactions", error);
    return null;
  }
}

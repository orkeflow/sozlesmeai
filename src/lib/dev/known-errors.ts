/**
 * Bilinen hata → çözüm sözlüğü.
 *
 * `error-log.ts` bir hatayı `hata.md`'ye yazarken buraya sorar; eşleşme varsa
 * girdinin **Çözüm** satırına buradaki metni basar, yoksa satırı boş bırakır.
 * Boş bir satırı elle doldurduktan sonra karşılığını BURAYA ekle — bir
 * dahakine (ve başka bir makinede) otomatik gelir. Dosyanın büyüyecek olan
 * yarısı bu, o yüzden yazıcıdan ayrı duruyor.
 *
 * KAPSAM: yalnızca ÇALIŞMA ANI hataları. `tsc`/ESLint/`next build` hataları
 * (TS2590, bayat `tsconfig.tsbuildinfo` vb.) hiçbir zaman buraya düşmez —
 * onlar CLAUDE.md'de belgeli.
 *
 * Buradaki girdilerin hepsi CLAUDE.md'de zaten yazılı, teşhis edilmiş
 * vakalar; sözlük o bilgiyi hatanın göründüğü ana taşıyor, yenisini
 * uydurmuyor.
 *
 * `server-only` DEĞİL, bilerek: saf veri + saf fonksiyon, React'e ve Node'a
 * dokunmaz. Bir gün bir script (ör. `scripts/`) de okumak isteyebilir.
 */

export type KnownError = {
  /** Kısa, kararlı kimlik — girdide görünmez, yalnızca burada arama içindir. */
  id: string;
  /** Hata metninin tamamına (scope + mesaj + stack + SQLSTATE) bakar. */
  test: RegExp;
  /** `hata.md`'ye basılacak markdown. Tek paragraf, kısa tutulmalı. */
  solution: string;
};

/**
 * Sıra ÖNEMLİ: ilk eşleşen kazanır. Dar olanı üste, geneli alta koy.
 */
export const KNOWN_ERRORS: readonly KnownError[] = [
  {
    id: "puppeteer-spawn-unknown",
    test: /spawn UNKNOWN/i,
    solution:
      "Chromium sürecini **işletim sistemi** başlatamıyor — Node'un `child_process.spawn`'ı " +
      "`UV_UNKNOWN` ile düşüyor. `ENOENT` (binary yok) ya da `EACCES` (izin) DEĞİL, yani eksik " +
      "kurulum değil; Windows'ta bu tipik olarak antivirüs/EDR'ın süreç oluşturmayı engellemesidir. " +
      "Uygulama kodunun hatası değil: düz `node` ile `puppeteer.launch({headless:true})` deneyerek " +
      "doğrula. Hata `puppeteer.launch`'ta oluştuğu için `buildContractHtml()` zaten başarıyla " +
      "tamamlanmış demektir — HTML/çeviri tarafını aramaya gerek yok.",
  },
  {
    id: "provider-out-of-credit",
    test: /insufficient_quota|credit balance is too low|credit_balance_exhausted/i,
    solution:
      "LLM sağlayıcı hesabında **bakiye yok**. Kod, tool şeması ya da prompt hatası değil: istek " +
      "şema değerlendirilmeden önce reddediliyor, dolayısıyla bu hata adaptör hakkında hiçbir şey " +
      "kanıtlamaz. OpenAI `429 insufficient_quota`, Anthropic `400 credit balance is too low` " +
      "döner. Çözüm ilgili hesabı fonlamak; tek anahtarın varsa `LLM_PROVIDER` ile tüm görevleri " +
      "o sağlayıcıya sabitleyebilirsin (bu, o görev için cross-provider fallback'i kapatır).",
  },
  {
    id: "pg-42702-ambiguous-column",
    test: /\b42702\b|is ambiguous/i,
    solution:
      "plpgsql belirsiz ad: fonksiyon `returns table (...)` ile tanımlandığında OUT parametre " +
      "adları gövdede DEĞİŞKEN olarak kapsama giriyor, aynı adlı bir kolona niteliksiz " +
      "başvurursan 42702 fırlar. Kolonu nitele (`cv.version_no`), OUT adını DEĞİŞTİRME — " +
      "PostgREST yanıt şekli ve zod şemaları ona bağlı. `create_contract_version` tam olarak " +
      "bu yüzden üç gün boyunca her çağrıda patlamıştı.",
  },
  {
    id: "pg-23514-balance-nonneg",
    test: /workspace_credits_balance_nonneg|\b23514\b/i,
    solution:
      "CHECK ihlali. `workspace_credits.balance >= 0` ise sebep büyük ihtimalle `ON CONFLICT`: " +
      "Postgres CHECK'i **teklif edilen tuple üzerinde**, çakışma çözülmeden önce değerlendirir, " +
      "yani negatif bir `amount` `(workspace_id, -1)` olarak test edilip patlar. Doğrusu " +
      "`tg_credit_ledger_apply()`'deki iki adımlı biçim: önce satırı var et " +
      "(`values (workspace_id, 0) on conflict do nothing`), sonra `UPDATE`. Gerçek bir bakiye " +
      "aşımına buradan ulaşılmaz — `consume_credits` önce `insufficient_credits` (P0001 → 402) atar.",
  },
  {
    id: "pg-42p17-rls-recursion",
    test: /\b42P17\b|infinite recursion detected in policy/i,
    solution:
      "RLS özyinelemesi: bir politika kendi tablosunu sorguluyor (`workspace_members` klasiği). " +
      "Politikayı satır içine yazma — `private` şemasında SECURITY DEFINER bir yardımcı ekle ve " +
      "politikadan onu çağır (`private.workspace_ids_for_current_user`, `private.is_workspace_admin` " +
      "vb. bu yüzden var).",
  },
  {
    id: "pgrst116-single-row",
    test: /PGRST116/,
    solution:
      "PostgREST: `.single()` sıfır ya da birden çok satır aldı. Satırın olmaması normal bir " +
      "sonuçsa `.maybeSingle()` kullan; birden çoksa filtre eksik ya da beklediğin benzersizlik " +
      "kısıtı yok demektir.",
  },
  {
    id: "interview-stale-state",
    test: /stale_state/i,
    solution:
      "Görüşme durumunda iyimser kilit çakışması: `update ... where contract_id = ? and revision = ?` " +
      "sıfır satır etkiledi, yani aynı sözleşmede paralel bir tur araya girdi. Kilit ya da yeniden " +
      "okuma BİLEREK yok (LLM çağrısı 5–30 sn, havuzdaki bağlantıyı o kadar tutamaz). Doğru " +
      "davranış: istemci durumu yeniden okuyup turu tekrarlar. Çakışan tur defterde satırını " +
      "bırakır — token'lar her hâlükârda yandı.",
  },
  {
    id: "next-intl-missing-message",
    test: /MISSING_MESSAGE/,
    solution:
      "next-intl anahtarı bulamadı. İki farklı sebep var: (1) anahtar gerçekten tek dilde var — " +
      "`npm run check:i18n` bunu yakalar, `tsc` yakalamaz; (2) `next dev` açıkken anahtar " +
      "silindi/yeniden adlandırıldı ve JSON modülü hot-update olurken bileşen chunk'ı olmadı — " +
      "stack ESKİ anahtarı ister, kaynak YENİSİNİ içerir. İkincisinde dev sunucusunu yeniden " +
      "başlat; otorite `tsc`.",
  },
  {
    id: "next-intl-formatting-error",
    test: /FORMATTING_ERROR/,
    solution:
      "ICU biçimlendirici doldurulmamış bir slot gördü (`{label}` gibi). Mesajın KENDİSİNİ " +
      "(kalıbı) istiyorsan `t()` değil **`t.raw()`** kullan — `t()` biçimlendiriciyi çalıştırır " +
      "ve boş slotta fırlatır. `templates/labels.ts`'teki elle yazılmış `Translate` tipi bu " +
      "hatayı derleme zamanında göremez: her anahtarı \"argümansız çağrılabilir\" sayar.",
  },
  {
    id: "pg-42501-insufficient-privilege",
    test: /\b42501\b|append_only|immutable_column/i,
    solution:
      "Yetki reddi. `append_only` ise ekle-yalnız bir denetim tablosuna (`credit_ledger`, " +
      "`workspace_activity`, `admin_audit_log`) UPDATE/DELETE/TRUNCATE denendi — bu kasıtlı, " +
      "düzeltme mantığı değiştirmekle olur, tetikleyiciyi kapatmakla değil. `immutable_column` " +
      "ise değiştirilemez bir kolona yazılıyor. Yoksa RLS politikası ya da grant eksik: " +
      "`supabase/checks/security_assertions.sql` çalıştır.",
  },
] as const;

/**
 * Hata metnine uyan ilk çözümü döndürür. `haystack`, `error-log.ts` tarafından
 * scope + mesaj + stack + SQLSTATE birleştirilerek üretilir.
 */
export function findSolution(haystack: string): KnownError | null {
  return KNOWN_ERRORS.find((entry) => entry.test.test(haystack)) ?? null;
}

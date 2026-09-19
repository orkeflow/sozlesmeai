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
    id: "pdf-chromium-missing-libs",
    test: /error while loading shared libraries|libnss3|libgbm|libatk|libasound/i,
    solution:
      "Chromium binary'si var ama **paylaşılan kütüphaneleri yok** — tipik olarak yeni kurulmuş " +
      "bir Linux sunucusu. `npx puppeteer browsers install chrome --install-deps` ya da " +
      "dağıtımın paketleri (libnss3, libatk-bridge2.0-0, libgbm1, libasound2, libpangocairo-1.0-0 " +
      "ve fontlar). PDF ALTBİLGİSİ gömülü fontu almadığı için ayrıca Türkçe destekli bir sistem " +
      "sans fontu gerekiyor, yoksa altbilgideki `SözleşmeAI` bozuk basılır.",
  },
  {
    id: "pdf-chromium-not-found",
    test: /Could not find Chrome|Browser was not found|Could not find browser revision/i,
    solution:
      "Puppeteer tarayıcıyı bulamıyor: `npm ci` `postinstall` indirmesini atlamış ya da " +
      "`PUPPETEER_CACHE_DIR` uygulamayı çalıştıran kullanıcıdan farklı bir kullanıcıya bakıyor " +
      "(root ile kurup servis kullanıcısıyla çalıştırmanın klasik sonucu). `npx puppeteer " +
      "browsers install chrome` çalıştır ve `PUPPETEER_CACHE_DIR`i ikisinde de aynı yap; sistemde " +
      "hazır bir Chrome varsa `PUPPETEER_EXECUTABLE_PATH` ile göster.",
  },
  {
    id: "pdf-sandbox",
    test: /No usable sandbox|running as root without --no-sandbox|SUID sandbox helper/i,
    solution:
      "Chromium sandbox'ı açamıyor, çünkü süreç **root olarak** çalışıyor. Doğru çözüm " +
      "uygulamayı root olmayan bir kullanıcıyla çalıştırmak. Bunu yapamadığın ortamda kaçış " +
      "kapağı `PDF_CHROMIUM_NO_SANDBOX=1` (`--no-sandbox` ekler) — güvenlik ödünüdür, " +
      "kalıcı çözüm değil.",
  },
  {
    id: "pdf-browser-crashed",
    test: /Target closed|Protocol error|browser has disconnected|Session closed/i,
    solution:
      "Chromium render'ın ortasında ÖLDÜ; en olası sebep bellek. Sıra: `PDF_MAX_CONCURRENCY`i " +
      "düşür (varsayılan 2), sunucuda swap/limit kontrol et, konteynerde `/dev/shm` boyutuna bak " +
      "(`--disable-dev-shm-usage` zaten açık). Kalıcı arıza DEĞİL: havuz ölü tarayıcıyı " +
      "önbellekten düşürüyor, bir sonraki istek yenisini açıyor.",
  },
  {
    id: "pdf-render-timeout",
    test: /Navigation timeout|TimeoutError|Timed out after|PDF kuyruğu/i,
    solution:
      "Render `PDF_RENDER_TIMEOUT_MS` (varsayılan 30000) içinde bitmedi. `PDF kuyruğu ... " +
      "açılmadı` diyorsa render değil SIRA doldu: eşzamanlı istek sayısı `PDF_MAX_CONCURRENCY`i " +
      "aşıyor ve rota 503 döndü — sunucu kapasitesi sorunu, kod hatası değil. Aksi halde tek bir " +
      "belge gerçekten uzun sürüyor demektir; önce sunucu yüküne, sonra süreyi yükseltmeye bak.",
  },
  {
    id: "pdf-font-missing",
    test: /PDF fontu okunamadı|fontsource.*ENOENT|ENOENT.*fontsource/i,
    solution:
      "`@fontsource` .woff dosyaları sunucuda diskte yok. `src/lib/pdf/fonts.ts` bunları ÇALIŞMA " +
      "ANINDA `process.cwd()/node_modules`tan okuyor; `output: \"standalone\"` bir derlemede " +
      "yalnızca izlenen dosyalar kopyalandığı ve bu okuma dinamik olduğu için izleyici göremez. " +
      "`next.config.ts`teki `outputFileTracingIncludes` girdisi bu yüzden var — silinmiş ya da " +
      "rota globu değişmiş olabilir.",
  },
  {
    id: "provider-out-of-credit",
    test: /credit balance is too low|credit_balance/i,
    solution:
      "Anthropic hesabında **bakiye yok** (`400 credit balance is too low`). Kod, tool şeması ya " +
      "da prompt hatası değil: istek şema değerlendirilmeden önce reddediliyor, dolayısıyla bu " +
      "hata adaptör hakkında hiçbir şey kanıtlamaz. Çözüm hesabı fonlamak. NOT: 2026-09-18'den " +
      "beri BEŞ LLM yolu da bu tek hesaba bağlı (cross-provider yedekleme kaldırıldı), yani " +
      "bakiye bitince sohbet, görüşme, taslak, risk kontrolü ve madde önerisi aynı anda durur.",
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
  {
    /*
     * En sonda duruyor: deseni yukarıdakilerden geniş, sona konunca hiçbirini
     * gölgeleyemez ("dar olanı üste, geneli alta").
     */
    id: "stale-dev-chunk-reference-error",
    test: /ReferenceError: \w+ is not defined/,
    solution:
      "Bir bağlama çalışma anında yok. Kaynağa bakmadan önce şunu bil: bu neredeyse her zaman " +
      "**kaynağın değil, dev sunucusunun** hatasıdır. `next dev` açıkken yapılan çok dosyalı bir " +
      "düzenleme çağrıyı bir yazmada, `import`unu bir sonrakinde bırakırsa Turbopack aradaki bozuk " +
      "hâli derler ve o an gelen istek onu görür. Stack `.next/dev/...` chunk'ını gösterir, senin " +
      "dosyanı değil — satır numaraları kaynakla eşleşmez. Otorite `tsc` ve `next build`: ikisi de " +
      "temizse kaynak doğrudur ve sunucu bir sonraki derlemede kendini toparlar, toparlamazsa " +
      "yeniden başlat. Gerçekten eksik bir import ise `tsc` zaten 'Cannot find name' der. " +
      "i18n tarafındaki ikizi `MISSING_MESSAGE` girdisi, aynı sebep.",
  },
] as const;

/**
 * Hata metnine uyan ilk çözümü döndürür. `haystack`, `error-log.ts` tarafından
 * scope + mesaj + stack + SQLSTATE birleştirilerek üretilir.
 */
export function findSolution(haystack: string): KnownError | null {
  return KNOWN_ERRORS.find((entry) => entry.test.test(haystack)) ?? null;
}

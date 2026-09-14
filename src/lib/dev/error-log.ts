import "server-only";

import { appendFileSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

import { findSolution } from "@/lib/dev/known-errors";

/**
 * Proje kökündeki `hata.md`'yi üreten yazıcı — bu projenin hata monitörü
 * YOKTUR (CLAUDE.md → Open items) ve sunucu hatalarının tek izi dev
 * terminalinin scrollback'iydi. PDF'in `spawn UNKNOWN` hatası tam olarak bu
 * yüzden iki kez teşhis edildi: ekranda genel bir metin, sebep ise yalnızca
 * konsolda.
 *
 * Üç tasarım kararı:
 *
 * 1. **Yalnızca geliştirme.** Prod'da (Vercel) dosya sistemi salt-okunur;
 *    orada bu katman tamamen devre dışı, `console.error` aynen kalır. Bu bir
 *    geliştirme aracı, Sentry'nin yerine geçen bir şey DEĞİL.
 * 2. **Asla fırlatmaz.** `recordLlmUsage` ile aynı disiplin: günlük tutma bir
 *    isteği düşüremez. Gövdenin tamamı try/catch içinde ve hata yutuluyor —
 *    buradaki bir hata için ikinci bir `console.error` yazmak da döngü riski.
 * 3. **Aynı hata bir kez yazılır.** Her girdi görünmez bir parmak izi taşır
 *    (`<!-- fp:xxxxxxxx -->`); işareti dosyada olan hata tekrar eklenmez.
 *    Bu yalnızca dosya boyutu için değil: render sırasındaki bir hata dosyaya
 *    yazıp dev sunucusunun yenilemesini tetiklerse yaz→render→hata→yaz
 *    döngüsü kurulabilirdi. Yan faydası daha önemli: elle yazdığın **Çözüm**
 *    satırı, aynı hata kaç kez tekrarlanırsa tekrarlansın üzerine yazılmaz.
 */

const FILE_NAME = "hata.md";

/**
 * İş kuralı reddi hata değildir. Kredisi bitmiş bir kullanıcı ya da bulunamayan
 * bir satır beklenen sonuçtur; bunları yazmak dosyayı gürültüyle doldurur.
 * `forbidden` BİLEREK dışarıda: orada bir RLS/grant hatası saklı olabilir.
 */
const IGNORED_PUBLIC_CODES = new Set(["insufficient_credits", "not_found"]);

const HEADER = `# Hata Kaydı

Bu dosyayı **uygulama yazıyor** (\`src/lib/dev/error-log.ts\`), elle oluşturulmadı.
Sunucu tarafında yakalanan her hata buraya bir kez eklenir; aynı hata tekrar
ederse yeni girdi açılmaz.

- **Çözüm satırı doluysa** karşılığı \`src/lib/dev/known-errors.ts\` sözlüğünden geldi.
- **Boşsa** hata henüz belgelenmedi. Çözdüğünde satırı burada doldur, sonra aynı
  metni o sözlüğe bir girdi olarak ekle — bir dahakine otomatik gelir.
- Girdilerin başlığındaki \`<!-- fp:... -->\` işareti tekilleştirme içindir, **silme**.
- Dosya \`.gitignore\`'da: yereldir, commit'lenmez. Yalnızca \`npm run dev\` altında
  yazılır (prod'da dosya sistemi salt-okunur).
- Derleme hataları (\`tsc\`, ESLint, \`next build\`) buraya DÜŞMEZ, yalnızca
  çalışma anı hataları.

---
`;

type ErrorMeta = {
  /** Hatanın geldiği yer, ör. "contracts/pdf: render". */
  scope: string;
  /** Ham SQLSTATE / sağlayıcı kodu, varsa. */
  code?: string | null;
  /** `toPublicError`'ın ürettiği 8 haneli referans, varsa. */
  reference?: string | null;
  /** İstemciye dönen public kod — gürültü filtresi buna bakar. */
  publicCode?: string | null;
  /** İstek bağlamı, ör. "POST /api/contracts/[id]/pdf". */
  route?: string | null;
};

/** Dosyadaki parmak izleri; ilk yazımda bir kez dosyadan tohumlanır. */
let seen: Set<string> | null = null;
/** Dosya tohumlama anında var mıydı — başlık yalnızca yoksa yazılır. */
let needsHeader = false;

function filePath(): string {
  return join(process.cwd(), FILE_NAME);
}

/**
 * Mevcut dosyayı bir kez okuyup içindeki `fp:` işaretlerini toplar. Dosya yoksa
 * boş küme döner — ilk yazımda başlık da eklenir.
 */
function loadSeen(): Set<string> {
  if (seen) return seen;
  const found = new Set<string>();
  try {
    const existing = readFileSync(filePath(), "utf8");
    for (const match of existing.matchAll(/<!-- fp:([0-9a-f]{8}) -->/g)) {
      found.add(match[1]);
    }
  } catch {
    // Dosya yok: ilk hata hem başlığı hem ilk girdiyi yazacak.
    needsHeader = true;
  }
  seen = found;
  return found;
}

/** Bir parçayı okunur metne çevirir; `Error` ise mesaj ve stack ayrı döner. */
function describe(part: unknown): { summary: string; detail: string } {
  if (part instanceof Error) {
    const summary = `${part.name}: ${part.message}`;
    const cause = part.cause instanceof Error ? `\nCaused by: ${part.cause.name}: ${part.cause.message}` : "";
    return { summary, detail: (part.stack ?? summary) + cause };
  }
  if (typeof part === "string") return { summary: part, detail: part };
  if (part === null || part === undefined) return { summary: String(part), detail: String(part) };
  try {
    const json = JSON.stringify(part, null, 2);
    return { summary: json ?? String(part), detail: json ?? String(part) };
  } catch {
    return { summary: String(part), detail: String(part) };
  }
}

/**
 * Parmak izi YALNIZCA scope + özet mesajdan hesaplanır, stack'ten değil:
 * dev'de yeniden derleme stack satır numaralarını kaydırır ve aynı hata her
 * seferinde yeni bir girdi açardı. Değişken kısımlar (uuid, referans kodu,
 * yol, sayı) maskelenir.
 */
function fingerprint(scope: string, summary: string): string {
  const normalized = summary
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "<uuid>")
    .replace(/\b[0-9A-F]{8}\b/g, "<ref>")
    .replace(/[A-Za-z]:\\[^\s"')]+/g, "<path>")
    .replace(/\d+/g, "<n>")
    .toLowerCase()
    .trim();
  return createHash("sha1").update(`${scope}\n${normalized}`).digest("hex").slice(0, 8);
}

function timestamp(): string {
  const now = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())} ${p(now.getHours())}:${p(now.getMinutes())}`;
}

/**
 * Hatayı `hata.md`'ye ekler. Konsola YAZMAZ — çağıran kendi
 * `console.error`'ını korur (ya da `logAppError` kullanır).
 */
export function recordError(meta: ErrorMeta, parts: readonly unknown[]): void {
  try {
    if (process.env.NODE_ENV === "production") return;
    if (meta.publicCode && IGNORED_PUBLIC_CODES.has(meta.publicCode)) return;

    const described = parts.map(describe);
    const summary = described.map((d) => d.summary).join(" ").slice(0, 500) || "(mesaj yok)";
    const fp = fingerprint(meta.scope, summary);

    const known = loadSeen();
    if (known.has(fp)) return;
    known.add(fp);

    const facts: string[] = [];
    if (meta.code) facts.push(`**Kod:** \`${meta.code}\``);
    if (meta.publicCode) facts.push(`**Public kod:** \`${meta.publicCode}\``);
    if (meta.reference) facts.push(`**Referans:** \`${meta.reference}\``);
    if (meta.route) facts.push(`**Rota:** \`${meta.route}\``);

    // Sözlüğe scope + özet + tüm detay (stack, SQLSTATE) birlikte sorulur:
    // eşleşme bazen mesajda değil stack'te ya da kodda olur.
    const haystack = [meta.scope, meta.code, summary, ...described.map((d) => d.detail)]
      .filter(Boolean)
      .join("\n");
    const match = findSolution(haystack);

    const entry = [
      `## ${timestamp()} · ${meta.scope} <!-- fp:${fp} -->`,
      "",
      ...(facts.length > 0 ? [facts.join(" · "), ""] : []),
      "```",
      described.map((d) => d.detail).join("\n").slice(0, 4000),
      "```",
      "",
      match
        ? `**Çözüm:** ${match.solution}`
        : "**Çözüm:** — _(henüz belgelenmedi — çözünce burayı doldur, sonra aynı metni `src/lib/dev/known-errors.ts`'e ekle)_",
      "",
      "---",
      "",
    ].join("\n");

    appendFileSync(filePath(), needsHeader ? `${HEADER}\n${entry}` : entry, "utf8");
    needsHeader = false;
  } catch {
    // Günlük tutma hiçbir koşulda isteği düşüremez. Buradaki bir hatayı
    // console'a yazmak da (dosya yazımı konsolu takip eden bir şeyi
    // tetiklerse) döngü riski taşır, o yüzden sessizce yutuluyor.
  }
}

/**
 * `console.error`'ın yerine geçen drop-in: aynı çıktıyı konsola yazar, ek
 * olarak `hata.md`'ye kaydeder.
 *
 * ```diff
 * - console.error("[contracts/pdf] render:", error);
 * + logAppError("contracts/pdf: render", error);
 * ```
 */
export function logAppError(scope: string, ...parts: unknown[]): void {
  console.error(`[${scope}]`, ...parts);
  recordError({ scope }, parts);
}

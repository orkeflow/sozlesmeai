/**
 * Hesap kapatma talebini yerine getirir (KVKK m. 11/1-e, m. 13).
 *
 * NEDEN BU SCRIPT VAR: Hizmet içinde hesap silme işlevi yok ve şema bir
 * kullanıcıyı silmeye izin vermiyor: `workspaces.owner_id` ve
 * `workspace_activity.actor_id → profiles` RESTRICT, append-only tetikleyiciler
 * de cascade'i engelliyor (docs/open-items.md "No user-deletion path"). Talep
 * kayıtlı e-posta adresinden gelir (Tebliğ m. 5/1), operatör bu script'i koşar.
 * Runbook: docs/account-closure.md.
 *
 * NE YAPAR — hiçbir append-only tabloya dokunmaz, hiçbir tetikleyiciyi kapatmaz:
 *   1. kullanıcıyı banlar (yeni giriş ve token yenileme durur);
 *   2. workspace_members satırlarını siler (hâlâ geçerli JWT'nin RLS erişimi kesilir);
 *   3. Storage'daki PDF dosyalarını siler (SQL ile silinemez: storage.protect_delete);
 *   4. sözleşmeleri siler — sürümler, sohbet, bulgular, belgeler, paylaşım
 *      bağlantıları ve görüşmeler cascade ile gider;
 *   5. çalışma alanı adını yer tutucuyla değiştirir (alan SİLİNMEZ: RESTRICT FK'lar);
 *   6. auth kullanıcısını soft-delete eder: parola, oturumlar ve user_metadata
 *      silinir, e-posta sha256(uuid + e-posta) olur; satır kalır (RESTRICT FK).
 *      Soft delete metadata'nın TAMAMINI siler — onay zaman damgaları bu
 *      yüzden 0. adımda okunur ve 7. adımda kapatma kaydına yazılır;
 *   7. `record_account_closure` (20261013120000): auth ve profil e-postasını
 *      adresten türemeyen `closed-<uuid>@deleted.invalid` ile ezer (hash bir
 *      takma addır, silme değil), profil adını değiştirir ve kapatma kaydını
 *      admin_audit_log'a yazar — onay zamanları dahil, ad/e-posta hariç
 *      (Silme Yönetmeliği m. 7/3: kayıt üç yıl saklanır).
 *
 * NE SAKLANIR (Gizlilik Politikası "Saklama süreleri"): ödeme ve cayma onayı
 * kayıtları, workspace_activity, contract_operation_runs, llm_usage ve kapatma
 * kaydı. Bu satırlar kullanıcıyı yalnızca uuid (ve varsa sipariş numarası)
 * ile anar; süreleri dolunca aylık `private.purge_expired_records()` siler.
 *
 * `src/lib/supabase/admin.ts` burada KULLANILAMAZ (bkz. create-admin.mjs):
 * düz `fetch` + service-role anahtarı.
 *
 * Kullanım:
 *   npm run close:account -- --email <kayıtlı-adres> --dry-run
 *   npm run close:account -- --email <kayıtlı-adres> --requested-at 2026-10-13
 *   npm run close:account -- --user-id <uuid> --requested-at …   (yarıda kalan koşuyu tamamlamak için)
 *
 * Argümanlar: --email | --user-id (biri zorunlu), --dry-run (yalnızca envanter),
 * --requested-at <YYYY-MM-DD> (talebin geldiği gün; gerçek koşuda zorunlu —
 * KVKK m. 13/2'nin otuz günü bu tarihten işler), --confirm <e-posta veya uuid>
 * (etkileşimsiz onay), --out <dosya> (kayıt özeti), --terms-at / --privacy-at
 * (yalnızca soft delete'ten sonra yarıda kalmış bir koşuda: ilk koşunun
 * yazdırdığı onay zamanları).
 */
import { writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";

try {
  process.loadEnvFile();
} catch {
  fail(".env okunamadı. Proje kökünde .env dosyası olmalı (bkz. .env.example).");
}

const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

for (const [name, value] of [
  ["NEXT_PUBLIC_SUPABASE_URL", SUPABASE_URL],
  ["SUPABASE_SERVICE_ROLE_KEY", SERVICE_KEY],
]) {
  if (!value) fail(`.env içinde ${name} tanımlı değil.`);
}

const BUCKET = "contracts";
/** record_account_closure ile aynı değerler (20261013120000). */
const PLACEHOLDER_NAME = "Kapatılmış hesap";
const closedEmail = (id) => `closed-${id}@deleted.invalid`;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const args = parseArgs(process.argv.slice(2));
const dryRun = args["dry-run"] === "true";

if (!args.email && !args["user-id"]) fail("--email veya --user-id zorunlu.");
if (args["user-id"] && !UUID_RE.test(args["user-id"])) fail("--user-id bir uuid olmalı.");
if (!dryRun && !/^\d{4}-\d{2}-\d{2}$/.test(args["requested-at"] ?? "")) {
  fail("--requested-at <YYYY-MM-DD> zorunlu: talebin geldiği gün (KVKK m. 13/2).");
}

/* 0) Kullanıcı ve envanter ------------------------------------------------ */

const user = args["user-id"] ? await getUser(args["user-id"]) : await findUserByEmail(args.email);
if (!user) fail("Kullanıcı bulunamadı. Soft-delete edilmiş bir hesap için --user-id kullanın.");
const userId = user.id;
const alreadyDeleted = Boolean(user.deleted_at) || isObfuscatedEmail(user.email);

/* Onay zamanları — soft delete user_metadata'yı tümüyle sildiği için ŞİMDİ
   okunur. Yarıda kalmış bir koşuda metadata boştur: ilk koşunun yazdırdığı
   değerler --terms-at / --privacy-at ile verilir. */
const termsAt = user.user_metadata?.terms_accepted_at ?? args["terms-at"] ?? null;
const privacyAt = user.user_metadata?.privacy_accepted_at ?? args["privacy-at"] ?? null;
const priorRecord = await restGet(
  `/rest/v1/admin_audit_log?action=eq.account_closure&resource_id=eq.${userId}&select=detail`,
);

log(`Kullanıcı      : ${userId}`);
log(`E-posta        : ${user.email ?? "-"}`);
log(`Oluşturulma    : ${user.created_at ?? "-"}`);
log(`Son giriş      : ${user.last_sign_in_at ?? "-"}`);
log(`Soft-delete    : ${alreadyDeleted ? "EVET (yalnızca eksik adımlar tamamlanır)" : "hayır"}`);
log(`Koşullar onayı : ${termsAt ?? "-"}`);
log(`Gizlilik beyanı: ${privacyAt ?? "-"}`);
log(`Kapatma kaydı  : ${priorRecord.length ? "VAR" : "yok"}`);

const admins = await restGet(`/rest/v1/platform_admins?user_id=eq.${userId}&select=user_id`);
if (admins.length) fail("Bu hesap platform admini. Önce platform_admins satırını elle kaldırın.");

const workspaces = await restGet(
  `/rest/v1/workspaces?owner_id=eq.${userId}&select=id,name,is_personal`,
);
const wsIds = workspaces.map((w) => w.id);
const wsFilter = `in.(${wsIds.join(",")})`;

/* Başka birinin verisine dokunmamak için: paylaşılan alan veya başkasının
   oluşturduğu sözleşme varsa DUR. Bugün davet özelliği yok, yani bu durum
   oluşamıyor — ama oluşursa elle karar verilmeli. */
const memberships = await restGet(`/rest/v1/workspace_members?user_id=eq.${userId}&select=workspace_id,role`);
const foreignOwned = memberships.filter((m) => !wsIds.includes(m.workspace_id));
if (foreignOwned.length) {
  fail(`Kullanıcı başkasına ait ${foreignOwned.length} çalışma alanının üyesi. Elle değerlendirin.`);
}

let contracts = [];
let documents = [];
let shares = 0;
let payments = 0;
let consents = 0;
let activity = 0;
let rightPurchases = [];
let subscriptions = [];
if (wsIds.length) {
  const others = await restGet(
    `/rest/v1/workspace_members?workspace_id=${wsFilter}&user_id=neq.${userId}&select=user_id`,
  );
  if (others.length) fail(`Çalışma alanlarında ${others.length} başka üye var. Elle değerlendirin.`);

  contracts = await restGet(`/rest/v1/contracts?workspace_id=${wsFilter}&select=id,created_by`);
  const foreign = contracts.filter((c) => c.created_by && c.created_by !== userId);
  if (foreign.length) fail(`${foreign.length} sözleşmeyi başka bir kullanıcı oluşturmuş. Elle değerlendirin.`);

  /* Bu iki tabloda workspace_id yok; sözleşme üzerinden bağlanırlar. */
  if (contracts.length) {
    const contractFilter = `in.(${contracts.map((c) => c.id).join(",")})`;
    documents = await restGet(`/rest/v1/contract_documents?contract_id=${contractFilter}&select=storage_path`);
    shares = (await restGet(`/rest/v1/contract_shares?contract_id=${contractFilter}&select=id`)).length;
  }
  payments = (await restGet(`/rest/v1/contract_payments?workspace_id=${wsFilter}&select=id`)).length;
  activity = (await restGet(`/rest/v1/workspace_activity?workspace_id=${wsFilter}&select=id`)).length;
  rightPurchases = await restGet(
    `/rest/v1/contract_right_purchases?workspace_id=${wsFilter}&select=status,quantity,used,created_at`,
  );
  subscriptions = await restGet(`/rest/v1/workspace_subscriptions?workspace_id=${wsFilter}&select=status,created_at`);
}
/* Sözleşme hakları (20261015120000). Kullanılmamış hak kapanışla biter
   (Terms `termination`): kullanıcıya kapanıştan ÖNCE sayı bildirilir —
   sayı burada görünür olsun. */
const unusedRights = rightPurchases
  .filter((p) => p.status === "paid")
  .reduce((sum, p) => sum + p.quantity - p.used, 0);
/* Süren abonelik kapalı bir hesaptan para çekmeye devam eder: önce Lemon
   Squeezy'de iptal edilmeli (iptal edilmiş ama dönemi süren abonelik engel değil). */
if (subscriptions.some((s) => ["on_trial", "active", "past_due", "paused", "unpaid"].includes(s.status))) {
  fail("Süren bir Aylık Sınırsız abonelik var. Önce Lemon Squeezy'de iptal edin (webhook durumu 'cancelled' yapınca yeniden deneyin).");
}
consents = (await restGet(`/rest/v1/pdf_payment_consents?user_id=eq.${userId}&select=id`)).length;

/* Devam eden ödeme: onay verilmiş ama sipariş henüz eşleşmemiş. Sözleşme
   silinirse webhook `record_contract_payment` içinde `not_found` alır — para
   alınmış, hak açılmamış olur. Son 24 saatte böyle bir onay varsa DUR. */
const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
const pending = await restGet(
  `/rest/v1/pdf_payment_consents?user_id=eq.${userId}&paddle_transaction_id=is.null&consented_at=gte.${since}&select=id`,
);
if (pending.length) {
  fail("Son 24 saatte eşleşmemiş bir ödeme onayı var (devam eden ödeme olabilir). 24 saat sonra yeniden deneyin.");
}
/* Aynı gerekçe hak alımı ve abonelik için: ödenmemiş niyet satırı = açık bir
   ödeme sayfası. Sipariş kapanıştan sonra düşerse para alınır, hak kapatılmış
   hesaba yazılır. */
if ([...rightPurchases, ...subscriptions].some((p) => p.status === "pending" && p.created_at >= since)) {
  fail("Son 24 saatte ödenmemiş bir hak/abonelik niyeti var (devam eden ödeme olabilir). 24 saat sonra yeniden deneyin.");
}

const storagePaths = new Set(documents.map((d) => d.storage_path).filter(Boolean));
for (const id of wsIds) for (const path of await listStorage(`${id}/`)) storagePaths.add(path);

log("");
log("SİLİNECEK");
log(`  çalışma alanı üyeliği : ${memberships.length}`);
log(`  sözleşme              : ${contracts.length} (sürüm, sohbet, bulgu, görüşme cascade)`);
log(`  paylaşım bağlantısı   : ${shares}`);
log(`  PDF dosyası (Storage) : ${storagePaths.size}`);
log("SİLİNECEK DEĞERLER (satır kalır)");
log(`  çalışma alanı adı     : ${workspaces.length}`);
log("  profil adı + e-posta, auth e-postası + parola + user_metadata, oturumlar");
log("SAKLANACAK (süreleri dolunca purge_expired_records siler)");
log(`  ödeme kaydı           : ${payments}`);
log(`  cayma onayı kaydı     : ${consents}`);
log(`  hak alımı kaydı       : ${rightPurchases.filter((p) => p.status !== "pending").length} (kullanılmamış hak: ${unusedRights})`);
log(`  abonelik kaydı        : ${subscriptions.filter((s) => s.status !== "pending").length}`);
log(`  etkinlik kaydı        : ${activity}`);
log("  contract_operation_runs, llm_usage (uuid ile)");
log("  kapatma kaydı (admin_audit_log, üç yıl): sayılar + onay zamanları");

if (dryRun) {
  log("");
  log("--dry-run: hiçbir şey değiştirilmedi.");
  process.exit(0);
}

/* Kapatma kaydı append-only ve kullanıcı başına tek: onay zamanları kayıp bir
   yeniden koşu onu eksik yazarsa düzeltilemez. */
if (alreadyDeleted && !priorRecord.length && (!termsAt || !privacyAt)) {
  fail("Hesap soft-delete edilmiş, onay zamanları okunamıyor. İlk koşunun çıktısındaki değerleri --terms-at ve --privacy-at ile verin.");
}

const expected = args.email ?? userId;
const answer =
  args.confirm ?? (await ask(`\nGeri alınamaz. Devam için "${expected}" yazın: `));
if (answer.trim().toLowerCase() !== expected.toLowerCase()) fail("İptal edildi.");

/* 1) Ban --------------------------------------------------------------------- */
if (!alreadyDeleted) {
  await mustOk(
    "Ban",
    call(`/auth/v1/admin/users/${userId}`, {
      method: "PUT",
      headers: serviceHeaders(),
      body: JSON.stringify({ ban_duration: "876000h" }),
    }),
  );
  log("+ kullanıcı banlandı");
}

/* 2) Üyelikler --------------------------------------------------------------- */
await mustOk(
  "Üyelik silme",
  call(`/rest/v1/workspace_members?user_id=eq.${userId}`, {
    method: "DELETE",
    headers: serviceHeaders({ Prefer: "return=minimal" }),
  }),
);
log("+ çalışma alanı üyelikleri silindi");

/* 3) PDF dosyaları — DB silmesinden ÖNCE: yarıda kalırsa yeniden koşu
      storage_path'leri hâlâ görebilsin. */
const paths = [...storagePaths];
for (let i = 0; i < paths.length; i += 100) {
  await mustOk(
    "Storage silme",
    call(`/storage/v1/object/${BUCKET}`, {
      method: "DELETE",
      headers: serviceHeaders(),
      body: JSON.stringify({ prefixes: paths.slice(i, i + 100) }),
    }),
  );
}
log(`+ ${paths.length} PDF dosyası silindi`);

/* 4) Sözleşmeler ------------------------------------------------------------- */
if (wsIds.length) {
  await mustOk(
    "Sözleşme silme",
    call(`/rest/v1/contracts?workspace_id=${wsFilter}`, {
      method: "DELETE",
      headers: serviceHeaders({ Prefer: "return=minimal" }),
    }),
  );
  log(`+ ${contracts.length} sözleşme silindi (alt kayıtlar cascade)`);

  /* 5) Çalışma alanı adı (kişisel alanın adı kullanıcının adıdır). */
  await mustOk(
    "Çalışma alanı adı",
    call(`/rest/v1/workspaces?owner_id=eq.${userId}`, {
      method: "PATCH",
      headers: serviceHeaders({ Prefer: "return=minimal" }),
      body: JSON.stringify({ name: PLACEHOLDER_NAME }),
    }),
  );
  log("+ çalışma alanı adları anonimleştirildi");
}

/* 6) Soft-delete: parola, oturumlar ve user_metadata silinir, e-posta ve
      kimlikler takma adlanır. Hard delete RESTRICT FK'a takılır — kullanılmaz. */
if (!alreadyDeleted) {
  await mustOk(
    "Soft-delete",
    call(`/auth/v1/admin/users/${userId}`, {
      method: "DELETE",
      headers: serviceHeaders(),
      body: JSON.stringify({ should_soft_delete: true }),
    }),
  );
  log("+ auth kullanıcısı soft-delete edildi, oturumlar kapatıldı");
}

/* 7) E-postaların üzerine yazılması, profil adı ve kapatma kaydı. Kayıtta ad
      ve e-posta YOK; e-posta ile uuid'yi yalnızca destek kutusundaki talep
      yazışması bağlar (docs/account-closure.md). */
const detail = {
  requested_at: args["requested-at"],
  terms_accepted_at: termsAt,
  privacy_accepted_at: privacyAt,
  deleted: {
    contracts: contracts.length,
    pdf_files: storagePaths.size,
    share_links: shares,
    memberships: memberships.length,
  },
  renamed_workspaces: workspaces.length,
  kept: {
    payments,
    consents,
    activity,
    right_purchases: rightPurchases.length,
    unused_rights: unusedRights,
    subscriptions: subscriptions.length,
  },
};
await mustOk(
  "Kapatma kaydı",
  call("/rest/v1/rpc/record_account_closure", {
    method: "POST",
    headers: serviceHeaders(),
    body: JSON.stringify({ p_user: userId, p_detail: detail }),
  }),
);
log("+ e-postalar ve profil adı silindi, kapatma kaydı yazıldı");

/* 8) Doğrulama --------------------------------------------------------------- */
const checks = [];
const profile = (await restGet(`/rest/v1/profiles?id=eq.${userId}&select=full_name,email`))[0];
checks.push(["profil adı", profile?.full_name === PLACEHOLDER_NAME]);
checks.push(["profil e-postası", profile?.email === closedEmail(userId)]);
if (wsIds.length) {
  const left = await restGet(`/rest/v1/contracts?workspace_id=${wsFilter}&select=id`);
  checks.push(["sözleşme kalmadı", left.length === 0]);
  const names = await restGet(`/rest/v1/workspaces?owner_id=eq.${userId}&select=name`);
  checks.push(["çalışma alanı adları", names.every((w) => w.name === PLACEHOLDER_NAME)]);
  let remaining = 0;
  for (const id of wsIds) remaining += (await listStorage(`${id}/`)).length;
  checks.push(["Storage boş", remaining === 0]);
}
const memberLeft = await restGet(`/rest/v1/workspace_members?user_id=eq.${userId}&select=user_id`);
checks.push(["üyelik kalmadı", memberLeft.length === 0]);
const after = await getUser(userId);
checks.push(["auth e-postası silindi", after?.email === closedEmail(userId)]);
checks.push(["user_metadata boş", Object.values(after?.user_metadata ?? {}).every((v) => v === null)]);
const closure = (await restGet(
  `/rest/v1/admin_audit_log?action=eq.account_closure&resource_id=eq.${userId}&select=detail`,
))[0];
checks.push(["kapatma kaydı", Boolean(closure)]);
/* Onaydan önce açılmış (zaman damgası hiç olmayan) bir hesapta kayıt null taşır. */
checks.push([
  "kayıtta onay zamanları",
  (!termsAt || closure?.detail?.terms_accepted_at === termsAt) &&
    (!privacyAt || closure?.detail?.privacy_accepted_at === privacyAt),
]);

log("");
for (const [name, ok] of checks) log(`${ok ? "OK  " : "HATA"} ${name}`);
const allOk = checks.every(([, ok]) => ok);

const record = [
  "SözleşmeAI — hesap kapatma kaydı (KVKK m. 13)",
  `Tarih            : ${new Date().toISOString()}`,
  `Kullanıcı (uuid) : ${userId}`,
  `Talep tarihi     : ${args["requested-at"]}`,
  `Silinen          : ${contracts.length} sözleşme, ${paths.length} PDF, ${shares} paylaşım bağlantısı, ${memberships.length} üyelik`,
  `Silinen değerler : profil adı ve e-postası, ${workspaces.length} çalışma alanı adı, auth e-postası, parola, user_metadata`,
  `Saklanan         : ${payments} ödeme, ${consents} cayma onayı, ${activity} etkinlik kaydı, işlem ve kullanım kayıtları, kapatma kaydı`,
  `Doğrulama        : ${allOk ? "tamam" : "EKSİK — çıktıya bakın"}`,
];
if (args.out) {
  writeFileSync(args.out, record.join("\r\n") + "\r\n", "utf8");
  log(`Kayıt yazıldı: ${args.out}`);
}
if (!allOk) fail("Doğrulama eksik. Aynı komutu --user-id ile yeniden koşun.");
log("Hesap kapatıldı. Talep sahibine kayıtlı adresinden yanıt verin.");

/* --- yardımcılar --- */

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) {
      out[key] = "true";
    } else {
      out[key] = next;
      i += 1;
    }
  }
  return out;
}

/** Soft-delete e-postayı `base64(sha256(...))` ile değiştirir: '@' kalmaz. */
function isObfuscatedEmail(email) {
  return !email || !email.includes("@");
}

function serviceHeaders(extra = {}) {
  return {
    apikey: SERVICE_KEY,
    Authorization: `Bearer ${SERVICE_KEY}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

async function call(path, init) {
  const res = await fetch(`${SUPABASE_URL}${path}`, init);
  const text = await res.text();
  let body = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }
  return { res, body };
}

async function mustOk(step, pending) {
  const { res, body } = await pending;
  if (!res.ok) fail(`${step} başarısız (HTTP ${res.status}): ${describe(body)}. Aynı komutu --user-id ${userId} ile yeniden koşun.`);
  return body;
}

async function restGet(path) {
  const { res, body } = await call(path, { headers: serviceHeaders() });
  if (!res.ok) fail(`Sorgu başarısız (HTTP ${res.status}): ${describe(body)}`);
  return Array.isArray(body) ? body : [];
}

async function getUser(id) {
  const { res, body } = await call(`/auth/v1/admin/users/${id}`, { headers: serviceHeaders() });
  if (res.status === 404) return null;
  if (!res.ok) fail(`Kullanıcı okunamadı (HTTP ${res.status}): ${describe(body)}`);
  return body;
}

/** GoTrue admin listesi sayfalı; sayfaları gezip elde eşleştiriyoruz (create-admin.mjs). */
async function findUserByEmail(target) {
  const needle = target.toLowerCase();
  for (let page = 1; page <= 20; page += 1) {
    const { res, body } = await call(`/auth/v1/admin/users?page=${page}&per_page=200`, {
      headers: serviceHeaders(),
    });
    if (!res.ok) fail(`Kullanıcı listesi alınamadı (HTTP ${res.status}): ${describe(body)}`);
    const users = body?.users ?? [];
    const hit = users.find((u) => (u.email ?? "").toLowerCase() === needle);
    if (hit) return hit;
    if (users.length < 200) return null;
  }
  return null;
}

/** Storage listesi tek seviye döner; klasörler `id: null` gelir, içine inilir. */
async function listStorage(prefix) {
  const out = [];
  for (let offset = 0; ; offset += 1000) {
    const { res, body } = await call(`/storage/v1/object/list/${BUCKET}`, {
      method: "POST",
      headers: serviceHeaders(),
      body: JSON.stringify({ prefix, limit: 1000, offset }),
    });
    if (!res.ok) fail(`Storage listesi alınamadı (HTTP ${res.status}): ${describe(body)}`);
    const entries = Array.isArray(body) ? body : [];
    for (const entry of entries) {
      if (entry.id === null) out.push(...(await listStorage(`${prefix}${entry.name}/`)));
      else out.push(`${prefix}${entry.name}`);
    }
    if (entries.length < 1000) return out;
  }
}

async function ask(question) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return await rl.question(question);
  } finally {
    rl.close();
  }
}

function describe(body) {
  if (body === null) return "(boş yanıt)";
  if (typeof body === "string") return body;
  return body.msg ?? body.message ?? body.error_description ?? JSON.stringify(body);
}

function log(message) {
  console.log(message);
}

function fail(message) {
  console.error(`HATA: ${message}`);
  process.exit(1);
}

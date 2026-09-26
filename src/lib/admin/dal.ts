import "server-only";

import { cache } from "react";
import { getLocale } from "next-intl/server";

import { redirect } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { createClient } from "@/lib/supabase/server";
import { verifySession } from "@/lib/dal";
import { DbError } from "@/lib/db/errors";
import { logAppError } from "@/lib/dev/error-log";
import { CREEM_FEE, costUsdOf, netOfCreemFee, type TokenTotals } from "@/lib/billing/rates";
import { listCreemRevenueTransactions } from "@/lib/payments/creem/transactions";

/** Sayfa kapısı — admin olmayan kullanıcıyı sessizce dashboard'a döndürür
 * (design.md §9: "açık erişim değil, rol tabanlı yetki mesajları" — burada
 * mesaj bile göstermeden yönlendirmek, admin ekranlarının varlığını sızdırmaz). */
export const requirePlatformAdmin = cache(async () => {
  const { userId } = await verifySession();
  const supabase = await createClient();

  const { data } = await supabase
    .from("platform_admins")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (!data) {
    redirect({ href: "/dashboard", locale: (await getLocale()) as AppLocale });
  }

  return { userId };
});

/** Yönlendirmeyen hali — normal dashboard'da "Admin paneli" bağlantısını
 * koşullu göstermek için (bkz. settings/page.tsx). */
export const isPlatformAdmin = cache(async () => {
  const { userId } = await verifySession();
  const supabase = await createClient();

  const { data } = await supabase
    .from("platform_admins")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();

  return !!data;
});

/**
 * Kullanıcı listesi + kişisel çalışma alanının kredi bakiyesi.
 *
 * İki sorgu, çünkü PostgREST `profiles` -> `workspaces` embed'i YAPAMAZ:
 * `workspaces.owner_id` FK'si `auth.users`'a bakar, `profiles`'a değil.
 * Eşleme `owner_id` üzerinden JS'te yapılıyor.
 *
 * `balance` NULL OLABİLİR ve tek anlamı "uygulanamaz": satır, sayfaya BAKAN
 * platform yöneticisinin kendisi. Ondan ücret alınmıyor (bkz.
 * `src/lib/credits/billing-exempt.ts`), dolayısıyla bakiyesi bir sınır değil
 * ve operatör listesinde bir sayı olarak basılması yanıltıcı olurdu. Kişisel
 * çalışma alanı olmayan bir profil eskisi gibi `0` döner — yani null ile 0
 * karışmaz.
 *
 * ⚠️ BU YALNIZCA *BAKAN* ADMİNİ GİZLER, "her platform yöneticisini" değil.
 * `platform_admins` üzerindeki RLS politikası `platform_admins_select_self`
 * (`20260907190000_platform_admin_and_audit_log.sql:21`) bir kullanıcının
 * yalnızca KENDİ satırını okumasına izin veriyor, yani uygulama admin
 * listesini hiç göremiyor. İkinci bir platform yöneticisi eklenirse onun
 * bakiyesi bu listede sayı olarak görünür; bunu kapatmak bir migration ister
 * (ya yeni bir policy ya da `private.` altında SECURITY DEFINER bir yardımcı).
 * Bugün tek admin hesabı olduğu için ikisi aynı sonucu veriyor.
 *
 * `personalWorkspaceId` BİLEREK GERİ GELMEDİ: tek tüketicisi 2026-09-19'da
 * kaldırılan kredi ekleme diyaloguydu.
 */
export const getAdminUsers = cache(async () => {
  const { userId } = await requirePlatformAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, locale, created_at")
    .order("created_at", { ascending: false });

  if (error) throw new DbError("admin/dal:getAdminUsers", error);

  const { data: personal, error: personalError } = await supabase
    .from("workspaces")
    .select("owner_id, workspace_credits(balance)")
    .eq("is_personal", true);

  if (personalError) throw new DbError("admin/dal:getAdminUsers:workspaces", personalError);

  const balanceByOwner = new Map(
    (personal ?? []).map((w) => [w.owner_id, w.workspace_credits?.balance ?? 0]),
  );

  return (data ?? []).map((u) => ({
    id: u.id,
    email: u.email,
    fullName: u.full_name,
    locale: u.locale,
    createdAt: u.created_at,
    balance: u.id === userId ? null : (balanceByOwner.get(u.id) ?? 0),
  }));
});

export const getAdminWorkspaces = cache(async () => {
  const { userId } = await requirePlatformAdmin();
  const supabase = await createClient();

  /* `created_at` yalnızca SIRALAMA için: PostgREST seçilmemiş bir sütuna göre
     sıralayabilir, o yüzden select'te yeri yok. Üyelik embed'i de kaldırıldı —
     tek tüketicisi silinen /admin/workspaces ekranıydı ve platform genelindeki
     her üyelik için bir satır çekiyordu. */
  const { data, error } = await supabase
    .from("workspaces")
    .select("id, name, owner_id, is_personal, workspace_credits(balance)")
    .order("created_at", { ascending: false });

  if (error) throw new DbError("admin/dal:getAdminWorkspaces", error);

  /* OPERATÖRÜN KENDİ KİŞİSEL ALANI LİSTEDE YOK. Bu listeler müşteri ölçüyor:
     "kimin kaç kredisi var", "kimin kredisi bitti". Platform yöneticisinden
     ücret alınmıyor (bkz. src/lib/credits/billing-exempt.ts), yani onun
     bakiyesi ne bir sınır ne de bir gelir — müşteri bakiyelerinin yanında bir
     sayı olarak durması iki farklı anlamı tek kolona koyardı.

     Yalnızca KİŞİSEL alan süzülür: admin'in sahibi olduğu bir ekip çalışma
     alanı varsa onun kredisi gerçektir ve listede kalır.

     ⚠️ Süzme yalnızca SAYFAYA BAKAN admini kapsar, "her platform yöneticisini"
     değil. `platform_admins` üzerindeki `platform_admins_select_self`
     politikası (20260907190000_platform_admin_and_audit_log.sql:21) bir
     kullanıcıya yalnızca KENDİ satırını okutuyor, yani uygulama admin
     listesini hiç göremiyor. İkinci bir platform yöneticisi eklenirse onun
     alanı bu listelerde görünür; kapatmak migration ister. */
  const rows = (data ?? []).filter((w) => !(w.is_personal && w.owner_id === userId));

  /* Kişisel workspace'in `name` alanı kimseyi tanımlamaz; sahibi ayrıca
     çözülür — bkz. src/lib/admin/workspace-label.ts. Embed edilemiyor:
     `owner_id` FK'si `auth.users`'a bakıyor, `profiles`'a değil. */
  const owners = await profileNames(supabase, rows.map((w) => w.owner_id));

  return rows.map((w) => ({
    id: w.id,
    name: w.name,
    isPersonal: w.is_personal,
    ownerLabel: owners.get(w.owner_id) ?? null,
    balance: w.workspace_credits?.balance ?? 0,
  }));
});

/**
 * Doğrudan tablo sayımı YERİNE bir RPC kullanılır: contract_versions ve
 * contract_messages'ta admin için genel bir SELECT politikası BİLEREK yok
 * (design.md §9 — "belge içerikleri için açık erişim değil"). Düz bir
 * count(head:true) admin'in yalnızca KENDİ workspace'lerini sayar, platform
 * genelini sessizce eksik gösterirdi. admin_usage_stats() yalnızca SAYI
 * döndürür, hiçbir satır/metin sızdırmaz.
 */
export const getAdminUsageStats = cache(async () => {
  await requirePlatformAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("admin_usage_stats");
  if (error) throw new DbError("admin/dal:getAdminUsageStats", error);
  const row = data?.[0];

  return {
    totalUsers: row?.total_users ?? 0,
    totalWorkspaces: row?.total_workspaces ?? 0,
    totalContracts: row?.total_contracts ?? 0,
    totalVersions: row?.total_versions ?? 0,
    totalMessages: row?.total_messages ?? 0,
    creditsConsumed: row?.credits_consumed ?? 0,
  };
});

/**
 * Aktör/çalışma alanı adlarını JS'te eşlemek için ortak yardımcılar.
 *
 * PostgREST embed'i burada ÇALIŞMAZ: `credit_ledger.actor_id` ve
 * `admin_audit_log.actor_id` append-only kuralı gereği FK'siz düz uuid
 * (20260908110000 — silinen bir profil geçmiş bir defter satırını yeniden
 * yazmasın diye), `contracts.created_by` ise `auth.users`'a bakar,
 * `profiles`'a değil. Üçünde de embed sözdizimi hata verir; çözüm ayrı
 * sorgu + Map — getAdminUsers'daki kalıbın aynısı.
 */
type AdminClient = Awaited<ReturnType<typeof createClient>>;

/**
 * `in.(…)` listesi PostgREST'te GET sorgu DİZESİNE gömülür — uuid başına ~37
 * bayt. İki sınır var ve ikisi de habersiz vurur: liste Kong/nginx'in istek
 * satırı tamponunu aşınca 414 döner (sayfayı komple düşüren bir DbError),
 * ondan ÖNCE de `db-max-rows` (Supabase varsayılanı 1000) sonucu sessizce
 * KIRPAR. Kırpılan bir `profiles` sonucu hata vermez, yalnızca sahibi
 * çözülemez gösterir ve workspaceLabel genel "Kişisel" etiketine düşer (bkz.
 * workspace-label.ts) — yani admin, kredinin kime gittiğini görmeden onaylar.
 *
 * Bu yüzden sınır çağıranda değil BURADA: hiçbir çağıran girdi boyutunu
 * sınırlamıyor (getAdminWorkspaces bütün workspace'leri, getAdminContracts
 * bütün sözleşmeleri limitsiz çeker). 100'lük parça ~3,7 kB'lık bir sorgu
 * dizesi demek ve her parça satır sınırının çok altında kalır.
 */
const IN_CHUNK_SIZE = 100;

function chunked<T>(items: T[], size = IN_CHUNK_SIZE): T[][] {
  if (items.length <= size) return items.length === 0 ? [] : [items];
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

async function profileNames(supabase: AdminClient, ids: (string | null)[]) {
  const unique = [...new Set(ids.filter((id): id is string => !!id))];
  if (unique.length === 0) return new Map<string, string>();

  const pages = await Promise.all(
    chunked(unique).map(async (chunk) => {
      const { data, error } = await supabase.from("profiles").select("id, full_name, email").in("id", chunk);
      if (error) throw new DbError("admin/dal:profileNames", error);
      return data ?? [];
    }),
  );

  return new Map(pages.flat().map((p) => [p.id, p.full_name || p.email] as const));
}

type WorkspaceLabel = { name: string; isPersonal: boolean; ownerLabel: string | null };
type WorkspaceRow = { id: string; name: string; owner_id: string; is_personal: boolean };

/**
 * Getirme ile etiketleme BİLEREK ayrı iki parça.
 *
 * Tek fonksiyonken sahip adlarını kendi içinde çözüyordu; çağıranları ise
 * `created_by` / `actor_id` için zaten ayrı bir profileNames çalıştırıyordu.
 * Yani her ekran `profiles`'a İKİ istek atıyor ve içteki dıştakiyle
 * örtüşemiyordu. Ayrıldıklarında çağıran, iki id kümesinin BİRLEŞİMİ üzerinde
 * tek bir profileNames çağırabiliyor — toWorkspaceLabels saf olduğu için (ağ
 * yok) sonuç aynı, istek bir eksik. Aynı disiplin için bkz.
 * src/lib/admin/workspace-label.ts: IO ve i18n dışarıda.
 */
async function workspaceRows(supabase: AdminClient, ids: string[]): Promise<WorkspaceRow[]> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return [];

  const pages = await Promise.all(
    chunked(unique).map(async (chunk) => {
      const { data, error } = await supabase
        .from("workspaces")
        .select("id, name, owner_id, is_personal")
        .in("id", chunk);
      if (error) throw new DbError("admin/dal:workspaceRows", error);
      return data ?? [];
    }),
  );
  return pages.flat();
}

/* getAdminWorkspaces ile aynı gerekçe: kişisel workspace sahibinin adıyla
   yazılır, `name` ("Kişisel") ile değil. */
function toWorkspaceLabels(rows: WorkspaceRow[], owners: Map<string, string>) {
  return new Map<string, WorkspaceLabel>(
    rows.map(
      (w) =>
        [
          w.id,
          { name: w.name, isPersonal: w.is_personal, ownerLabel: owners.get(w.owner_id) ?? null },
        ] as const,
    ),
  );
}

/**
 * Platform geneli sözleşme listesi — yalnızca ÜST VERİ.
 *
 * `contracts` admin'e RLS ile açık (20260907190000:75), ama `contract_versions`
 * ve `contract_messages` BİLEREK kapalı (design.md §9 "belge içerikleri için
 * açık erişim değil"). Bu yüzden çağıran ekran satırları `/contracts/[id]`'ye
 * BAĞLAMAMALI: o sayfa admin için sözleşmeyi bulur ama sürümleri ve rolü
 * bulamaz, yani boş/bozuk bir ekran açılır.
 */
export const getAdminContracts = cache(async () => {
  await requirePlatformAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("contracts")
    .select("id, title, contract_type, status, archived_at, updated_at, workspace_id, created_by")
    .order("updated_at", { ascending: false });

  if (error) throw new DbError("admin/dal:getAdminContracts", error);
  const rows = data ?? [];

  /* Tek `profiles` sorgusu: sözleşme sahipleri + workspace sahipleri aynı
     birleşimden çözülür (gerekçe için bkz. workspaceRows). profileNames girdiyi
     zaten tekilleştirdiği için ortak id'ler kendiliğinden birleşir. */
  const wsRows = await workspaceRows(supabase, rows.map((r) => r.workspace_id));
  const names = await profileNames(supabase, [
    ...rows.map((r) => r.created_by),
    ...wsRows.map((w) => w.owner_id),
  ]);
  const workspaces = toWorkspaceLabels(wsRows, names);

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    contractType: row.contract_type,
    status: row.status,
    isArchived: row.archived_at !== null,
    updatedAt: row.updated_at,
    ownerName: row.created_by ? (names.get(row.created_by) ?? null) : null,
    workspace: workspaces.get(row.workspace_id) ?? null,
  }));
});

/**
 * Platform geneli kredi defteri. `credit_ledger` de admin'e RLS ile açık
 * (20260907190000:72) ama bugüne dek hiçbir ekran okumuyordu — admin yalnızca
 * admin_usage_stats()'ın topladığı TEK sayıyı görebiliyordu.
 *
 * `idempotency_key` bilerek seçilmez: operasyonel bir değeri yok.
 */
export const getAdminCreditLedger = cache(async (limit = 100) => {
  const { userId } = await requirePlatformAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("credit_ledger")
    .select("id, workspace_id, actor_id, entry_type, amount, reason, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new DbError("admin/dal:getAdminCreditLedger", error);
  const rows = data ?? [];

  /* getAdminContracts ile aynı şekilde tek `profiles` sorgusu — aktörler ve
     workspace sahipleri aynı birleşimden çözülür. */
  const wsRows = await workspaceRows(supabase, rows.map((r) => r.workspace_id));
  const names = await profileNames(supabase, [
    ...rows.map((r) => r.actor_id),
    ...wsRows.map((w) => w.owner_id),
  ]);
  const workspaces = toWorkspaceLabels(wsRows, names);

  /* getAdminWorkspaces ile aynı gerekçe: operatörün kendi kişisel alanının
     hareketleri bu deftere ait değil. `wsRows` zaten `owner_id` ve
     `is_personal` taşıdığı için ek sorgu gerekmiyor.

     İNCELİK: `limit` süzmeden ÖNCE, sorguda uygulanıyor. Yani liste "son
     ${limit} hareket" değil, "son ${limit} hareketin operatöre ait
     olmayanları". Tek operatör hesabıyla fark birkaç satır; hacim büyürse
     çözüm limiti sorgudan alıp süzmeden sonra uygulamak. */
  const ownWorkspaceIds = new Set(
    wsRows.filter((w) => w.is_personal && w.owner_id === userId).map((w) => w.id),
  );

  return rows
    .filter((row) => !ownWorkspaceIds.has(row.workspace_id))
    .map((row) => ({
      id: row.id,
      createdAt: row.created_at,
      entryType: row.entry_type,
      amount: row.amount,
      reason: row.reason,
      actorName: row.actor_id ? (names.get(row.actor_id) ?? null) : null,
      workspace: workspaces.get(row.workspace_id) ?? null,
    }));
});

/**
 * `detail` (jsonb) de seçilir: `admin_add_credits` oraya {amount} yazıyor ve
 * o sayı olmadan "kredi eklendi" satırı kaç kredi olduğunu söylemiyordu.
 *
 * `actorName` null dönebilir — `actor_id` FK'siz düz uuid olduğundan profili
 * silinmiş bir aktörün adı çözülemez; çağıran taraf kısaltılmış UUID'ye düşer.
 */
export const getAdminAuditLog = cache(async (limit = 50) => {
  await requirePlatformAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("admin_audit_log")
    .select("id, actor_id, action, resource_type, resource_id, detail, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new DbError("admin/dal:getAdminAuditLog", error);
  const rows = data ?? [];

  const actors = await profileNames(supabase, rows.map((r) => r.actor_id));

  return rows.map((row) => ({
    ...row,
    actorName: row.actor_id ? (actors.get(row.actor_id) ?? null) : null,
  }));
});

/** Finans grubunun bir penceresi. Para alanları USD; `null` = hesaplanamadı. */
export type FinanceWindow = {
  /** Vergi ve Creem kesintisi düşülmüş, bize kalan tutar. */
  netRevenue: number | null;
  /** Gelir sayılan ödeme adedi — tek ürün bir PDF olduğu için "satılan PDF". */
  sales: number | null;
  /** Tekil Creem müşterisi. */
  payingCustomers: number | null;
  apiCost: number | null;
  /** netRevenue − apiCost. */
  profit: number | null;
};

const DAY_MS = 24 * 60 * 60 * 1000;

function toTokenTotals(
  rows: { model: string; input_tokens: number; output_tokens: number; cached_input_tokens: number }[],
): Map<string, TokenTotals> {
  const byModel = new Map<string, TokenTotals>();
  for (const row of rows) {
    const acc = byModel.get(row.model) ?? { model: row.model, inputTokens: 0, outputTokens: 0, cachedInputTokens: 0 };
    acc.inputTokens += row.input_tokens;
    acc.outputTokens += row.output_tokens;
    acc.cachedInputTokens += row.cached_input_tokens;
    byModel.set(row.model, acc);
  }
  return byModel;
}

/**
 * Finansal genel bakış (2026-09-26) — son `windowDays` gün ve ondan önceki eşit
 * pencere, yan yana. 2026-09-19'da silinen gelir/gider şeridinin yerine gelen
 * şey; ondan iki farkı var: gelir TAHAKKUK değil Creem'in gerçek işlemleri
 * (`listCreemRevenueTransactions`), ve repoda satış fiyatı yok.
 *
 * Gider `admin_llm_usage_summary` üzerinden: RPC tek bir `p_since` alıyor, o
 * yüzden önceki pencere = (2×pencere toplamı) − (son pencere toplamı), model
 * bazında. Satırlar operasyon bazında geliyor, fiyatlama modele göre.
 *
 * Hiçbir parça FIRLATMAZ: Creem'e ulaşılamazsa gelir tarafı, RPC hata verirse
 * gider tarafı `null` olur ve kart bunu söyler. Bu sayfa panelin iniş sayfası;
 * dış bir servisin hıçkırığı paneli kilitlememeli.
 */
export const getAdminFinancials = cache(async (windowDays = 30) => {
  await requirePlatformAdmin();
  const supabase = await createClient();

  const now = Date.now();
  const currentStart = new Date(now - windowDays * DAY_MS);
  const previousStart = new Date(now - 2 * windowDays * DAY_MS);

  const [transactions, usageBoth, usageCurrent] = await Promise.all([
    listCreemRevenueTransactions(previousStart),
    supabase.rpc("admin_llm_usage_summary", { p_since: previousStart.toISOString() }),
    supabase.rpc("admin_llm_usage_summary", { p_since: currentStart.toISOString() }),
  ]);

  /* ---- Gider ---- */
  let apiCostCurrent: number | null = null;
  let apiCostPrevious: number | null = null;
  if (usageBoth.error || usageCurrent.error) {
    logAppError("admin/dal:getAdminFinancials:usage", usageBoth.error ?? usageCurrent.error);
  } else {
    const both = toTokenTotals(usageBoth.data ?? []);
    const current = toTokenTotals(usageCurrent.data ?? []);
    const previous = [...both.values()].map((row) => {
      const cur = current.get(row.model);
      return {
        model: row.model,
        inputTokens: row.inputTokens - (cur?.inputTokens ?? 0),
        outputTokens: row.outputTokens - (cur?.outputTokens ?? 0),
        cachedInputTokens: row.cachedInputTokens - (cur?.cachedInputTokens ?? 0),
      };
    });
    apiCostCurrent = costUsdOf([...current.values()]);
    apiCostPrevious = costUsdOf(previous);
  }

  /* ---- Gelir ---- */
  const dailyRevenue: number[] = Array.from({ length: windowDays }, () => 0);

  function revenueOf(from: Date, to: Date | null, fillDaily: boolean) {
    if (transactions === null) return { net: null, sales: null, customers: null };
    const inWindow = transactions.filter((tx) => tx.createdAt >= from && (to === null || tx.createdAt < to));
    let netCents = 0;
    for (const tx of inWindow) {
      const net = netOfCreemFee(tx.paidCents, tx.taxCents, tx.currency);
      /* USD dışı tek bir işlem bile toplamı anlamsız kılar (kur tahmini
         yapılmıyor) — o pencerenin geliri "hesaplanamadı" olur. */
      if (net === null) return { net: null, sales: inWindow.length, customers: null };
      netCents += net;
      if (fillDaily) {
        const day = Math.min(windowDays - 1, Math.floor((tx.createdAt.getTime() - from.getTime()) / DAY_MS));
        dailyRevenue[day] += net / 100;
      }
    }
    const customers = new Set(inWindow.map((tx) => tx.customer ?? tx.id)).size;
    return { net: netCents / 100, sales: inWindow.length, customers };
  }

  const revCurrent = revenueOf(currentStart, null, true);
  const revPrevious = revenueOf(previousStart, currentStart, false);

  const window = (
    rev: { net: number | null; sales: number | null; customers: number | null },
    apiCost: number | null,
  ): FinanceWindow => ({
    netRevenue: rev.net,
    sales: rev.sales,
    payingCustomers: rev.customers,
    apiCost,
    profit: rev.net === null || apiCost === null ? null : rev.net - apiCost,
  });

  return {
    windowDays,
    currency: CREEM_FEE.currency,
    current: window(revCurrent, apiCostCurrent),
    previous: window(revPrevious, apiCostPrevious),
    /** Son pencerenin günlük net geliri, eskiden yeniye. Creem yoksa boş. */
    dailyRevenue: transactions === null ? [] : dailyRevenue,
  };
});

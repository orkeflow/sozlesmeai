import "server-only";

import { cache } from "react";
import { getLocale } from "next-intl/server";

import { redirect } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { createClient } from "@/lib/supabase/server";
import { verifySession } from "@/lib/dal";
import { DbError } from "@/lib/db/errors";
import { OPERATION_LIST_PRICE_USD, costUsdOf, type TokenTotals } from "@/lib/billing/rates";
import type { Database } from "@/lib/supabase/types";

type ContractStatus = Database["public"]["Enums"]["contract_status"];

/** Durum dağılımının hem SAYIM hem RENDER listesi — iki kopya olmasın diye
 *  burada. Dağılımda HER durum gösterilir, sayısı 0 olan da: "error 0" bilgi,
 *  eksik satır belirsizlik. Sıra belge yaşam döngüsünü izler. `satisfies`
 *  yazılan değerlerin geçerli olduğunu doğrular, listenin TAM olduğunu değil. */
export const CONTRACT_STATUSES = ["draft", "review", "ready", "shared", "error"] as const satisfies
  readonly ContractStatus[];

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
 * Kullanıcı listesi + kişisel workspace'inin kredi bakiyesi.
 *
 * İki sorgu, çünkü PostgREST `profiles` -> `workspaces` embed'i YAPAMAZ:
 * `workspaces.owner_id` FK'si `auth.users`'a bakar, `profiles`'a değil.
 * Eşleme `owner_id` üzerinden JS'te yapılıyor.
 *
 * `personalWorkspaceId` bilerek nullable: kredi workspace'te tutulduğu için
 * kişisel workspace'i olmayan bir profil satırı (veri kayması) kredilenemez —
 * çağıran taraf düğmeyi gizler, sayfa çökmez.
 */
export const getAdminUsers = cache(async () => {
  await requirePlatformAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, locale, created_at")
    .order("created_at", { ascending: false });

  if (error) throw new DbError("admin/dal:getAdminUsers", error);

  const { data: personal, error: personalError } = await supabase
    .from("workspaces")
    .select("id, owner_id, workspace_credits(balance)")
    .eq("is_personal", true);

  if (personalError) throw new DbError("admin/dal:getAdminUsers:workspaces", personalError);

  const byOwner = new Map(
    (personal ?? []).map((w) => [w.owner_id, { id: w.id, balance: w.workspace_credits?.balance ?? 0 }]),
  );

  return (data ?? []).map((u) => {
    const workspace = byOwner.get(u.id);
    return {
      id: u.id,
      email: u.email,
      fullName: u.full_name,
      locale: u.locale,
      createdAt: u.created_at,
      personalWorkspaceId: workspace?.id ?? null,
      balance: workspace?.balance ?? 0,
    };
  });
});

export const getAdminWorkspaces = cache(async () => {
  await requirePlatformAdmin();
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
  const rows = data ?? [];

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
 * Sözleşme durum dağılımı — durum başına bir EXACT HEAD-COUNT.
 *
 * Önceden bütün `contracts` satırları çekilip JS'te sayılıyordu. O ödün "ara
 * sıra açılan bir ekran" varsayımıyla verilmişti; 2026-09-13'te dağılım admin
 * panelinin İNİŞ sayfasına taşındı, yani her admin girişinde tam tablo
 * taranıyordu. Asıl sorun maliyet değil TUTARSIZLIK: satır limiti devreye
 * girdiğinde dağılım, aynı ekranda iki satır yukarıda duran totalContracts'tan
 * küçük çıkardı — o sayı admin_usage_stats() içinde SECURITY DEFINER bir
 * count(*)'tan geliyor — ve hangi sayının yanlış olduğunu hiçbir şey
 * söylemezdi. `head: true` ile SIFIR satır taşınır, yalnızca Content-Range
 * sayacı döner; sayım platform geneli, çünkü contracts_select politikası
 * "... or private.is_platform_admin()" içeriyor.
 *
 * KALAN UYARI: toplam SECURITY DEFINER yolundan, dağılım RLS yolundan geliyor.
 * Bugün aynı sonucu veriyorlar ama kaynak hâlâ iki tane; tek kaynağa indirmek
 * admin_usage_stats()'a bir `status_counts jsonb` eklemek demek — migration
 * gerektirdiği için bilerek ertelendi.
 */
export const getAdminContractStatusCounts = cache(async () => {
  await requirePlatformAdmin();
  const supabase = await createClient();

  const results = await Promise.all(
    CONTRACT_STATUSES.map(async (status) => {
      const { count, error } = await supabase
        .from("contracts")
        .select("id", { count: "exact", head: true })
        .eq("status", status);
      if (error) throw new DbError("admin/dal:getAdminContractStatusCounts", error);
      return [status, count ?? 0] as const;
    }),
  );

  return new Map<ContractStatus, number>(results);
});

/**
 * Platform geneli kredi defteri. `credit_ledger` de admin'e RLS ile açık
 * (20260907190000:72) ama bugüne dek hiçbir ekran okumuyordu — admin yalnızca
 * admin_usage_stats()'ın topladığı TEK sayıyı görebiliyordu.
 *
 * `idempotency_key` bilerek seçilmez: operasyonel bir değeri yok.
 */
export const getAdminCreditLedger = cache(async (limit = 100) => {
  await requirePlatformAdmin();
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

  return rows.map((row) => ({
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

/**
 * Gelir / API gideri / net — yönetim panelindeki KPI şeridi.
 *
 * GELİR BURADA TAHSİLAT DEĞİL. Ödeme sağlayıcısı yok (bkz. CLAUDE.md "Açık
 * maddeler"); krediler `admin_add_credits` ile bedelsiz veriliyor. Bu rakam
 * TÜKETİLEN hizmetten türetilen *tahakkuk eden hizmet bedeli*. Arayüz bunu
 * açıkça böyle etiketler — arkasında para olmayan bir sayıyı "gelir" diye
 * göstermek yanlış kesinlik olurdu.
 *
 * 2026-09-15'ten beri "kredi × tek fiyat" DEĞİL, defter satırı başına LİSTE
 * FİYATI (`OPERATION_LIST_PRICE_USD`). İki katmanlı fiyatta o çarpım geçersiz:
 * bir AI sözleşmesi 10 kredi/$9.99, bir şablon sözleşmesi 3 kredi/$2.99 ve
 * `creditsConsumed` hangi satırın hangisinden geldiğini kaybediyor.
 *
 * Para birimi TL'den USD'ye geçti; `USD_TRY_RATE` çarpanı tamamen kalktı
 * (gider zaten USD'ydi).
 *
 * BİLİNEN SAPMA: iadeler düşülmüyor. Yalnızca `consume` satırları toplanıyor,
 * yani iade edilmiş bir PDF hâlâ gelir sayılıyor. ₺149 döneminde küçük bir
 * sapmaydı; $9.99'da oran aynı ama mutlak tutar 10 kat. Doğru düzeltme iade
 * satırının `contract_id`'sinden özgün consume reason'ını bulmayı gerektiriyor
 * (ikinci bir sorgu) — gerçek trafik oluşana kadar ertelendi ve karttaki not
 * bunu söylüyor. CLAUDE.md "Açık maddeler"de kayıtlı.
 *
 * `costUsd` null olabilir: pencerede `MODEL_RATES`'te
 * (src/lib/billing/rates.ts) karşılığı olmayan bir model varsa maliyet
 * UYDURULMAZ — kısmi bir toplam raporu olduğundan kârlı gösterirdi (bkz.
 * costUsdOf). Tek tetikleyici "yeni bir modele geçilip fiyatı buraya
 * yazılmamış". Token sayıları her durumda gerçektir.
 */
export const getAdminFinancials = cache(async (windowDays = 30) => {
  await requirePlatformAdmin();
  const supabase = await createClient();

  const since = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000).toISOString();

  // Tüketilen kredi: getCreditsSpent (src/lib/dal.ts) ile aynı mantık, ama
  // workspace filtresi olmadan. Satır sayısı = üretilen PDF sayısı, yani
  // toplamayı JS'te yapmak burada güvenli.
  //
  // `reason` de seçiliyor: iki katmanlı fiyattan beri gelir satır satır, o
  // satırın liste fiyatından hesaplanıyor (yukarıdaki nota bkz.).
  const consumedPromise = supabase
    .from("credit_ledger")
    .select("amount, reason")
    .eq("entry_type", "consume")
    .gte("created_at", since);

  const usagePromise = supabase.rpc("admin_llm_usage_summary", { p_since: since });

  /**
   * Görüşme hunisi (spec §29). Kaynak `credit_ledger`, `llm_usage` DEĞİL —
   * `contract_operation_quota` için yazılan gerekçenin aynısı: telemetri,
   * sağlayıcı usage döndürmediğinde HİÇBİR ŞEY yazmıyor, yani eksik sayardı.
   * Defterde ise her başarılı çalıştırmanın tam bir satırı var.
   *
   * Tek sorgu + JS'te gruplama: pencere 30 gün ve yalnızca iki kolon
   * seçiliyor; `creditsConsumed`ın hemen yukarıda aynı şeyi yapmasıyla aynı
   * gerekçe. Satır sayısı buradaki kadarken SQL tarafında bir RPC açmak
   * ölçüsüz olurdu — ama büyürse yeri orası.
   */
  const funnelPromise = supabase
    .from("credit_ledger")
    .select("contract_id, reason")
    .eq("entry_type", "consume")
    .in("reason", ["interview_turn", "draft_generate"])
    .gte("created_at", since);

  const [
    { data: consumed, error: consumedError },
    { data: usage, error: usageError },
    { data: funnelRows, error: funnelError },
  ] = await Promise.all([consumedPromise, usagePromise, funnelPromise]);

  if (consumedError) throw new DbError("admin/dal:getAdminFinancials:credits", consumedError);
  if (usageError) throw new DbError("admin/dal:getAdminFinancials:usage", usageError);
  if (funnelError) throw new DbError("admin/dal:getAdminFinancials:funnel", funnelError);

  const creditsConsumed = (consumed ?? []).reduce((sum, row) => sum + Math.abs(row.amount), 0);

  const totals: TokenTotals[] = (usage ?? []).map((row) => ({
    provider: row.provider,
    model: row.model,
    operation: row.operation,
    calls: Number(row.calls),
    inputTokens: Number(row.input_tokens),
    outputTokens: Number(row.output_tokens),
    cachedInputTokens: Number(row.cached_input_tokens),
  }));

  /**
   * "Başlamış görüşme" = en az bir tur harcamış sözleşme.
   * "Taslağa ulaşmış" = aynı sözleşmede ayrıca bir `draft_generate` satırı var.
   *
   * Kesişim şart: `draft_generate` görüşmeden GELMEYEN taslakları da sayıyor
   * (sohbet yolunda ilk `upsert_sections` de version_no = 1 yazıyor), o yüzden
   * ham `draft_generate` sayısı bu huninin paydası olamaz.
   */
  const turnsByContract = new Map<string, number>();
  const draftedContracts = new Set<string>();
  for (const row of funnelRows ?? []) {
    if (!row.contract_id) continue;
    if (row.reason === "interview_turn") {
      turnsByContract.set(row.contract_id, (turnsByContract.get(row.contract_id) ?? 0) + 1);
    } else {
      draftedContracts.add(row.contract_id);
    }
  }
  const startedIds = [...turnsByContract.keys()];
  const completedIds = startedIds.filter((id) => draftedContracts.has(id));
  const questionsOnCompleted = completedIds.reduce((sum, id) => sum + (turnsByContract.get(id) ?? 0), 0);

  const interviewFunnel = {
    started: startedIds.length,
    completed: completedIds.length,
    /**
     * Terk edilen görüşme oranı — fiyatın EN DUYARLI olduğu girdi: kredi
     * PDF'te düştüğü için yarıda bırakılan her görüşme saf zarar
     * (CLAUDE.md "Ücretlendirme modeli", başabaş dönüşüm hesabı).
     * Hiç görüşme yoksa `null`; 0/0'ı %0 diye göstermek yanlış olurdu.
     */
    abandonRate: startedIds.length === 0 ? null : 1 - completedIds.length / startedIds.length,
    /** Spec §29'un ana KPI'ı: tamamlanan sözleşme başına ortalama tur. Hedef < 8. */
    avgTurns: completedIds.length === 0 ? null : questionsOnCompleted / completedIds.length,
  };

  /**
   * Satır satır liste fiyatı. `OPERATION_LIST_PRICE_USD`te karşılığı olmayan
   * reason ATLANIR — ücretsiz izler (amount = 0 olan draft_generate,
   * interview_turn, risk_check…) buraya düşer ve gelire katılmamaları doğru.
   *
   * `revenueByReason` kaç AI / kaç şablon sözleşmesi olduğunu taşıyor; şu an
   * yalnızca hata ayıklama ve ileride kart notuna kırılım koymak için.
   */
  let revenueUsd = 0;
  const revenueByReason: Record<string, number> = {};
  for (const row of consumed ?? []) {
    const price = OPERATION_LIST_PRICE_USD[row.reason];
    if (price === undefined) continue;
    revenueUsd += price;
    revenueByReason[row.reason] = (revenueByReason[row.reason] ?? 0) + 1;
  }

  const costUsd = costUsdOf(totals);

  const calls = totals.reduce((sum, t) => sum + t.calls, 0);
  const tokens = totals.reduce((sum, t) => sum + t.inputTokens + t.outputTokens + t.cachedInputTokens, 0);

  return {
    windowDays,
    creditsConsumed,
    revenueUsd,
    /** İşlem kırılımı: kaç AI sözleşmesi, kaç şablon sözleşmesi. */
    revenueByReason,
    costUsd,
    netUsd: costUsd === null ? null : revenueUsd - costUsd,
    calls,
    tokens,
    /** Sağlayıcı+model+işlem kırılımı — hangi yolun ne kadar tuttuğu. */
    totals,
    interviewFunnel,
    /** Hiç ölçüm yoksa arayüz "$0" değil, "ölçüm bu tarihten başlıyor" gösterir. */
    hasData: creditsConsumed > 0 || calls > 0,
    /** Pencerede MODEL_RATES'te olmayan bir model var — maliyet ve net hesaplanamıyor. */
    ratesMissing: costUsd === null,
  };
});

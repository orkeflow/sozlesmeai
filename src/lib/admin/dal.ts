import "server-only";

import { cache } from "react";
import { getLocale } from "next-intl/server";

import { redirect } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { createClient } from "@/lib/supabase/server";
import { verifySession } from "@/lib/dal";
import { DbError } from "@/lib/db/errors";
import { logAppError } from "@/lib/dev/error-log";
import { COST_CURRENCY, costUsdOf, type TokenTotals } from "@/lib/billing/rates";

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
    redirect({ href: "/contracts/new", locale: (await getLocale()) as AppLocale });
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

/** Kullanıcı listesi. */
export const getAdminUsers = cache(async () => {
  await requirePlatformAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, locale, created_at")
    .order("created_at", { ascending: false });

  if (error) throw new DbError("admin/dal:getAdminUsers", error);

  return (data ?? []).map((u) => ({
    id: u.id,
    email: u.email,
    fullName: u.full_name,
    locale: u.locale,
    createdAt: u.created_at,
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
    pdfsPaid: row?.pdfs_paid ?? 0,
  };
});

/**
 * Aktör/çalışma alanı adlarını JS'te eşlemek için ortak yardımcılar.
 *
 * PostgREST embed'i burada ÇALIŞMAZ: `admin_audit_log.actor_id` append-only
 * kuralı gereği FK'siz düz uuid (20260908110000 — silinen bir profil geçmiş
 * bir satırı yeniden yazmasın diye), `contracts.created_by` ise `auth.users`'a
 * bakar, `profiles`'a değil. İkisinde de embed sözdizimi hata verir; çözüm
 * ayrı sorgu + Map.
 */
type AdminClient = Awaited<ReturnType<typeof createClient>>;

/**
 * `in.(…)` listesi PostgREST'te GET sorgu DİZESİNE gömülür — uuid başına ~37
 * bayt. İki sınır var ve ikisi de habersiz vurur: liste Kong/nginx'in istek
 * satırı tamponunu aşınca 414 döner (sayfayı komple düşüren bir DbError),
 * ondan ÖNCE de `db-max-rows` (Supabase varsayılanı 1000) sonucu sessizce
 * KIRPAR. Kırpılan bir `profiles` sonucu hata vermez, yalnızca sahibi
 * çözülemez gösterir ve workspaceLabel genel "Kişisel" etiketine düşer (bkz.
 * workspace-label.ts).
 *
 * Bu yüzden sınır çağıranda değil BURADA: hiçbir çağıran girdi boyutunu
 * sınırlamıyor (getAdminContracts bütün sözleşmeleri limitsiz çeker). 100'lük parça ~3,7 kB'lık bir sorgu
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

/* Kişisel workspace sahibinin adıyla yazılır, `name` ("Kişisel") ile değil —
   o ad kimseyi tanımlamaz (bkz. src/lib/admin/workspace-label.ts). */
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
 * `detail` (jsonb) de seçilir: aksiyonun yükü.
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
  apiCost: number | null;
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
 * pencere, yan yana.
 *
 * YALNIZCA GİDER (2026-09-30): gelir ödeme sağlayıcısının gerçek işlem
 * listesinden okunuyordu. Gelir `contract_payments` üzerinden TÜRETİLMEZ (tablo
 * tutar taşımıyor; repoda satış fiyatının ikinci bir kopyası olmamalı) — gelir
 * kartı bir ödeme sağlayıcısının işlem listesi okunabildiğinde geri gelir.
 *
 * Gider `admin_llm_usage_summary` üzerinden: RPC tek bir `p_since` alıyor, o
 * yüzden önceki pencere = (2×pencere toplamı) − (son pencere toplamı), model
 * bazında. Satırlar operasyon bazında geliyor, fiyatlama modele göre.
 *
 * FIRLATMAZ: RPC hata verirse gider `null` olur ve kart bunu söyler. Bu sayfa
 * panelin iniş sayfası; tek bir sorgunun hatası paneli kilitlememeli.
 */
export const getAdminFinancials = cache(async (windowDays = 30) => {
  await requirePlatformAdmin();
  const supabase = await createClient();

  const now = Date.now();
  const currentStart = new Date(now - windowDays * DAY_MS);
  const previousStart = new Date(now - 2 * windowDays * DAY_MS);

  const [usageBoth, usageCurrent] = await Promise.all([
    supabase.rpc("admin_llm_usage_summary", { p_since: previousStart.toISOString() }),
    supabase.rpc("admin_llm_usage_summary", { p_since: currentStart.toISOString() }),
  ]);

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

  const current: FinanceWindow = { apiCost: apiCostCurrent };
  const previous: FinanceWindow = { apiCost: apiCostPrevious };

  return { windowDays, currency: COST_CURRENCY, current, previous };
});

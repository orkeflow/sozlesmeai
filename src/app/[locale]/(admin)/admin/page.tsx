import { setRequestLocale, getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/dashboard/page-header";
import { FinanceKpiCard } from "@/components/admin/finance-kpi-card";
import { getAdminFinancials, getAdminUsageStats } from "@/lib/admin/dal";

/**
 * Admin panelinin iniş sayfası.
 *
 * 2026-09-26: sayfa FİNANS odaklı yeniden düzenlendi, iki blok kaldı:
 *   1. Finansal genel bakış
 *   2. Kullanım istatistikleri — platformun büyüklüğü
 * Görüşme hunisi, sözleşme durum dağılımı, "kredisi tükenenler" ve "son admin
 * işlemleri" kartları kullanıcı kararıyla kaldırıldı; işlem günlüğü
 * /admin/audit-log'da, bakiyeler /admin/billing'de duruyor.
 *
 * 2026-09-30: finans bloğunda yalnızca API maliyeti kaldı. Net gelir, net kâr
 * ve ödeme yapan hesap kartları ödeme sağlayıcısının işlem listesinden
 * besleniyordu; bağlı sağlayıcı yok ve gelir defterden türetilmiyor (gerekçe
 * `getAdminFinancials`ta ve CLAUDE.md'de).
 */
export default async function AdminOverviewPage({ params }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("admin.overview");
  const tUsage = await getTranslations("admin.usage");
  const tFinance = await getTranslations("admin.finance");

  const [stats, finance] = await Promise.all([getAdminUsageStats(), getAdminFinancials()]);
  const { current, previous, windowDays } = finance;

  const money = new Intl.NumberFormat(locale, { style: "currency", currency: finance.currency });
  const fmt = (value: number | null) => (value === null ? tFinance("noValue") : money.format(value));

  /** Önceki pencereye göre oran. Önceki değer 0 ya da bilinmiyorsa `null` —
   *  "∞%" ya da 0'dan bölme anlamlı bir sayı değil, rozet hiç çizilmez. */
  const change = (cur: number | null, prev: number | null) =>
    cur === null || prev === null || prev === 0 ? null : (cur - prev) / Math.abs(prev);

  const vsPrevious = tFinance("vsPrevious", { days: windowDays });

  const usage = [
    { key: "totalUsers", value: stats.totalUsers },
    { key: "totalWorkspaces", value: stats.totalWorkspaces },
    { key: "totalContracts", value: stats.totalContracts },
    { key: "totalVersions", value: stats.totalVersions },
    { key: "totalMessages", value: stats.totalMessages },
    { key: "creditsConsumed", value: stats.creditsConsumed },
  ] as const;

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />

      <section className="mb-8" aria-labelledby="finance-heading">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 id="finance-heading" className="text-card-title font-heading text-ink-950">
            {tFinance("title")}
          </h2>
          <span className="text-helper text-stone-600">{tFinance("windowNote", { days: windowDays })}</span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <FinanceKpiCard
            label={tFinance("apiCost")}
            value={fmt(current.apiCost)}
            delta={change(current.apiCost, previous.apiCost)}
            deltaLabel={vsPrevious}
            goodDirection="down"
            sub={tFinance("apiCostHint")}
          />
        </div>
      </section>

      {/* Altı sayı tek bir kartın içinde, 1px çizgilerle bölünmüş bir ızgara:
          altı ayrı kutudan sakin, border gölgeden baskın (design.md §5). */}
      <section aria-labelledby="usage-heading">
        <h2 id="usage-heading" className="mb-3 text-card-title font-heading text-ink-950">
          {tUsage("title")}
        </h2>

        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius)] border border-stone-200 bg-stone-200 lg:grid-cols-3">
          {usage.map((item) => (
            <div key={item.key} className="bg-paper-50 px-5 py-4">
              <dt className="text-helper text-stone-600">{tUsage(`metrics.${item.key}`)}</dt>
              <dd className="mt-1 text-card-title font-heading text-ink-950" data-numeric>
                {item.value.toLocaleString(locale)}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}

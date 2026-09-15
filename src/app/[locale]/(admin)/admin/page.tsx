import { setRequestLocale, getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/dashboard/page-header";
import { MetricCard } from "@/components/dashboard/metric-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { actorLabel, isKnownAction } from "@/lib/admin/audit";
import { workspaceLabel } from "@/lib/admin/workspace-label";
import {
  CONTRACT_STATUSES,
  getAdminAuditLog,
  getAdminContractStatusCounts,
  getAdminFinancials,
  getAdminUsageStats,
  getAdminWorkspaces,
} from "@/lib/admin/dal";

/**
 * Admin panelinin iniş sayfası. Önceden burası yalnızca /admin/users'a
 * yönlendiriyordu; admin panele girince bir kullanıcı listesiyle karşılaşıyor,
 * "şu an ne oluyor" sorusunun cevabını hiçbir yerde bulamıyordu.
 *
 * 2026-09-13: /admin/usage bu sayfaya TAŞINDI, route silindi. Bu dosyanın eski
 * yorumu "ham toplamlar /admin/usage'da KALIR, burada tekrar edilmez" diyordu
 * ve zaten tutmuyordu — dört sayı iki ekranda birden basılıyordu. Artık tek
 * yerdeler. Sıralama bilinçli, yukarıdan aşağı "ne kadar acil" ekseninde:
 *   1. Gelir ve gider            — para
 *   2. Kullanım istatistikleri   — platformun ölçüsü + sözleşme durum dağılımı
 *   3. Kredisi tükenenler / son admin işlemleri — bir EYLEM bekleyenler
 * Referans sayılar tek bakışta tüketilir; en alttaki iki kart okunduktan sonra
 * admin'den bir şey yapmasını ister, o yüzden sayfanın sonunda dururlar.
 */
export default async function AdminOverviewPage({ params }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("admin.overview");
  const tUsage = await getTranslations("admin.usage");
  const tStatus = await getTranslations("dashboard.status");
  const tAudit = await getTranslations("admin.auditLog");
  const tWorkspaces = await getTranslations("admin.workspaces");
  const tBilling = await getTranslations("admin.billing");
  const tFin = await getTranslations("admin.financials");

  const [stats, statusCounts, workspaces, recent, financials] = await Promise.all([
    getAdminUsageStats(),
    getAdminContractStatusCounts(),
    getAdminWorkspaces(),
    getAdminAuditLog(5),
    getAdminFinancials(),
  ]);

  /* Para birimi arayüz dilinden BAĞIMSIZ olarak USD (2026-09-15'te ₺'den
     geçildi): fiyatlar Creem ürünlerinde dolar cinsinden tanımlı ve sağlayıcı
     faturaları da dolar — yani artık raporun iki tarafı da aynı para birimi ve
     arada elle bakımlı bir kur yok. Yalnızca gösterim biçimi yerelleştirilir.
     Maliyet kesirli çıkabildiği için 2 basamağa yuvarlanır — ham
     toLocaleString uzun ondalık basardı. */
  const money = (value: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 2,
    }).format(value);

  /* Ödeme sağlayıcısı yok (bkz. CLAUDE.md "Açık maddeler"): bir bakiye ancak
     bu panelden artıyor. Dolayısıyla "kimin kredisi bitti" admin'in tek
     gerçek operasyonel sorusu — eşik dashboard'daki lowBalance ile aynı. */
  const lowBalance = workspaces.filter((ws) => ws.balance <= 1);

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />

      {/* Gelir/gider şeridi — design.md §3: tek kırmızı vurgu kuralı geçerli,
          negatif net yalnızca METİN rengiyle işaretlenir, kart yüzeyi kırmızı
          yapılmaz. */}
      <section className="mb-6">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="text-card-title font-heading text-ink-950">{tFin("title")}</h2>
          <span className="text-helper text-stone-600">
            {tFin("windowNote", { days: financials.windowDays })}
          </span>
        </div>

        {!financials.hasData ? (
          <p className="text-body text-stone-600">{tFin("noData")}</p>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <MetricCard label={tFin("revenue")} value={money(financials.revenueUsd)} />
              <MetricCard
                label={tFin("cost")}
                value={financials.costUsd === null ? tFin("ratesMissing") : money(financials.costUsd)}
              />
              <MetricCard
                label={tFin("net")}
                value={financials.netUsd === null ? tFin("ratesMissing") : money(financials.netUsd)}
                valueClassName={
                  financials.netUsd !== null && financials.netUsd < 0 ? "text-state-error" : undefined
                }
              />
            </div>
            <p className="mt-3 text-helper leading-relaxed text-stone-600">
              {tFin("costNote", {
                calls: financials.calls,
                tokens: financials.tokens.toLocaleString("tr-TR"),
              })}
            </p>
            {financials.ratesMissing && (
              <p className="mt-1 text-helper leading-relaxed text-stone-600">
                {tFin("ratesMissingNote")}
              </p>
            )}
            <p className="mt-1 text-helper leading-relaxed text-stone-600">{tFin("revenueNote")}</p>
          </>
        )}
      </section>

      {/* Görüşme hunisi (spec §29). Ayrı bir bölüm, gelir şeridinin İÇİNDE
          değil: buradaki sayılar para değil DAVRANIŞ ölçüyor, ve terk edilme
          oranı fiyatın en duyarlı olduğu girdi — kredi PDF'te düştüğü için
          yarıda bırakılan her görüşme saf zarar. Hiç görüşme başlamadıysa
          bölüm "veri yok" der; 0/0'ı %0 diye göstermek yanlış olurdu. */}
      <section className="mb-6">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="text-card-title font-heading text-ink-950">{tFin("interviewTitle")}</h2>
          <span className="text-helper text-stone-600">
            {tFin("windowNote", { days: financials.windowDays })}
          </span>
        </div>

        {financials.interviewFunnel.started === 0 ? (
          <p className="text-body text-stone-600">{tFin("interviewNoData")}</p>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <MetricCard
                label={tFin("interviewStarted")}
                value={String(financials.interviewFunnel.started)}
              />
              <MetricCard
                label={tFin("interviewCompleted")}
                value={String(financials.interviewFunnel.completed)}
              />
              <MetricCard
                label={tFin("interviewAbandonRate")}
                value={
                  financials.interviewFunnel.abandonRate === null
                    ? "—"
                    : `%${Math.round(financials.interviewFunnel.abandonRate * 100)}`
                }
              />
            </div>
            <p className="mt-3 text-helper leading-relaxed text-stone-600">
              {financials.interviewFunnel.avgTurns === null
                ? tFin("interviewNoCompleted")
                : tFin("interviewAvgTurns", {
                    turns: financials.interviewFunnel.avgTurns.toFixed(1),
                  })}
            </p>
          </>
        )}
      </section>

      {/* Eski /admin/usage. Altı kart 2×3 dizilir (lg:grid-cols-3): altısı yan
          yana sıkıştırılırsa "Harcanan toplam kredi" gibi uzun etiketler sarar.
          Durum dağılımı aynı bölümün içinde, h3 olarak kalır — ikisi de
          "platform ne kadar büyük" sorusunun cevabı, ayrı bir h2 hak etmiyor. */}
      <section>
        <h2 className="mb-3 text-card-title font-heading text-ink-950">{tUsage("title")}</h2>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          <MetricCard label={tUsage("metrics.totalUsers")} value={stats.totalUsers} />
          <MetricCard label={tUsage("metrics.totalWorkspaces")} value={stats.totalWorkspaces} />
          <MetricCard label={tUsage("metrics.totalContracts")} value={stats.totalContracts} />
          <MetricCard label={tUsage("metrics.totalVersions")} value={stats.totalVersions} />
          <MetricCard label={tUsage("metrics.totalMessages")} value={stats.totalMessages} />
          <MetricCard label={tUsage("metrics.creditsConsumed")} value={stats.creditsConsumed} />
        </div>

        <h3 className="mt-6 mb-3 text-body font-medium text-ink-950">{tUsage("statusBreakdown")}</h3>
        <div className="flex flex-wrap gap-3">
          {CONTRACT_STATUSES.map((status) => (
            <div
              key={status}
              className="flex items-center gap-2 rounded-[var(--radius)] border border-stone-200 bg-paper-50 px-3 py-2"
            >
              <StatusBadge status={status}>{tStatus(status)}</StatusBadge>
              <span className="text-body font-medium text-ink-950" data-numeric>
                {statusCounts.get(status) ?? 0}
              </span>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("lowBalance")}</CardTitle>
          </CardHeader>
          <CardContent>
            {lowBalance.length === 0 ? (
              <p className="text-body text-stone-600">{t("lowBalanceEmpty")}</p>
            ) : (
              <ul className="space-y-3">
                {lowBalance.map((ws) => (
                  <li key={ws.id} className="flex items-center justify-between gap-3">
                    <span className="truncate text-body font-medium text-ink-950">
                      {workspaceLabel(ws, tWorkspaces("personal"))}
                    </span>
                    <span className="shrink-0 text-helper text-stone-600" data-numeric>
                      {ws.balance}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-helper">
              <Link href="/admin/billing" className="text-ink-950 underline underline-offset-2">
                {tBilling("addCredits")}
              </Link>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("recentActions")}</CardTitle>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <p className="text-body text-stone-600">{tAudit("empty")}</p>
            ) : (
              <ul className="space-y-3">
                {recent.map((entry) => (
                  <li key={entry.id} className="flex items-start justify-between gap-3">
                    <span className="text-body text-stone-800">
                      {isKnownAction(entry.action) ? tAudit(`actions.${entry.action}`) : entry.action}
                      <span className="ml-2 text-helper text-stone-600">
                        {actorLabel(entry.actorName, entry.actor_id)}
                      </span>
                    </span>
                    <time
                      dateTime={entry.created_at}
                      className="shrink-0 text-helper text-stone-600"
                      data-numeric
                    >
                      {new Date(entry.created_at).toLocaleDateString()}
                    </time>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-helper">
              <Link href="/admin/audit-log" className="text-ink-950 underline underline-offset-2">
                {t("allActions")}
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

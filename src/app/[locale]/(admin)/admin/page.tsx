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
  getAdminInterviewFunnel,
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
 *   1. Görüşme hunisi            — ürünün en duyarlı davranış ölçüsü
 *   2. Kullanım istatistikleri   — platformun ölçüsü + sözleşme durum dağılımı
 *   3. Kredisi tükenenler / son admin işlemleri — dikkat isteyenler
 * Referans sayılar tek bakışta tüketilir, en alttaki iki kart en sonda durur.
 *
 * 2026-09-19: en üstteki "Gelir ve gider" şeridi (tahakkuk eden hizmet bedeli
 * / API gideri / net) SİLİNDİ — admin paneli artık parayı ne gösteriyor ne de
 * hareket ettiriyor; gerekçe CLAUDE.md'de. Şeritle birlikte `money()`
 * biçimlendiricisi, `src/lib/billing/rates.ts` ve `admin_llm_usage_summary`
 * çağrısı da gitti. Ölçüm durmadı: `llm_usage` ham token yazmayı sürdürüyor,
 * duran şey o tokenların fiyatlandırılıp ekrana basılması.
 */
export default async function AdminOverviewPage({ params }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("admin.overview");
  const tUsage = await getTranslations("admin.usage");
  const tStatus = await getTranslations("dashboard.status");
  const tAudit = await getTranslations("admin.auditLog");
  const tWorkspaces = await getTranslations("admin.workspaces");
  const tFunnel = await getTranslations("admin.interviewFunnel");

  const [stats, statusCounts, workspaces, recent, funnel] = await Promise.all([
    getAdminUsageStats(),
    getAdminContractStatusCounts(),
    getAdminWorkspaces(),
    getAdminAuditLog(5),
    getAdminInterviewFunnel(),
  ]);

  /* Bakiyeyi artıran tek uygulama yolu Creem webhook'u; panelin kredi ekleme
     aksiyonu 2026-09-19'da kaldırıldı. Yani bu liste artık bir EYLEM çağrısı
     değil, bilgi: hangi çalışma alanı PDF alamıyor. Eşik dashboard'daki
     lowBalance ile aynı. */
  const lowBalance = workspaces.filter((ws) => ws.balance <= 1);

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />

      {/* Görüşme hunisi (spec §29) — sayfanın tek türetilmiş göstergesi.
          Ölçtüğü şey para değil DAVRANIŞ, ama fiyatın EN DUYARLI olduğu girdi:
          kredi PDF'te düştüğü için yarıda bırakılan her görüşme saf zarar. Bu
          yüzden gelir şeridi kalktığında o da gitmedi. Hiç görüşme
          başlamadıysa bölüm "veri yok" der; 0/0'ı %0 diye göstermek yanlış
          olurdu. */}
      <section className="mb-6">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="text-card-title font-heading text-ink-950">{tFunnel("title")}</h2>
          <span className="text-helper text-stone-600">
            {tFunnel("windowNote", { days: funnel.windowDays })}
          </span>
        </div>

        {funnel.started === 0 ? (
          <p className="text-body text-stone-600">{tFunnel("noData")}</p>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <MetricCard
                label={tFunnel("started")}
                value={String(funnel.started)}
              />
              <MetricCard
                label={tFunnel("completed")}
                value={String(funnel.completed)}
              />
              <MetricCard
                label={tFunnel("abandonRate")}
                value={
                  funnel.abandonRate === null
                    ? "—"
                    : `%${Math.round(funnel.abandonRate * 100)}`
                }
              />
            </div>
            <p className="mt-3 text-helper leading-relaxed text-stone-600">
              {funnel.avgTurns === null
                ? tFunnel("noCompleted")
                : tFunnel("avgTurns", {
                    turns: funnel.avgTurns.toFixed(1),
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

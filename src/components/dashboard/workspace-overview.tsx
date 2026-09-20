import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ContractsTable } from "@/components/dashboard/contracts-table";
import { CreditChart } from "@/components/dashboard/credit-chart";
import { EmptyState } from "@/components/dashboard/empty-state";
import { MetricCard } from "@/components/dashboard/metric-card";
import { ReadyTemplatesStrip } from "@/components/dashboard/ready-templates-strip";
import { RoleBadge } from "@/components/dashboard/role-badge";
import { isKnownReason } from "@/lib/credits/reasons";
import { equivalentMessageKind } from "@/lib/credits/contract-equivalents";
import { cn } from "@/lib/utils";
import type { Database } from "@/lib/supabase/types";

type WorkspaceRole = Database["public"]["Enums"]["workspace_role"];
type ActivityKind = Database["public"]["Enums"]["activity_kind"];

type Contract = {
  id: string;
  title: string;
  contract_type: string | null;
  status: "draft" | "review" | "ready" | "shared" | "error";
  updated_at: string;
};

type LedgerEntry = {
  id: number;
  entry_type: "grant" | "consume" | "refund" | "adjustment";
  amount: number;
  reason: string;
  created_at: string;
};

/**
 * Kredi yüzeyleri, tek bir demet olarak. `null` = BU KULLANICIDA KREDİ
 * SİSTEMİ YOK: platform yöneticisinden ücret alınmıyor (bkz.
 * `src/lib/credits/billing-exempt.ts`), dolayısıyla bakiye, harcama, defter
 * ve grafik onun için bir şey ölçmüyor — gösterilmiyorlar.
 *
 * Altı ayrı prop yerine tek demet olmasının sebebi `team` ile aynı: "bu blok
 * var mı yok mu" tek bir soruysa, cevabı da tek bir alan olmalı. Dağınık
 * bayraklarla her yüzeyde ayrı ayrı `billingExempt` kontrol etmek, yeni bir
 * kredi yüzeyi eklendiğinde onu gizlemeyi unutmanın kolay yoludur.
 */
type Wallet = {
  balance: number;
  spentLast30Days: number;
  series: { weekStart: string; consumed: number }[];
  ledger: LedgerEntry[];
  /** Bakiyenin sözleşme karşılığı; PDF kredi maliyeti okunamadıysa null ve
   *  o zaman her yerde kredi cinsine düşülür. */
  equivalents: number | null;
};

type Member = { userId: string; role: WorkspaceRole; createdAt: string; fullName: string; email: string };
type Activity = { id: number; kind: ActivityKind; isImportant: boolean; createdAt: string; actorName: string };

/**
 * design.md §7 — paket kademesi kalktığı için tek dashboard. Ana vurgu
 * cüzdan: "bakiyem ne, nereye gitti". Kredi özeti `ink-950` koyu kart,
 * geri kalan yüzeyler açık nötr.
 *
 * Ekip üyeleri ve aktivite akışı yalnızca PAYLAŞILAN çalışma alanlarında
 * görünür (`team` prop'u null değilse). Ayrım artık paket değil, çalışma
 * alanının tipi — uygulamada başka bir ekip yüzeyi yok, bu blok düşerse
 * üyeler hiçbir yerde görünmezdi.
 */
function WorkspaceOverview({
  stats,
  wallet,
  contracts,
  team,
  canArchive,
}: {
  stats: { total: number; drafts: number; ready: number };
  /** Kredi yüzeylerinin tamamı, ya da muaf hesapta null — bkz. `Wallet`. */
  wallet: Wallet | null;
  contracts: Contract[];
  team: { members: Member[]; activity: Activity[] } | null;
  canArchive: boolean;
}) {
  const t = useTranslations("dashboard");
  const tMetrics = useTranslations("dashboard.metrics");
  const tCredits = useTranslations("dashboard.credits");
  const tReasons = useTranslations("dashboard.credits.reasons");
  const tTeam = useTranslations("dashboard.team");
  const tActivity = useTranslations("dashboard.activity");
  const tEmptyContracts = useTranslations("dashboard.empty.contracts");

  /** Tanınmayan reason ham metin olarak BASILMAZ — gerekçe için bkz.
   * isKnownReason (src/lib/credits/reasons.ts). */
  const reasonLabel = (reason: string) =>
    isKnownReason(reason) ? tReasons(reason) : tReasons("other");
  const tEmptyLedger = useTranslations("dashboard.empty.ledger");
  const tEmptyActivity = useTranslations("dashboard.empty.activity");
  const tEmptyMembers = useTranslations("dashboard.empty.members");

  return (
    <div className="space-y-6">
      {/* Kredi yüzeyi olmayan hesapta şerit ÜÇ kart: sütun sayısı da onunla
          birlikte iner, yoksa dördüncü hücre boş bir delik olarak kalırdı. */}
      <div className={cn("grid grid-cols-2 gap-4", wallet ? "sm:grid-cols-4" : "sm:grid-cols-3")}>
        <MetricCard label={tMetrics("total")} value={stats.total} />
        <MetricCard label={tMetrics("drafts")} value={stats.drafts} />
        <MetricCard label={tMetrics("ready")} value={stats.ready} />
        {/* Dördüncü kart bakiyeyi ÜRÜN cinsinden okur; maliyet okunamadıysa
            kredi cinsine düşer. Şeridin geri kalanı sözleşme sayıyor.
            `!== null`, kısa devre değil: 0 geçerli bir sözleşme sayısı. */}
        {wallet &&
          (wallet.equivalents !== null ? (
            <MetricCard label={tMetrics("remainingContracts")} value={wallet.equivalents} />
          ) : (
            <MetricCard label={tMetrics("remainingCredits")} value={wallet.balance} />
          ))}
      </div>

      <ReadyTemplatesStrip />

      {/* Koyu cüzdan kartı + harcama grafiği. İkisi de yalnızca krediyi
          ölçüyor, o yüzden muaf hesapta satırın tamamı basılmıyor. */}
      {wallet && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card tone="dark">
            <CardHeader>
              <CardTitle className="text-paper-50">{tCredits("title")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-helper text-stone-400">{tCredits("balance")}</p>
                  <p className="mt-1 text-page-title font-heading text-paper-50" data-numeric>
                    {wallet.balance}
                  </p>
                  {/* design.md §7.2'nin iki büyük sayısı duruyor; sözleşme
                      karşılığı rakamın ALTINDA yardımcı satır. */}
                  {wallet.equivalents !== null && (
                    <p className="mt-1 text-helper leading-relaxed text-stone-400">
                      {tCredits(`equivalent.${equivalentMessageKind(wallet.equivalents)}`, {
                        count: wallet.equivalents,
                      })}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-helper text-stone-400">{tCredits("spentLast30Days")}</p>
                  <p className="mt-1 text-page-title font-heading text-paper-50" data-numeric>
                    {wallet.spentLast30Days}
                  </p>
                </div>
              </div>
              {/* Buradaki cümle ARTIK DALLANMIYOR. Eskiden `balance <= 1` olunca
                  "bakiyen azalıyor" yazıyordu; o eşik yanlıştı (2 kredi de hiçbir
                  şeye yetmiyor ama uyarı vermiyordu) ve durumu zaten yukarıdaki
                  equivalent.none satırı daha kesin söylüyor. Kalan cümle rakam
                  taşımıyor — kredi maliyeti metne sabit yazılmış son kopya olan
                  perContractNote bu yüzden silindi. */}
              <p className="mt-4 text-helper leading-relaxed text-stone-400">
                {tCredits("chargeNote")}{" "}
                <Link href="/settings" className="text-paper-50 underline underline-offset-2">
                  {t("lowBalance.link")}
                </Link>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("chart.title")}</CardTitle>
            </CardHeader>
            <CardContent>
              <CreditChart series={wallet.series} />
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t("pages.contracts.title")}</CardTitle>
        </CardHeader>
        <CardContent>
          {contracts.length === 0 ? (
            <EmptyState
              title={tEmptyContracts("title")}
              body={tEmptyContracts("body")}
              ctaLabel={tEmptyContracts("cta")}
              ctaHref="/contracts/new"
            />
          ) : (
            <ContractsTable contracts={contracts} canArchive={canArchive} />
          )}
        </CardContent>
      </Card>

      {/* Kredi defteri de cüzdanın parçası: muaf hesapta kredi hareketi
          yok, tablo da yok. */}
      {wallet && (
        <Card>
          <CardHeader>
            <CardTitle>{tCredits("ledgerTitle")}</CardTitle>
          </CardHeader>
          <CardContent>
            {wallet.ledger.length === 0 ? (
              <EmptyState
                title={tEmptyLedger("title")}
                body={tEmptyLedger("body")}
                ctaLabel={tEmptyLedger("cta")}
                ctaHref="/contracts"
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{tCredits("ledger.date")}</TableHead>
                    <TableHead>{tCredits("ledger.description")}</TableHead>
                    <TableHead>{tCredits("ledger.amount")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {wallet.ledger.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell data-numeric>
                        <time dateTime={entry.created_at}>
                          {new Date(entry.created_at).toLocaleDateString()}
                        </time>
                      </TableCell>
                      <TableCell>{reasonLabel(entry.reason)}</TableCell>
                      <TableCell
                        data-numeric
                        className={entry.amount < 0 ? "text-state-error" : "text-state-success"}
                      >
                        {entry.amount > 0 ? `+${entry.amount}` : entry.amount}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {team && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>{tActivity("title")}</CardTitle>
            </CardHeader>
            <CardContent>
              {team.activity.length === 0 ? (
                <EmptyState
                  title={tEmptyActivity("title")}
                  body={tEmptyActivity("body")}
                  ctaLabel={tEmptyActivity("cta")}
                  ctaHref="/contracts"
                />
              ) : (
                <ul className="space-y-3">
                  {team.activity.map((item) => (
                    <li key={item.id} className="flex items-start gap-2 text-body text-stone-800">
                      <span
                        className={
                          item.isImportant
                            ? "mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-red-600"
                            : "mt-1.5 size-1.5 shrink-0 rounded-full bg-stone-400"
                        }
                        aria-hidden="true"
                      />
                      <span>
                        {tActivity(`kinds.${item.kind}`, { name: item.actorName })}
                        <time dateTime={item.createdAt} className="ml-2 text-helper text-stone-600">
                          {new Date(item.createdAt).toLocaleDateString()}
                        </time>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{tTeam("title")}</CardTitle>
            </CardHeader>
            <CardContent>
              {team.members.length === 0 ? (
                <EmptyState
                  title={tEmptyMembers("title")}
                  body={tEmptyMembers("body")}
                  ctaLabel={tEmptyMembers("cta")}
                  ctaHref="/contracts"
                />
              ) : (
                <ul className="space-y-3">
                  {team.members.map((member) => (
                    <li key={member.userId} className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-body font-medium text-ink-950">
                          {member.fullName || member.email}
                        </p>
                        <p className="text-helper text-stone-600">
                          {tTeam("memberSince", {
                            date: new Date(member.createdAt).toLocaleDateString(),
                          })}
                        </p>
                      </div>
                      <RoleBadge role={member.role}>{tTeam(`role.${member.role}`)}</RoleBadge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

export { WorkspaceOverview };

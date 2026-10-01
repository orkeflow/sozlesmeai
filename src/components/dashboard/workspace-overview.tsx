import { useFormatter, useTranslations } from "next-intl";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ContractsTable } from "@/components/dashboard/contracts-table";
import { EmptyState } from "@/components/dashboard/empty-state";
import { MetricCard } from "@/components/dashboard/metric-card";
import { ReadyTemplatesStrip } from "@/components/dashboard/ready-templates-strip";
import { RoleBadge } from "@/components/dashboard/role-badge";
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

type Member = { userId: string; role: WorkspaceRole; createdAt: string; fullName: string; email: string };
type Activity = { id: number; kind: ActivityKind; isImportant: boolean; createdAt: string; actorName: string };

/**
 * design.md §7 — paket kademesi kalktığı için tek dashboard. Bakiye yok
 * (2026-09-30: ödeme sözleşme başına, ilk PDF'te), o yüzden ana vurgu
 * sözleşmeler; yüzeyler açık nötr.
 *
 * Ekip üyeleri ve aktivite akışı yalnızca PAYLAŞILAN çalışma alanlarında
 * görünür (`team` prop'u null değilse). Ayrım artık paket değil, çalışma
 * alanının tipi — uygulamada başka bir ekip yüzeyi yok, bu blok düşerse
 * üyeler hiçbir yerde görünmezdi.
 */
function WorkspaceOverview({
  stats,
  contracts,
  team,
  canArchive,
}: {
  stats: { total: number; drafts: number; ready: number };
  contracts: Contract[];
  team: { members: Member[]; activity: Activity[] } | null;
  canArchive: boolean;
}) {
  const t = useTranslations("dashboard");
  const tMetrics = useTranslations("dashboard.metrics");
  const tTeam = useTranslations("dashboard.team");
  const tActivity = useTranslations("dashboard.activity");
  const tEmptyContracts = useTranslations("dashboard.empty.contracts");
  const tEmptyActivity = useTranslations("dashboard.empty.activity");
  const tEmptyMembers = useTranslations("dashboard.empty.members");
  const format = useFormatter();

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <MetricCard label={tMetrics("total")} value={stats.total} />
        <MetricCard label={tMetrics("drafts")} value={stats.drafts} />
        <MetricCard label={tMetrics("ready")} value={stats.ready} />
      </div>

      <ReadyTemplatesStrip />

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
                          {format.dateTime(new Date(item.createdAt), { dateStyle: "medium" })}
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
                            date: format.dateTime(new Date(member.createdAt), { dateStyle: "medium" }),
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

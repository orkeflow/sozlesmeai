import { setRequestLocale, getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { WorkspaceOverview } from "@/components/dashboard/workspace-overview";
import {
  getContractStats,
  getCurrentUser,
  getRecentContracts,
  getWorkspaceActivity,
  getWorkspaceContext,
  getWorkspaceMembers,
} from "@/lib/dal";

export default async function DashboardPage({ params }: PageProps<"/[locale]/dashboard">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("dashboard");
  const [currentUser, { workspace }] = await Promise.all([getCurrentUser(), getWorkspaceContext()]);
  const canArchive = workspace.role !== "viewer";

  const [stats, contracts] = await Promise.all([
    getContractStats(workspace.id),
    getRecentContracts(workspace.id),
  ]);

  // Ekip blokları yalnızca paylaşılan çalışma alanlarında sorgulanır —
  // kişisel workspace'te iki gereksiz sorgu atmanın anlamı yok.
  const team = workspace.isPersonal
    ? null
    : await Promise.all([
        getWorkspaceMembers(workspace.id),
        getWorkspaceActivity(workspace.id),
      ]).then(([members, activity]) => ({ members, activity }));

  return (
    <>
      <PageHeader
        title={t("pages.overview.title")}
        description={t("greeting", { name: currentUser.full_name.split(" ")[0] || currentUser.full_name })}
        action={
          <Button asChild>
            <Link href="/contracts/new">{t("empty.contracts.cta")}</Link>
          </Button>
        }
      />
      <WorkspaceOverview
        stats={stats}
        contracts={contracts}
        team={team}
        canArchive={canArchive}
      />
    </>
  );
}

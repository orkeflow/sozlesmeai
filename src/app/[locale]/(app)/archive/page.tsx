import { setRequestLocale, getTranslations } from "next-intl/server";

import { ContractsTable } from "@/components/dashboard/contracts-table";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState } from "@/components/dashboard/empty-state";
import { getArchivedContracts, getWorkspaceContext } from "@/lib/dal";

export default async function ArchivePage({ params }: PageProps<"/[locale]/archive">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("dashboard");
  const { workspace } = await getWorkspaceContext();
  const contracts = await getArchivedContracts(workspace.id);

  return (
    <>
      <PageHeader title={t("pages.archive.title")} description={t("pages.archive.description")} />
      {contracts.length === 0 ? (
        <EmptyState
          title={t("empty.archive.title")}
          body={t("empty.archive.body")}
          ctaLabel={t("empty.archive.cta")}
          ctaHref="/contracts"
        />
      ) : (
        <ContractsTable contracts={contracts} canManage={workspace.role !== "viewer"} archived />
      )}
    </>
  );
}

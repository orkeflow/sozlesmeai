import { Archive } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";

import { archiveContractAction, restoreContractAction } from "@/actions/contracts";
import { isContractTypeCode } from "@/lib/contracts/interview/codes";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type ContractRow = {
  id: string;
  title: string;
  contract_type: string | null;
  status: "draft" | "review" | "ready" | "shared" | "error";
  updated_at?: string;
  archived_at?: string | null;
};

/**
 * Kod listesi ELLE KOPYALANMIYOR (2026-09-14). Burada kendi dizisi vardı ve
 * `tsc` onu denetleyemediği için sessizce bayatlıyordu: bir zamanlar yalnızca
 * üç kod içeriyordu, dolayısıyla şablonla üretilen kira/iş/istifa sözleşmeleri
 * listede türsüz ("—") görünüyordu. Tek kaynak `interview/codes.ts` — o dosya
 * zaten bağımlılıksız tutuluyor ki istemci paketine girebilsin.
 */

/**
 * design.md §7.5 — Sözleşmeler ve Arşiv aynı tabloyu kullanır. Satırın tek
 * bağlantısı sözleşmenin adı; kırmızı yok. `md` altında tür ve tarih sütunları
 * adın altına iner, tablo yana kaymaz.
 *
 * `canManage`: arşivleme / geri alma düğmesi viewer'a gösterilmez (RLS zaten
 * reddeder — burada yalnızca arayüz temiz tutuluyor).
 */
function ContractsTable({
  contracts,
  canManage,
  archived = false,
}: {
  contracts: ContractRow[];
  canManage: boolean;
  archived?: boolean;
}) {
  const t = useTranslations("dashboard.contracts");
  const tStatus = useTranslations("dashboard.status");
  const tTypes = useTranslations("dashboard.newContract.types");
  const format = useFormatter();

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("table.title")}</TableHead>
          <TableHead className="hidden md:table-cell">{t("table.type")}</TableHead>
          <TableHead>{t("table.status")}</TableHead>
          <TableHead className="hidden md:table-cell">{t(archived ? "table.archivedAt" : "table.updated")}</TableHead>
          {canManage && (
            /* `sr-only` hücrenin KENDİSİNE verilmez: mutlak konumlanan hücre
               kaydırma kabından çıkıp telefonda sayfayı yana taşırıyordu. */
            <TableHead className="relative">
              <span className="sr-only">{t(archived ? "actions.restore" : "actions.archive")}</span>
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {contracts.map((contract) => {
          const type =
            contract.contract_type && isContractTypeCode(contract.contract_type)
              ? tTypes(contract.contract_type)
              : null;
          const at = archived ? contract.archived_at : contract.updated_at;
          const date = at ? (
            <time dateTime={at} data-numeric>
              {format.dateTime(new Date(at), { dateStyle: "medium" })}
            </time>
          ) : null;

          return (
            <TableRow key={contract.id}>
              <TableCell className="font-medium text-ink-950">
                <Link
                  href={`/contracts/${contract.id}`}
                  className="rounded-[var(--radius-sm)] underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-brand-red-600"
                >
                  {contract.title || t("untitled")}
                </Link>
                <p className="mt-1 text-helper font-normal text-stone-600 md:hidden">
                  {type}
                  {type && date ? " · " : null}
                  {date}
                </p>
              </TableCell>
              <TableCell className="hidden md:table-cell">{type ?? "—"}</TableCell>
              <TableCell>
                <StatusBadge status={contract.status} className="whitespace-nowrap">
                  {tStatus(contract.status)}
                </StatusBadge>
              </TableCell>
              <TableCell className="hidden whitespace-nowrap md:table-cell">{date}</TableCell>
              {canManage && (
                <TableCell className="text-right">
                  <form action={archived ? restoreContractAction : archiveContractAction}>
                    <input type="hidden" name="contractId" value={contract.id} />
                    {archived ? (
                      <Button type="submit" variant="ghost" size="sm">
                        {t("actions.restore")}
                      </Button>
                    ) : (
                      <Button
                        type="submit"
                        variant="ghost"
                        size="sm"
                        className="w-9 px-0 text-stone-600"
                        aria-label={t("actions.archive")}
                      >
                        <Archive aria-hidden="true" />
                      </Button>
                    )}
                  </form>
                </TableCell>
              )}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

export { ContractsTable };

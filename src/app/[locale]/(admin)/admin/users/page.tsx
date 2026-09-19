import { setRequestLocale, getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/dashboard/page-header";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getAdminUsers } from "@/lib/admin/dal";

export default async function AdminUsersPage({ params }: PageProps<"/[locale]/admin/users">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("admin.users");
  const users = await getAdminUsers();

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("table.name")}</TableHead>
            <TableHead>{t("table.email")}</TableHead>
            <TableHead>{t("table.locale")}</TableHead>
            <TableHead>{t("table.joined")}</TableHead>
            <TableHead>{t("table.balance")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id}>
              <TableCell className="font-medium text-ink-950">{user.fullName}</TableCell>
              <TableCell>{user.email}</TableCell>
              <TableCell className="uppercase">{user.locale}</TableCell>
              <TableCell data-numeric>{new Date(user.createdAt).toLocaleDateString()}</TableCell>
              {/* Tire = satır, sayfaya bakan admin'in kendisi. Ondan ücret
                  alınmadığı için bakiyesi bir sınır değil; sayı basmak onu
                  başkalarınınkiyle aynı anlamda gösterirdi. Aynı işaret
                  src/lib/admin/audit.ts'teki actorLabel'da da kullanılıyor. */}
              <TableCell data-numeric>{user.balance ?? "—"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  );
}

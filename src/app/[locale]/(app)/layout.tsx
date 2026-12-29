import type { Metadata } from "next";

import { NOINDEX } from "@/lib/seo/noindex";
import { getCurrentUser, getRecentContracts, getWorkspaceContext } from "@/lib/dal";
import { logAppError } from "@/lib/dev/error-log";
import { Sidebar } from "@/components/dashboard/sidebar";
import { MobileNavDrawer } from "@/components/dashboard/mobile-nav-drawer";

/** Oturum arkası yüzey: dizine girmez (bkz. lib/seo/noindex.ts). */
export const metadata: Metadata = NOINDEX;

/**
 * design.md §7.1 — dashboard kabuğu. Auth kontrolü BURADA değil, dal.ts'teki
 * verifySession()'da yapılır (layout'lar istemci gezinmesinde yeniden render
 * olmaz, bu yüzden bir güvenlik sınırı olamaz — Next.js auth rehberi).
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [currentUser, { workspace, workspaces }] = await Promise.all([
    getCurrentUser(),
    getWorkspaceContext(),
  ]);

  // Menünün isteğe bağlı parçası: okunamazsa bölüm gizlenir, kabuk düşmez.
  const recentContracts = await getRecentContracts(workspace.id)
    .then((rows) => rows.map(({ id, title }) => ({ id, title })))
    .catch((error: unknown) => {
      logAppError("app layout: getRecentContracts", undefined, error instanceof Error ? error.message : undefined);
      return [];
    });

  const workspaceSummaries = workspaces.map((w) => ({
    id: w.id,
    name: w.name,
    isPersonal: w.isPersonal,
  }));

  return (
    <div className="flex min-h-dvh bg-paper-50">
      <Sidebar
        workspaces={workspaceSummaries}
        activeWorkspaceId={workspace.id}
        userName={currentUser.full_name}
        userEmail={currentUser.email}
        recentContracts={recentContracts}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center border-b border-stone-200 bg-paper-50 px-4 lg:hidden">
          <MobileNavDrawer
            workspaces={workspaceSummaries}
            activeWorkspaceId={workspace.id}
            userName={currentUser.full_name}
            userEmail={currentUser.email}
            recentContracts={recentContracts}
          />
        </header>
        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

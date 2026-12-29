
import { Link } from "@/i18n/navigation";
import { BrandLockup } from "@/components/brand/brand-lockup";
import { SidebarNavLinks } from "@/components/dashboard/sidebar-nav-links";
import { SidebarRecents, type RecentContract } from "@/components/dashboard/sidebar-recents";
import { WorkspaceSwitcher } from "@/components/dashboard/workspace-switcher";
import { UserMenu } from "@/components/dashboard/user-menu";

type WorkspaceSummary = { id: string; name: string; isPersonal: boolean };

/**
 * design.md §7.1 ortak sidebar (paper-100, açık yüzey). Yalnızca masaüstünde
 * görünür (`lg:flex`) — mobil karşılığı mobile-nav-drawer.tsx'te aynı
 * SidebarNavLinks ve SidebarRecents'i paylaşır.
 */
function Sidebar({
  workspaces,
  activeWorkspaceId,
  userName,
  userEmail,
  recentContracts,
}: {
  workspaces: WorkspaceSummary[];
  activeWorkspaceId: string;
  userName: string;
  userEmail: string;
  recentContracts: RecentContract[];
}) {
  return (
    <aside className="hidden bg-paper-100 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-stone-200">
      <div className="flex h-16 shrink-0 items-center px-4">
        <Link href="/contracts/new" className="text-card-title text-ink-950">
          <BrandLockup />
        </Link>
      </div>
      <div className="px-3">
        <WorkspaceSwitcher workspaces={workspaces} activeWorkspaceId={activeWorkspaceId} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
        <SidebarNavLinks />
        <SidebarRecents contracts={recentContracts} />
      </div>
      <div className="shrink-0 border-t border-stone-200 p-3">
        <UserMenu name={userName} email={userEmail} />
      </div>
    </aside>
  );
}

export { Sidebar };

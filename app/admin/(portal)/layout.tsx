import { cookies } from "next/headers";
import { AccessGate } from "@/components/admin/AccessGate";
import { AppSidebar } from "@/components/admin/AppSidebar";
import { PhoneNotice } from "@/components/admin/PhoneNotice";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { canEdit, portalTitle } from "@/lib/auth/roles";
import { requireAdmin } from "@/lib/auth/session";
import { unreadCount } from "@/lib/cms/inbox";

// Every page here reads the session, so the portal renders on each request.
export const instant = false;

// The portal's frame: shadcn's sidebar on the left, the page on the right.
// Anyone without an admin session is sent to sign in; each page and each
// action checks again on its own (lib/auth/session.ts), as this layout is not
// re-run on every navigation. AccessGate shows the "no access" dialog on the
// pages the user's roles don't let them change.
export default async function PortalLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireAdmin();
  const unread = await unreadCount();
  // The sidebar remembers whether it was folded (shadcn's sidebar_state cookie).
  const defaultOpen = (await cookies()).get("sidebar_state")?.value !== "false";
  return (
    <SidebarProvider
      defaultOpen={defaultOpen}
      className="adm-shell"
      // A 4rem rail fits the 40px section buttons when the sidebar is folded.
      style={{ "--sidebar-width": "16rem", "--sidebar-width-icon": "4rem" } as React.CSSProperties}
    >
      <AppSidebar unread={unread} isAdmin={canEdit(admin.roles, "admin")} title={portalTitle(admin.roles)} />
      <SidebarInset className="adm-inset">
        {/* Phones only: the sidebar is a hidden sheet there, so this opens it.
            On desktop the fold toggle sits in the sidebar's footer. */}
        <header className="adm-strip">
          <SidebarTrigger className="adm-trigger" />
        </header>
        <div className="adm-main">
          <AccessGate roles={admin.roles}>{children}</AccessGate>
        </div>
      </SidebarInset>
      <PhoneNotice />
    </SidebarProvider>
  );
}

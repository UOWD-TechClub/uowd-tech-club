import Link from "next/link";
import { AdminNav } from "@/components/admin/AdminNav";
import { AdminBrand } from "@/components/admin/Brand";
import { requireAdmin } from "@/lib/auth/session";
import { unreadCount } from "@/lib/cms/inbox";
import { signOut } from "../login/actions";

// Every page here reads the session, so the portal renders on each request.
export const instant = false;

// The portal's frame. Anyone without an admin session is sent to sign in;
// each page and each action checks again on its own (lib/auth/session.ts), as
// this layout is not re-run on every navigation.
export default async function PortalLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireAdmin();
  const unread = await unreadCount();
  return (
    <>
      <header className="adm-top">
        <div className="adm-bar">
          <AdminBrand />
          <AdminNav unread={unread} />
          <div className="adm-bar-end">
            <span className="adm-who" title={admin.email}>
              {admin.name}
            </span>
            <Link href="/" target="_blank" rel="noreferrer" className="adm-btn adm-btn-ghost adm-btn-sm">
              View site ↗
            </Link>
            <form action={signOut}>
              <button type="submit" className="adm-btn adm-btn-sm">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="adm-main">{children}</main>
    </>
  );
}

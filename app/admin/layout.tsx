import type { Metadata } from "next";
import { AdaptiveScrollbar } from "@/components/site/AdaptiveScrollbar";
import "@/components/admin/admin.css";
import "@/components/admin/sidebar.css";

// The admin portal sits outside the public site's (site) group, so it has
// none of the site's intro, cursor or header, but it does use the site's
// custom scrollbar (the browser's own is hidden in app/globals.css). It is
// never indexed.
export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin" },
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="adm" id="admin-content">
      <AdaptiveScrollbar contentId="admin-content" />
      {children}
    </div>
  );
}

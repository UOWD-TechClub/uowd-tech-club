import type { Metadata } from "next";
import { PhoneNotice } from "@/components/admin/PhoneNotice";
import { AdaptiveScrollbar } from "@/components/site/AdaptiveScrollbar";
import { DirectionalCursor } from "@/components/site/DirectionalCursor";
import "@/components/site/DirectionalCursor.css";
import "@/components/admin/admin.css";
import "@/components/admin/sidebar.css";

// The admin portal sits outside the public site's (site) group, so it has
// none of the site's intro or header, but it does use the site's custom
// cursor, with all its states, and its custom scrollbar (the browser's own is
// hidden in app/globals.css). It is never indexed.
export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin" },
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="adm" id="admin-content">
      <DirectionalCursor aboveDialogs />
      <AdaptiveScrollbar contentId="admin-content" />
      {children}
      {/* On phones this takes the place of everything above. */}
      <PhoneNotice />
    </div>
  );
}

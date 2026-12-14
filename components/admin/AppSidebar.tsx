"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  ExternalLink,
  Images,
  Inbox,
  LayoutDashboard,
  LogOut,
  Moon,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  Sun,
  Users,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { signOut } from "@/app/admin/login/actions";
import { useTheme } from "@/components/site/ThemeToggle";

export const ADMIN_LINKS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/teams", label: "Teams", icon: Users },
  { href: "/admin/events", label: "Events", icon: CalendarDays },
  { href: "/admin/news", label: "News", icon: Newspaper },
  { href: "/admin/gallery", label: "Gallery", icon: Images },
  { href: "/admin/inbox", label: "Inbox", icon: Inbox },
  { href: "/admin/admins", label: "Users", icon: ShieldCheck },
] as const;

// On the folded rail shadcn makes each button an !important 32px square;
// these (merged over its classes) make it 40px with the icon centred.
const RAIL = "group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:p-0! group-data-[collapsible=icon]:pl-[11px]!";

export function isCurrent(pathname: string, href: string) {
  return href === "/admin" ? pathname === href : pathname.startsWith(href);
}

/** The portal's navigation: shadcn's sidebar in the brand's look. It folds
 *  to an icon rail on desktop (Ctrl/⌘ B, the rail or the trigger) and opens
 *  as a sheet on phones. */
export function AppSidebar({ unread, isAdmin, title }: {
  unread: number;
  /** Only admins get Settings. */
  isAdmin: boolean;
  /** The word after "UTC_" in the wordmark: the user's role (lib/auth/roles.ts portalTitle). */
  title: string;
}) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile, state, toggleSidebar } = useSidebar();
  // On a phone the sheet closes once a section is picked.
  const close = () => isMobile && setOpenMobile(false);
  // The fold toggle sits beside the wordmark (alone on the folded rail); in
  // the phone sheet it closes the sheet.
  const folded = !isMobile && state === "collapsed";
  const toggleLabel = isMobile ? "Close menu" : folded ? "Expand sidebar" : "Collapse sidebar";
  const ToggleIcon = folded ? PanelLeftOpen : PanelLeftClose;
  // The same light/dark setting as the website's navbar switch.
  const [theme, setTheme] = useTheme();
  const themeLabel = theme === "dark" ? "Light mode" : "Dark mode";
  const settingsCurrent = isCurrent(pathname, "/admin/settings");

  return (
    <Sidebar collapsible="icon" className="adm-side">
      <SidebarHeader className="adm-side-head">
        <Link
          href="/admin"
          className="adm-side-brand"
          // Words longer than "Admin" (Gallery, Editor) get a smaller size so they fit beside the toggle.
          data-long={title.length > 5 ? "" : undefined}
          aria-label={`UTC ${title} portal home`}
          onClick={close}
        >
          <span className="adm-brand-mark">
            <span className="adm-side-brand-full">UTC</span>
            <span className="adm-brand-underscore" aria-hidden="true" />
          </span>
          <span className="adm-side-brand-word">{title}</span>
        </Link>
        <button type="button" className="adm-side-toggle" onClick={toggleSidebar} aria-label={toggleLabel} title={toggleLabel}>
          <ToggleIcon aria-hidden="true" />
        </button>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="adm-side-menu" aria-label="Admin sections">
              {ADMIN_LINKS.map(({ href, label, icon: Icon }) => {
                const current = isCurrent(pathname, href);
                const badge = href === "/admin/inbox" && unread > 0;
                return (
                  <SidebarMenuItem key={href}>
                    <SidebarMenuButton
                      asChild
                      isActive={current}
                      tooltip={{ children: label, className: "adm-side-tip", sideOffset: 10 }}
                      className={`adm-side-link ${RAIL}`}
                    >
                      <Link href={href} aria-current={current ? "page" : undefined} onClick={close}>
                        <Icon aria-hidden="true" />
                        <span>{label}</span>
                      </Link>
                    </SidebarMenuButton>
                    {badge && (
                      <SidebarMenuBadge className="adm-side-badge" aria-label={`${unread} unread`}>
                        {unread}
                      </SidebarMenuBadge>
                    )}
                    {badge && <span className="adm-side-dot" aria-hidden="true" />}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Settings (admins only), the theme switch and View site, then a rule, then Sign out. */}
      <SidebarFooter className="adm-side-foot adm-side-foot-top">
        <SidebarMenu>
          {isAdmin && (
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={settingsCurrent}
                tooltip={{ children: "Settings", className: "adm-side-tip", sideOffset: 10 }}
                className={`adm-side-link ${RAIL}`}
              >
                <Link href="/admin/settings" aria-current={settingsCurrent ? "page" : undefined} onClick={close}>
                  <Settings aria-hidden="true" />
                  <span>Settings</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
          <SidebarMenuItem>
            {/* Both icons and labels are drawn and CSS shows the pair for the
                current theme (sidebar.css), so the first paint is right before
                hydration, as with the navbar's switch. */}
            <SidebarMenuButton
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              tooltip={{ children: themeLabel, className: "adm-side-tip", sideOffset: 10 }}
              className={`adm-side-link adm-side-theme ${RAIL}`}
            >
              <Moon aria-hidden="true" className="adm-side-theme-light" />
              <Sun aria-hidden="true" className="adm-side-theme-dark" />
              <span className="adm-side-theme-light">Dark mode</span>
              <span className="adm-side-theme-dark">Light mode</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              tooltip={{ children: "View site", className: "adm-side-tip", sideOffset: 10 }}
              className={`adm-side-link ${RAIL}`}
            >
              <Link href="/" target="_blank" rel="noreferrer">
                <ExternalLink aria-hidden="true" />
                <span>View site</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarFooter className="adm-side-foot">
        <SidebarMenu>
          <SidebarMenuItem>
            <form action={signOut}>
              <SidebarMenuButton
                type="submit"
                tooltip={{ children: "Sign out", className: "adm-side-tip", sideOffset: 10 }}
                className={`adm-side-link adm-side-signout ${RAIL}`}
              >
                <LogOut aria-hidden="true" />
                <span>Sign out</span>
              </SidebarMenuButton>
            </form>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}

// Who may change what in the admin portal. Each user has one or more roles;
// a role lets them change one section of the portal, and "admin" lets them
// change every section, the Users page included. Anyone signed in can still
// open and read every page. Shared by the server (which enforces it in every
// action) and the browser (which shows the "no access" dialog).

export const ROLES = ["admin", "teams", "events", "news", "gallery", "inbox"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  teams: "Teams",
  events: "Events",
  news: "News",
  gallery: "Gallery",
  inbox: "Inbox",
};

export const ROLE_HINTS: Record<Role, string> = {
  admin: "Everything, including users",
  teams: "The Teams page",
  events: "Events",
  news: "News and its highlights",
  gallery: "The gallery",
  inbox: "Contact messages",
};

/** The portal page each role looks after. The overview belongs to no one: it has nothing to change. */
export const SECTION_PATHS: Record<Role, string> = {
  admin: "/admin/admins",
  teams: "/admin/teams",
  events: "/admin/events",
  news: "/admin/news",
  gallery: "/admin/gallery",
  inbox: "/admin/inbox",
};

const isRole = (value: unknown): value is Role => (ROLES as readonly unknown[]).includes(value);

/** Roles as stored ("events,news"), cleaned: unknown names dropped, and "admin" alone when it is there. */
export function parseRoles(value: string | null | undefined): Role[] {
  const roles = ROLES.filter((role) => String(value ?? "").split(",").map((part) => part.trim()).includes(role));
  return roles.includes("admin") ? ["admin"] : roles;
}

/** The roles picked in a form's `roles` checkboxes, as parseRoles cleans them. */
export function rolesFrom(values: unknown[]): Role[] {
  return parseRoles(values.filter(isRole).join(","));
}

export function canEdit(roles: readonly Role[], section: Role): boolean {
  return roles.includes("admin") || roles.includes(section);
}

/** The word after "UTC_" in the portal's sidebar wordmark: the role the user
 *  signed in with ("Events" for UTC_ EVENTS), "Admin" for admins, "Editor"
 *  for someone with several sections and "Viewer" for someone with none. */
export function portalTitle(roles: readonly Role[]): string {
  if (roles.includes("admin")) return ROLE_LABELS.admin;
  if (roles.length === 1) return ROLE_LABELS[roles[0]];
  return roles.length ? "Editor" : "Viewer";
}

/** The section a portal path belongs to, or null for the overview. */
export function sectionOf(pathname: string): Role | null {
  for (const role of ROLES) {
    const path = SECTION_PATHS[role];
    if (pathname === path || pathname.startsWith(`${path}/`)) return role;
  }
  return null;
}

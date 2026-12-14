/** Client-safe navigation config shared by header, breadcrumbs, back links and quick actions. */

export type NavRole = "superadmin" | "admin" | "io";

export type NavIconKey =
  | "home"
  | "search"
  | "verification"
  | "criminals"
  | "transfer"
  | "officers"
  | "admin"
  | "add"
  | "alert";

export type NavItem = {
  href: string;
  label: string;
  icon: NavIconKey;
  /** Roles that see this item. */
  roles: NavRole[];
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home", icon: "home", roles: ["superadmin", "admin", "io"] },
  { href: "/search", label: "Search", icon: "search", roles: ["superadmin", "admin", "io"] },
  {
    href: "/verification",
    label: "Verification",
    icon: "verification",
    roles: ["superadmin", "admin", "io"],
  },
  { href: "/criminals", label: "Criminals", icon: "criminals", roles: ["superadmin", "admin"] },
  { href: "/transfer", label: "Transfer", icon: "transfer", roles: ["admin"] },
  {
    href: "/investigation-officers",
    label: "Officers",
    icon: "officers",
    roles: ["superadmin", "admin"],
  },
  { href: "/admin", label: "Admin", icon: "admin", roles: ["superadmin"] },
];

export function navItemsFor(role: NavRole): NavItem[] {
  return NAV_ITEMS.filter((item) => item.roles.includes(role));
}

export function isNavActive(href: string, pathname: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export type QuickAction = NavItem;

/** "+ Quick actions" menu in the header. */
export function quickActionsFor(role: NavRole): QuickAction[] {
  const all: QuickAction[] = [
    { href: "/search", label: "Search criminals", icon: "search", roles: ["superadmin", "admin", "io"] },
    {
      href: "/verification?status=overdue",
      label: "Overdue verifications",
      icon: "alert",
      roles: ["superadmin", "admin", "io"],
    },
    { href: "/criminals?add=1", label: "Add criminal record", icon: "add", roles: ["superadmin", "admin"] },
    { href: "/transfer", label: "Transfer a record", icon: "transfer", roles: ["admin"] },
    {
      href: "/investigation-officers",
      label: "Manage officers",
      icon: "officers",
      roles: ["superadmin", "admin"],
    },
  ];
  return all.filter((item) => item.roles.includes(role));
}

/** Titles for known routes (used by breadcrumbs and back links). */
const ROUTE_LABELS: Record<string, string> = {
  "/search": "Search",
  "/verification": "Verification",
  "/criminals": "Criminal Management",
  "/transfer": "Transfer",
  "/investigation-officers": "Investigation Officers",
  "/admin": "Admin Control",
  "/admin/users": "Admin Management",
  "/admin/case-types": "Case Types",
  "/admin/verification": "Verification Settings",
  "/admin/police-stations": "Police Stations",
};

export type Crumb = { label: string; href?: string };

/**
 * Trail for the current page, starting with Home. The last crumb has no href.
 * `detailLabel` names a dynamic record page (e.g. the person's name).
 */
export function breadcrumbTrail(
  pathname: string,
  role: NavRole,
  detailLabel?: string | null
): Crumb[] {
  if (pathname === "/") return [{ label: "Home" }];

  const trail: Crumb[] = [{ label: "Home", href: "/" }];
  const segments = pathname.split("/").filter(Boolean);

  // Record details: reached from Criminal Management, or from Search for IOs.
  if (segments[0] === "criminals" && segments.length >= 2) {
    trail.push(
      role === "io"
        ? { label: "Search", href: "/search" }
        : { label: ROUTE_LABELS["/criminals"]!, href: "/criminals" }
    );
    trail.push({ label: detailLabel?.trim() || "Record details" });
    return trail;
  }

  let current = "";
  segments.forEach((segment, index) => {
    current += `/${segment}`;
    const label = ROUTE_LABELS[current] ?? segment.replace(/-/g, " ");
    const last = index === segments.length - 1;
    trail.push(last ? { label } : { label, href: current });
  });
  return trail;
}

/** Where "Back" goes for a nested page, or null on top-level pages. */
export function backTarget(pathname: string, role: NavRole): { href: string; label: string } | null {
  const trail = breadcrumbTrail(pathname, role);
  if (trail.length <= 2) return null;
  const parent = trail[trail.length - 2]!;
  if (!parent.href) return null;
  return { href: parent.href, label: `← ${parent.label}` };
}

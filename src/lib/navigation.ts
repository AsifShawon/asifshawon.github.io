/**
 * The one place navigation destinations are declared.
 *
 * Desktop (`menu.tsx`), mobile (`mobileMenu.tsx`) and the sitemap all read
 * from here, so the two menus can never drift apart again.
 */

export interface NavItem {
  href: string;
  label: string;
  /** Header-only: the Blog item swaps in the editorial mega-menu on desktop. */
  hasMegaMenu?: boolean;
}

export const navigationItems: NavItem[] = [
  { href: "/projects", label: "Projects" },
  { href: "/progress", label: "Progress" },
  { href: "/aboutme", label: "About" },
  { href: "/tools", label: "Tools" },
  { href: "/blog", label: "Blog", hasMegaMenu: true },
  { href: "/contact", label: "Contact" },
];

/** Secondary blog destinations, surfaced in the mobile sheet and the sitemap. */
export const writingItems: NavItem[] = [
  { href: "/blog", label: "Blog home" },
  { href: "/blog/archive", label: "All writing" },
];

/**
 * Active-state matcher. `/` only matches exactly; every other route also
 * matches its sub-paths so `/blog/some-post` still highlights "Blog".
 */
export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

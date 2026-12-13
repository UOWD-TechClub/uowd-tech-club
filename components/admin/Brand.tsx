import Link from "next/link";

/** The "UTC_ ADMIN" wordmark: the logo's underscore drawn as a bar. */
export function AdminBrand({ href = "/admin" }: { href?: string }) {
  return (
    <Link href={href} className="adm-brand" aria-label="UTC admin portal home">
      <span className="adm-brand-mark">
        UTC<span className="adm-brand-underscore" aria-hidden="true" />
      </span>
      <span>Admin</span>
    </Link>
  );
}

/** A page heading in the brand's style, ending in the underscore bar. */
export function AdminTitle({ children, as: Tag = "h1" }: { children: React.ReactNode; as?: "h1" | "h2" }) {
  return (
    <Tag className={Tag === "h1" ? "adm-title" : "adm-subtitle"}>
      {children}
      <span className="adm-title-underscore" aria-hidden="true" />
    </Tag>
  );
}

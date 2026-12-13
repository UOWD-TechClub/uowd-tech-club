/** A page heading in the brand's style, ending in the underscore bar. */
export function AdminTitle({ children, as: Tag = "h1" }: { children: React.ReactNode; as?: "h1" | "h2" }) {
  return (
    <Tag className={Tag === "h1" ? "adm-title" : "adm-subtitle"}>
      {children}
      <span className="adm-title-underscore" aria-hidden="true" />
    </Tag>
  );
}

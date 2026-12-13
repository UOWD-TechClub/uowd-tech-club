import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminBrand } from "@/components/admin/Brand";
import { LoginForm } from "@/components/admin/LoginForm";
import { getAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Sign in" };

// Reads the session cookie on every visit.
export const instant = false;

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <main className="adm-login">
      <div className="adm-login-card">
        <AdminBrand href="/admin/login" />
        <h1>Sign in</h1>
        <p className="adm-note">The admin portal is for UOWD Tech Club admins only.</p>
        <LoginForm />
        <Link href="/" className="adm-login-back">← Back to the website</Link>
      </div>
    </main>
  );
}

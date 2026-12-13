import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { ThemedImage } from "@/components/site/ThemedImage";
import { getAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Sign in" };

// Reads the session cookie on every visit.
export const instant = false;

// One screen, two halves: the club in a cobalt-tinted photo on the left, and
// the sign-in panel, which slides in from the right as the page loads
// (design/admin-login-variations/01-split-photo-sign-in.png).
export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <main className="adm-login">
      <section className="adm-login-photo" aria-hidden="true">
        {/* Swaps to the photo's night-graded copy in the dark theme. */}
        <ThemedImage
          src="/images/hero/utc-hero-hackathon.avif"
          alt=""
          fill
          priority
          sizes="(max-width: 900px) 100vw, 55vw"
          className="adm-login-photo-img"
        />
        <div className="adm-login-photo-tint" />
        <div className="adm-login-photo-copy">
          <p className="adm-login-photo-title">
            <span>Built by</span>
            <span>
              students<span className="adm-login-cursor" />
            </span>
          </p>
          <p className="adm-login-photo-caption">&gt;_ Admin portal // UOWD Tech Club</p>
        </div>
      </section>

      <section className="adm-login-panel" aria-labelledby="adm-login-title">
        <div className="adm-login-inner">
          <p className="adm-login-brand adm-login-step">
            UTC<span className="adm-brand-underscore" aria-hidden="true" /> Admin
          </p>
          <h1 id="adm-login-title" className="adm-login-step">Sign in</h1>
          <p className="adm-login-note adm-login-step">For UOWD Tech Club admins only.</p>
          <LoginForm />
          <Link href="/" className="adm-login-back adm-login-step">
            <span aria-hidden="true">←</span> Back to the website
          </Link>
        </div>
      </section>
    </main>
  );
}

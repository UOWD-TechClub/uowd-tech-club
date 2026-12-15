import Link from "next/link";

/**
 * All that a phone shows of the admin portal, the sign-in page included: a box
 * asking for a desktop or laptop. Plain CSS (.adm-phone in admin.css) swaps it
 * in for the page, so it is there from the first paint and nothing shows
 * behind it. It looks like the "no access" dialog (AccessGate.tsx).
 */
export function PhoneNotice() {
  return (
    <div className="adm-phone">
      <section className="adm-noaccess-box" aria-labelledby="adm-phone-title">
        <span className="adm-noaccess-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
            <rect x="4.5" y="5" width="15" height="10.5" />
            <path d="M2.5 19.5h19" />
          </svg>
        </span>
        <h1 id="adm-phone-title" className="adm-noaccess-title">
          Use a bigger screen
          <span className="adm-title-underscore" aria-hidden="true" />
        </h1>
        <p className="adm-noaccess-text">View the admin dashboard on a desktop or laptop for the best experience.</p>
        <Link href="/" className="adm-btn adm-phone-back">
          Back to the website
        </Link>
      </section>
    </div>
  );
}

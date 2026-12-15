"use client";

import { useEffect, useRef } from "react";

// Phones upright (the width the portal's sidebar folds away at, see
// hooks/use-mobile.ts) and on their side.
const PHONE = "(max-width: 767px), (pointer: coarse) and (max-height: 500px)";

const SEEN = "utc-admin-phone-notice";

/** Storage can be blocked; the notice then just shows on every load. */
function seen() {
  try {
    return sessionStorage.getItem(SEEN) !== null;
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    sessionStorage.setItem(SEEN, "1");
  } catch {
    // Nothing to remember it in.
  }
}

/**
 * On a phone, a dialog suggesting a desktop or laptop as the portal opens.
 * Once closed it stays away until the browser tab is closed. It looks like the
 * "no access" dialog (AccessGate.tsx) and shares its styles.
 */
export function PhoneNotice() {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const box = dialog.current;
    if (box && !box.open && window.matchMedia(PHONE).matches && !seen()) box.showModal();
  }, []);

  const close = () => dialog.current?.close();

  return (
    <dialog
      ref={dialog}
      className="adm-noaccess"
      aria-labelledby="adm-phone-title"
      aria-describedby="adm-phone-text"
      onClose={markSeen}
      // A tap on the dimmed page around the box closes it too.
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="adm-noaccess-box">
        <button type="button" className="adm-noaccess-close" aria-label="Close" onClick={close}>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <span className="adm-noaccess-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
            <rect x="4.5" y="5" width="15" height="10.5" />
            <path d="M2.5 19.5h19" />
          </svg>
        </span>
        <h2 id="adm-phone-title" className="adm-noaccess-title">
          Use a bigger screen
          <span className="adm-title-underscore" aria-hidden="true" />
        </h2>
        <p id="adm-phone-text" className="adm-noaccess-text">
          View the admin dashboard on a desktop or laptop for the best experience.
        </p>
        <button type="button" className="adm-btn adm-phone-continue" onClick={close}>
          Continue on phone
        </button>
      </div>
    </dialog>
  );
}

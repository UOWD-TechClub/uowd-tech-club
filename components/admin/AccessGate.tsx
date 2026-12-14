"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useEffectEvent, useRef, useState, type SyntheticEvent } from "react";
import { canEdit, ROLE_LABELS, sectionOf, type Role } from "@/lib/auth/roles";

/** A form that is the user's own business on any page (their name and password) carries this. */
export const ALWAYS_ALLOWED = "data-always-allowed";

const show = (box: HTMLDialogElement | null) => {
  if (box && !box.open) box.showModal();
};

const hasFiles = (data: DataTransfer | null) => Boolean(data && [...data.types].includes("Files"));

/**
 * Wraps every portal page. On a page that none of the user's roles may
 * change, a dialog says so as the page opens, and again whenever they try to
 * save, publish, delete or upload there: the attempt is stopped in the
 * browser before it is sent. The page itself stays readable. The server
 * refuses such changes on its own as well (requireRole in
 * lib/auth/session.ts), sending the browser back here with ?denied, which
 * opens the dialog too.
 */
export function AccessGate({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const section = sectionOf(pathname);
  // The page the server last refused a change on: its roles were taken away
  // after the portal loaded, so it locks now, before the refreshed roles come.
  const [refusedOn, setRefusedOn] = useState<string | null>(null);
  const locked = (section !== null && !canEdit(roles, section)) || refusedOn === pathname;
  const dialog = useRef<HTMLDialogElement>(null);

  const open = () => show(dialog.current);

  const refused = () => {
    setRefusedOn(pathname);
    open();
    // The layout's roles are from when the portal loaded: fetch them again.
    router.refresh();
  };

  // Each time a locked page is opened (not on its own query changes, like
  // opening a message or a lightbox).
  useEffect(() => {
    if (locked) show(dialog.current);
  }, [locked, pathname]);

  // Stops the change before React runs the form's action or the editor's
  // own handler: these listen in the capture phase, ahead of both, and React
  // carries them through the lightboxes' portals too.
  const stop = (event: SyntheticEvent) => {
    event.preventDefault();
    event.stopPropagation();
    open();
  };
  const handlers = locked
    ? {
        onSubmitCapture: (event: SyntheticEvent<HTMLElement>) => {
          if (!(event.target as HTMLElement).closest(`[${ALWAYS_ALLOWED}]`)) stop(event);
        },
        // A save, publish or delete button (before any "are you sure?"), or
        // picking an image to upload.
        onClickCapture: (event: SyntheticEvent<HTMLElement>) => {
          const target = event.target as HTMLElement;
          if (target instanceof HTMLInputElement && target.type === "file") return stop(event);
          const button = target.closest("button, input[type=submit]") as HTMLButtonElement | HTMLInputElement | null;
          if (button?.type === "submit" && button.form && !button.form.closest(`[${ALWAYS_ALLOWED}]`)) stop(event);
        },
        // Dropping or pasting an image file (moving tiles around stays possible).
        onDropCapture: (event: React.DragEvent) => {
          if (hasFiles(event.dataTransfer)) stop(event);
        },
        onPasteCapture: (event: React.ClipboardEvent) => {
          if (hasFiles(event.clipboardData)) stop(event);
        },
      }
    : {};

  return (
    <div className="adm-gate" {...handlers}>
      {children}
      {locked && (
        <dialog
          ref={dialog}
          className="adm-noaccess"
          aria-labelledby="adm-noaccess-title"
          aria-describedby="adm-noaccess-text"
          // A click on the dimmed page around the box closes it too.
          onClick={(event) => {
            if (event.target === event.currentTarget) event.currentTarget.close();
          }}
        >
          <div className="adm-noaccess-box">
            <button type="button" className="adm-noaccess-close" aria-label="Close" onClick={() => dialog.current?.close()}>
              <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            <span className="adm-noaccess-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
                <rect x="4.5" y="10.5" width="15" height="10" />
                <path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" />
              </svg>
            </span>
            <h2 id="adm-noaccess-title" className="adm-noaccess-title">
              No access
              <span className="adm-title-underscore" aria-hidden="true" />
            </h2>
            <p id="adm-noaccess-text" className="adm-noaccess-text">
              You don&apos;t have access to change or update the content here.
            </p>
            <p className="adm-noaccess-note">
              {roles.length
                ? `You can make changes in: ${roles.map((role) => ROLE_LABELS[role]).join(", ")}.`
                : "Your account has no roles yet."}{" "}
              Ask an admin if you need more.
            </p>
          </div>
        </dialog>
      )}
      <Suspense fallback={null}>
        <OnDenied onDenied={refused} />
      </Suspense>
    </div>
  );
}

/** The server turned a change away (?denied=<time>): the dialog opens again. */
function OnDenied({ onDenied }: { onDenied: () => void }) {
  const denied = useSearchParams().get("denied");
  const handle = useEffectEvent(onDenied);
  // Once per refusal: each carries its own time.
  useEffect(() => {
    if (denied) handle();
  }, [denied]);
  return null;
}

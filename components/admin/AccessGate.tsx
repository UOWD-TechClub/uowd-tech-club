"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useEffectEvent, useRef, useState, type SyntheticEvent } from "react";
import { canEdit, ROLE_LABELS, sectionOf, type Role } from "@/lib/auth/roles";

/** A form that is the user's own business on any page (their name and password) carries this. */
export const ALWAYS_ALLOWED = "data-always-allowed";

/**
 * A control for looking around rather than changing anything (a search, a
 * filter, a tab, a lightbox's ×, opening an item to read it) carries this, so
 * it keeps working on a page the user can only view.
 */
export const VIEWING = "data-viewing";

const FREE = `[${VIEWING}], [${ALWAYS_ALLOWED}]`;

const show = (box: HTMLDialogElement | null) => {
  if (box && !box.open) box.showModal();
};

/** The event is on something that stays usable on a view-only page. */
const isFree = (target: EventTarget | null) => !(target instanceof Element) || Boolean(target.closest(FREE));

const TEXT_TYPES = new Set(["text", "search", "email", "url", "tel", "password"]);

/** A field that is typed into: its text can still be selected and copied. */
const isTextField = (el: Element) =>
  el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && TEXT_TYPES.has(el.type)) || (el instanceof HTMLElement && el.isContentEditable);

/** A dropdown, a date or a number: changed by a click or a key, not by typing text. */
const isPicker = (el: Element) => el instanceof HTMLSelectElement || (el instanceof HTMLInputElement && !isTextField(el) && el.type !== "hidden");

const CONTROLS = "button, input, select, textarea, [contenteditable]";

/** The field or button an event is on, when it is one that changes the page; a label counts as its field. */
function controlOf(target: EventTarget | null): Element | null {
  if (!(target instanceof Element) || isFree(target)) return null;
  const control = target.closest(CONTROLS) ?? target.closest("label")?.control ?? null;
  return control && !isFree(control) ? control : null;
}

/** Keys that only move around a page: they never change a field. */
const MOVING_KEYS = new Set(["Tab", "Shift", "Control", "Alt", "Meta", "CapsLock", "Escape"]);

/**
 * Wraps every portal page. On a page that none of the user's roles may
 * change, a dialog says so as the page opens, and once it is closed the page
 * is view-only: it can be read, searched, filtered and its items opened, but
 * no field or editing button can even be clicked into, and any change at all
 * (typing in a field, a dropdown, a toggle, a button that adds, removes or
 * saves something, dragging, dropping or pasting) is stopped
 * in the browser before it happens and the dialog opens again. Controls for
 * looking around are marked with VIEWING; everything else counts as a change.
 * The server refuses such changes on its own as well (requireRole in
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
  const gate = useRef<HTMLDivElement>(null);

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

  // Typing, deleting, pasting, cutting, dropping text and undoing in a field
  // all arrive as a beforeinput first, which React has no handler for.
  useEffect(() => {
    const box = gate.current;
    if (!locked || !box) return;
    const typing = (event: Event) => {
      if (isFree(event.target)) return;
      event.preventDefault();
      show(dialog.current);
    };
    box.addEventListener("beforeinput", typing, true);
    return () => box.removeEventListener("beforeinput", typing, true);
  }, [locked]);

  // These listen in the capture phase, ahead of React's own handlers and the
  // form's action, and React carries them into the lightboxes too.
  const stop = (event: SyntheticEvent) => {
    event.preventDefault();
    event.stopPropagation();
    open();
  };
  const handlers = locked
    ? {
        onSubmitCapture: (event: SyntheticEvent<HTMLElement>) => {
          if (!isFree(event.target)) stop(event);
        },
        // Any field, button (before its "are you sure?"), toggle, file
        // picker, dropdown or date that is not for looking around: the press
        // doesn't focus it or open it, and the click brings up the dialog.
        onClickCapture: (event: SyntheticEvent<HTMLElement>) => {
          if (controlOf(event.target)) stop(event);
        },
        onMouseDownCapture: (event: React.MouseEvent<HTMLElement>) => {
          if (controlOf(event.target)) event.preventDefault();
        },
        onKeyDownCapture: (event: React.KeyboardEvent<HTMLElement>) => {
          const target = event.target as Element;
          if (isFree(target)) {
            // Enter in a search that sits inside an editor's form would send
            // that form: here it does nothing.
            const form = (target as HTMLInputElement).form;
            if (event.key === "Enter" && target instanceof HTMLInputElement && form && !isFree(form)) event.preventDefault();
            return;
          }
          // Arrow keys on a dropdown, a date or a drag handle change it.
          if ((isPicker(target) || target.closest("[draggable=true]")) && !MOVING_KEYS.has(event.key)) stop(event);
        },
        // A field's change that got through anyway (an input method, say)
        // never reaches its handler, so the field keeps its value.
        onChangeCapture: (event: SyntheticEvent<HTMLElement>) => {
          if (!isFree(event.target)) event.stopPropagation();
        },
        onPasteCapture: (event: React.ClipboardEvent<HTMLElement>) => {
          if (!isFree(event.target)) stop(event);
        },
        // Dropping an image or text, and dragging tiles or photos to move them.
        onDropCapture: (event: React.DragEvent<HTMLElement>) => {
          if (!isFree(event.target)) stop(event);
        },
        onDragStartCapture: (event: React.DragEvent<HTMLElement>) => {
          const target = event.target as Element;
          if (!isFree(target) && target.closest?.("[draggable=true]")) stop(event);
        },
      }
    : {};

  return (
    <div ref={gate} className="adm-gate" {...handlers}>
      {children}
      {locked && (
        <dialog
          ref={dialog}
          className="adm-noaccess"
          aria-labelledby="adm-noaccess-title"
          aria-describedby="adm-noaccess-text"
          data-viewing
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

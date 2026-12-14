"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { UtcMark } from "@/components/brand/UtcMark";
import { MENU_TEAMS } from "./teamMenuItems";
import type { MenuTeamKey } from "./teamMenuItems";
import "./TeamMenu.css";

// Phones start with the menu closed (see TeamMenu.css), so it doesn't sit on
// the group photo until someone asks for it.
const CLOSED_BY_DEFAULT = "(max-width: 700px)";

function subscribeToScreen(onChange: () => void) {
  const query = window.matchMedia(CLOSED_BY_DEFAULT);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const startsClosed = () => window.matchMedia(CLOSED_BY_DEFAULT).matches;

// The back-to-top octagon shows once the page is scrolled this far down.
const TOP_BUTTON_AFTER = 0.5; // of the screen's height

// Icons on a 24-unit grid, drawn as outlines in the button's ink colour.
const ICONS: Record<MenuTeamKey, ReactNode> = {
  core: (
    <>
      <path d="M12 2.8 20 7.4v9.2l-8 4.6-8-4.6V7.4Z" />
      <circle cx="12" cy="12" r="2.6" className="utc-team-menu__solid" />
    </>
  ),
  programming: <path d="M8 6.5 2.5 12 8 17.5M16 6.5l5.5 5.5-5.5 5.5M14 4l-4 16" />,
  ai: (
    <>
      <rect x="6" y="6" width="12" height="12" rx="1.5" />
      <path d="M9.5 2.5V6M14.5 2.5V6M9.5 18v3.5M14.5 18v3.5M2.5 9.5H6M2.5 14.5H6M18 9.5h3.5M18 14.5h3.5" />
      <path
        d="M12 8.6q.55 2.85 3.4 3.4-2.85.55-3.4 3.4-.55-2.85-3.4-3.4 2.85-.55 3.4-3.4Z"
        className="utc-team-menu__solid"
      />
    </>
  ),
  cyber: (
    <>
      <path d="M12 2.5 19.5 5.5v5.8c0 4.6-3.2 8.3-7.5 10.2-4.3-1.9-7.5-5.6-7.5-10.2V5.5Z" />
      <rect x="9" y="11" width="6" height="5" rx="0.6" className="utc-team-menu__solid" />
      <path d="M10.2 11V9.6a1.8 1.8 0 0 1 3.6 0V11" />
    </>
  ),
  events: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="1.8" />
      <path d="M3 10h18M8 2.8v4.4M16 2.8v4.4" />
      <path
        d="M12 12.3l.76 2.05 2.19.09-1.71 1.36.58 2.11L12 16.7l-1.82 1.21.58-2.11-1.71-1.36 2.19-.09Z"
        className="utc-team-menu__solid"
      />
    </>
  ),
  media: (
    <>
      <path d="M4 7.5h3.2l1.8-2.7h6l1.8 2.7H20a1.5 1.5 0 0 1 1.5 1.5v9.5A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5V9A1.5 1.5 0 0 1 4 7.5Z" />
      <circle cx="12" cy="13.5" r="3.6" />
    </>
  ),
  projects: (
    <>
      <path d="M13.59 4.88 14.21 4.67 14.38 3 16.62 3 16.79 4.67 17.41 4.88 18.01 5.17 19.31 4.11 20.89 5.69 19.83 6.99 20.12 7.59 20.33 8.21 22 8.38 22 10.62 20.33 10.79 20.12 11.41 19.83 12.01 20.89 13.31 19.31 14.89 18.01 13.83 17.41 14.12 16.79 14.33 16.62 16 14.38 16 14.21 14.33 13.59 14.12 12.99 13.83 11.69 14.89 10.11 13.31 11.17 12.01 10.88 11.41 10.67 10.79 9 10.62 9 8.38 10.67 8.21 10.88 7.59 11.17 6.99 10.11 5.69 11.69 4.11 12.99 5.17Z" />
      <circle cx="15.5" cy="9.5" r="2" />
      {/* Filled with the button colour, so the wrench sits in front of the gear. */}
      <path
        d="M7.64 9.97 16.43 18.76 16.97 19.12 17.6 19.25 18.23 19.12 18.76 18.76 19.12 18.23 19.25 17.6 19.12 16.97 18.76 16.43 9.97 7.64 10.25 6.65 10.28 5.62 10.07 4.61 9.62 3.68 8.96 2.88 8.14 2.27 7.19 1.87 6.17 1.7 5.14 1.79 4.16 2.11 7.52 5.47 5.47 7.52 2.11 4.16 1.79 5.14 1.7 6.17 1.87 7.19 2.27 8.14 2.88 8.96 3.68 9.62 4.61 10.07 5.62 10.28 6.65 10.25Z"
        className="utc-team-menu__knockout"
      />
    </>
  ),
  research: (
    <>
      <circle cx="10" cy="10" r="7.2" />
      <path d="M15.2 15.2 21 21" />
      <path d="M6.6 8.8h1.8l3.8-2.4v7.2l-3.8-2.4H6.6Z" className="utc-team-menu__solid" />
    </>
  ),
};

/**
 * The hero's team menu: an octagonal >_UTC button in the corner that opens a
 * column of octagonal team buttons upwards along the right-hand edge.
 */
export function TeamMenu() {
  // null until the button is first pressed: until then the CSS opens or
  // closes the menu by screen size, so the server render needn't know it.
  const [open, setOpen] = useState<boolean | null>(null);
  const closedByDefault = useSyncExternalStore(subscribeToScreen, startsClosed, () => false);
  const isOpen = open ?? !closedByDefault;
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > window.innerHeight * TOP_BUTTON_AFTER);
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  function backToTop() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    if (location.hash) history.pushState(null, "", location.pathname + location.search);
  }

  function jump(event: MouseEvent<HTMLAnchorElement>, target: string) {
    const heading = document.getElementById(target);
    if (!heading) return;
    event.preventDefault();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    heading.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    history.pushState(null, "", `#${target}`);
  }

  return (
    <nav className="utc-team-menu" aria-label="Jump to a team" data-open={open === null ? "auto" : String(open)}>
      <ul id="utc-team-menu-list" className="utc-team-menu__list" inert={!isOpen}>
        {MENU_TEAMS.map(({ key, label, target }, index) => (
          // --step counts up from the button, so the nearest team moves first.
          <li key={key} style={{ "--step": MENU_TEAMS.length - index } as CSSProperties}>
            <a href={`#${target}`} className="utc-team-menu__team" onClick={(event) => jump(event, target)}>
              <svg viewBox="0 0 24 24" className="utc-team-menu__icon" aria-hidden="true">
                {ICONS[key]}
              </svg>
              <span className="utc-team-menu__tag">{label}</span>
            </a>
          </li>
        ))}
      </ul>

      <button
        type="button"
        className="utc-team-menu__toggle"
        aria-controls="utc-team-menu-list"
        aria-expanded={isOpen}
        aria-label={isOpen ? "Close the team menu" : "Open the team menu"}
        onClick={() => setOpen(!isOpen)}
      >
        <UtcMark className="utc-team-menu__mark" />
      </button>

      {/* Left of the >_UTC octagon, once the page is scrolled down. */}
      <button
        type="button"
        className="utc-team-menu__team utc-team-menu__top"
        data-visible={scrolled}
        inert={!scrolled}
        aria-label="Back to top"
        onClick={backToTop}
      >
        <svg viewBox="0 0 24 24" className="utc-team-menu__icon" aria-hidden="true">
          <path d="M12 20V4.5M5 11.5l7-7 7 7" />
        </svg>
        <span className="utc-team-menu__tag">Back to top</span>
      </button>
    </nav>
  );
}

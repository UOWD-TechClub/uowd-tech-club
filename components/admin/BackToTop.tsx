"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

// The arrow shows once the page is scrolled this far down.
const SHOW_AFTER = 0.5; // of the screen's height

/** A button pinned to the screen's bottom-right corner that scrolls the page back to the top. */
export function BackToTop() {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const update = () => setShown(window.scrollY > window.innerHeight * SHOW_AFTER);
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  function toTop() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }

  return (
    <button type="button" className="adm-btn adm-to-top" data-viewing data-shown={shown} inert={!shown} aria-label="Back to top" title="Back to top" onClick={toTop}>
      <ArrowUp aria-hidden="true" />
    </button>
  );
}

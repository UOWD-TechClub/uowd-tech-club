"use client";

import { useEffect, useRef } from "react";

const TEXT_TARGET =
  'textarea, input:not([type]), input[type="text"], input[type="email"], input[type="search"], input[type="tel"], input[type="url"], input[type="number"], input[type="password"], [contenteditable]:not([contenteditable="false"]), [role="textbox"]';

// Things that can be clicked: the arrow morphs into a pointing hand.
const INTERACTIVE_TARGET =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), summary, label[for], [role="button"], [role="link"], [role="tab"], [role="menuitem"]';

// Things that can be dragged: the ring turns dashed. Add data-cursor="grab"
// to any other element that should advertise a drag.
const GRAB_TARGET = '.sticker-peel-hit, .adaptive-scrollbar, [draggable="true"], [data-cursor="grab"]';

// How far a held pointer must travel before a press becomes a drag.
const DRAG_THRESHOLD = 4;

// Adapted from elevanta-ai's DirectionalCursor: same arrow, pivot and rotation.
//
// States (attributes on .directional-cursor, styled in DirectionalCursor.css):
//   data-hover     over a link, button or other clickable element (hand)
//   data-grab      over something draggable
//   data-pressed   a mouse button is held down
//   data-dragging  the held pointer has moved past DRAG_THRESHOLD
//   data-click     alternates "a"/"b" on every press to replay the ripple
//
// `aboveDialogs` (the admin portal, whose editors are modal dialogs): a modal
// dialog sits in the browser's top layer, over any z-index, so the cursor
// goes there too, as a popover, and is raised again whenever a dialog opens.
export function DirectionalCursor({ aboveDialogs = false }: { aboveDialogs?: boolean }) {
  const cursorRef = useRef<HTMLDivElement>(null);
  const shapeRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const cursor = cursorRef.current;
    const shape = shapeRef.current;
    if (!cursor || !shape) return;

    const pointer = window.matchMedia("(any-hover: hover) and (any-pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lastDirectionPoint: { x: number; y: number } | null = null;
    let currentAngle = 0;
    let targetAngle = 0;
    let lastFrameTime = 0;
    let rotationFrame = 0;
    let position: { x: number; y: number } | null = null;
    let press: { id: number; x: number; y: number } | null = null;
    let clicks = 0;

    function stopRotation() {
      cancelAnimationFrame(rotationFrame);
      rotationFrame = 0;
      lastFrameTime = 0;
    }

    function release() {
      press = null;
      cursor!.removeAttribute("data-pressed");
      cursor!.removeAttribute("data-dragging");
    }

    function hide() {
      stopRotation();
      release();
      for (const name of ["data-visible", "data-hover", "data-grab", "data-click"]) cursor!.removeAttribute(name);
      document.documentElement.removeAttribute("data-directional-cursor");
      lastDirectionPoint = null;
      position = null;
    }

    function updateTarget(target: EventTarget | null) {
      const element = target instanceof Element ? target : null;
      const visible = !element?.closest(TEXT_TARGET);
      cursor!.toggleAttribute("data-visible", visible);
      document.documentElement.toggleAttribute("data-directional-cursor", visible);
      cursor!.toggleAttribute("data-grab", visible && !!element?.closest(GRAB_TARGET));
      cursor!.toggleAttribute("data-hover", visible && !!element?.closest(INTERACTIVE_TARGET));
    }

    function animateRotation(time: number) {
      const elapsed = lastFrameTime ? Math.min(time - lastFrameTime, 50) : 16;
      lastFrameTime = time;
      currentAngle += (targetAngle - currentAngle) * (1 - Math.exp(-elapsed / 55));

      if (Math.abs(targetAngle - currentAngle) < 0.1) {
        currentAngle = targetAngle;
        rotationFrame = 0;
        lastFrameTime = 0;
      } else {
        rotationFrame = requestAnimationFrame(animateRotation);
      }
      shape!.style.transform = `rotate(${currentAngle}deg)`;
    }

    function move(event: PointerEvent) {
      if (!pointer.matches || (event.pointerType !== "mouse" && event.pointerType !== "pen")) {
        hide();
        return;
      }

      const { clientX: x, clientY: y } = event;
      position = { x, y };
      cursor!.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      updateTarget(event.target);

      if (press && press.id === event.pointerId) {
        // A missed pointerup (e.g. released outside the window) leaves no buttons held.
        if (!(event.buttons & 1)) release();
        else if (Math.hypot(x - press.x, y - press.y) >= DRAG_THRESHOLD) cursor!.setAttribute("data-dragging", "");
      }

      if (lastDirectionPoint) {
        const dx = x - lastDirectionPoint.x;
        const dy = y - lastDirectionPoint.y;
        if (Math.hypot(dx, dy) >= 2) {
          const direction = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
          const shortestTurn = (((direction - currentAngle) % 360 + 540) % 360) - 180;
          targetAngle = currentAngle + shortestTurn;
          lastDirectionPoint = { x, y };
          if (reducedMotion.matches) {
            stopRotation();
            currentAngle = targetAngle;
            shape!.style.transform = `rotate(${currentAngle}deg)`;
          } else if (!rotationFrame) {
            rotationFrame = requestAnimationFrame(animateRotation);
          }
        }
      } else {
        lastDirectionPoint = { x, y };
      }
    }

    function down(event: PointerEvent) {
      if (!pointer.matches || (event.pointerType !== "mouse" && event.pointerType !== "pen")) return;
      if (event.button !== 0) return;
      press = { id: event.pointerId, x: event.clientX, y: event.clientY };
      cursor!.setAttribute("data-pressed", "");
      cursor!.removeAttribute("data-dragging");
      // Alternating the value swaps between two identical keyframes, so the
      // ripple restarts on every click without forcing a reflow.
      cursor!.setAttribute("data-click", ++clicks % 2 ? "a" : "b");
    }

    function up(event: PointerEvent) {
      if (!press || press.id === event.pointerId) release();
    }

    function refreshTarget() {
      if (position) updateTarget(document.elementFromPoint(position.x, position.y));
    }

    function leave(event: PointerEvent) {
      if (!event.relatedTarget) hide();
    }

    function keyboard(event: KeyboardEvent) {
      if (event.key === "Tab") hide();
    }

    // The top layer stacks in the order things enter it: showing the popover
    // again puts it over a dialog that has just opened.
    const canRaise = aboveDialogs && typeof cursor.showPopover === "function";
    function raise() {
      if (!canRaise) return;
      if (cursor!.matches(":popover-open")) cursor!.hidePopover();
      cursor!.showPopover();
    }
    raise();
    const dialogs = canRaise ? new MutationObserver(raise) : null;
    dialogs?.observe(document.body, { subtree: true, attributeFilter: ["open"] });

    pointer.addEventListener("change", hide);
    reducedMotion.addEventListener("change", hide);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true, capture: true });
    window.addEventListener("pointerup", up, { passive: true, capture: true });
    window.addEventListener("pointerover", refreshTarget, { passive: true });
    window.addEventListener("pointerout", leave);
    window.addEventListener("pointercancel", hide);
    window.addEventListener("blur", hide);
    window.addEventListener("resize", refreshTarget);
    document.addEventListener("scroll", refreshTarget, { passive: true, capture: true });
    document.addEventListener("keydown", keyboard);

    return () => {
      hide();
      dialogs?.disconnect();
      if (canRaise && cursor.matches(":popover-open")) cursor.hidePopover();
      pointer.removeEventListener("change", hide);
      reducedMotion.removeEventListener("change", hide);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointerover", refreshTarget);
      window.removeEventListener("pointerout", leave);
      window.removeEventListener("pointercancel", hide);
      window.removeEventListener("blur", hide);
      window.removeEventListener("resize", refreshTarget);
      document.removeEventListener("scroll", refreshTarget, true);
      document.removeEventListener("keydown", keyboard);
    };
  }, [aboveDialogs]);

  return (
    <div className="directional-cursor" ref={cursorRef} aria-hidden="true" popover={aboveDialogs ? "manual" : undefined}>
      <span className="directional-cursor__ring" />
      <span className="directional-cursor__ripple" />
      <span className="directional-cursor__shape" ref={shapeRef}>
        <svg className="directional-cursor__arrow" width="36" height="39" viewBox="0 0 50 54" fill="none">
          {/* Same paths as /utc-cursor.svg, inlined so each state can recolour them. */}
          <path
            className="directional-cursor__fill"
            d="M42.6817 41.1495L27.5103 6.79925C26.7269 5.02557 24.2082 5.02558 23.3927 6.79925L7.59814 41.1495C6.75833 42.9759 8.52712 44.8902 10.4125 44.1954L24.3757 39.0496C24.8829 38.8627 25.4385 38.8627 25.9422 39.0496L39.8121 44.1954C41.6849 44.8902 43.4884 42.9759 42.6817 41.1495Z"
          />
          <path
            className="directional-cursor__outline"
            d="M43.7146 40.6933L28.5431 6.34306C27.3556 3.65428 23.5772 3.69516 22.3668 6.32755L6.57226 40.6778C5.3134 43.4156 7.97238 46.298 10.803 45.2549L24.7662 40.109C25.0221 40.0147 25.2999 40.0156 25.5494 40.1082L39.4193 45.254C42.2261 46.2953 44.9254 43.4347 43.7146 40.6933Z"
            strokeWidth="2.25825"
          />
        </svg>
      </span>
      {/* Pointing hand for clickable elements. It stays upright, with its
          fingertip on the hotspot, while the arrow underneath keeps turning. */}
      <span className="directional-cursor__hand">
        <svg width="34" height="39" viewBox="0 0 28 32" fill="none">
          <path
            className="directional-cursor__fill directional-cursor__outline"
            d="M9 18V4a2 2 0 0 1 4 0v8a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v7c0 5-3 8.5-8 8.5h-2.5c-3 0-4.7-1.5-6.3-3.7l-4.4-6a2 2 0 0 1 3.1-2.5Z"
            strokeWidth="2"
            strokeLinejoin="round"
            paintOrder="stroke"
          />
          <path
            className="directional-cursor__knuckles"
            d="M13 13v3.5M17 14v3M21 15v2.5"
            strokeWidth="1"
            strokeLinecap="round"
          />
        </svg>
      </span>
    </div>
  );
}

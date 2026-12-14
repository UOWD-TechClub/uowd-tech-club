"use client";

import { useEffect, useRef } from "react";

/**
 * The line between a split page's two columns, made draggable: dragging it to
 * the left widens the right column (the editor). Its CSS width is the
 * smallest it goes (see .adm-split.adm-events in admin.css); the width dragged
 * to is kept in the browser, under `storageKey`. Double-click goes back.
 */
export function SplitResizer({ storageKey, label }: { storageKey: string; label: string }) {
  const handleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handle = handleRef.current;
    const split = handle?.closest<HTMLElement>(".adm-split");
    const column = handle?.parentElement;
    if (!handle || !split || !column) return;

    let drag: { pointerId: number } | undefined;

    function setWidth(width: number | null) {
      if (width === null) split!.style.removeProperty("--adm-editor-drag");
      else split!.style.setProperty("--adm-editor-drag", `${Math.round(width)}px`);
      // CSS keeps the width inside its bounds; report and store what it settled on.
      const settled = Math.round(column!.getBoundingClientRect().width);
      handle!.setAttribute("aria-valuenow", String(settled));
    }

    function save() {
      const value = split!.style.getPropertyValue("--adm-editor-drag");
      try {
        if (value) localStorage.setItem(storageKey, value);
        else localStorage.removeItem(storageKey);
      } catch {}
    }

    try {
      const stored = Number.parseFloat(localStorage.getItem(storageKey) ?? "");
      setWidth(Number.isFinite(stored) ? stored : null);
    } catch {
      setWidth(null);
    }

    function pointerDown(event: PointerEvent) {
      if (event.button !== 0) return;
      event.preventDefault();
      drag = { pointerId: event.pointerId };
      handle!.setPointerCapture(event.pointerId);
      handle!.dataset.dragging = "";
      document.documentElement.dataset.resizing = "";
    }

    function pointerMove(event: PointerEvent) {
      if (event.pointerId !== drag?.pointerId) return;
      // The line follows the pointer: the column runs from it to the split's right edge.
      setWidth(split!.getBoundingClientRect().right - event.clientX);
    }

    function stop() {
      if (!drag) return;
      if (handle!.hasPointerCapture(drag.pointerId)) handle!.releasePointerCapture(drag.pointerId);
      drag = undefined;
      delete handle!.dataset.dragging;
      delete document.documentElement.dataset.resizing;
      save();
    }

    function reset() {
      setWidth(null);
      save();
    }

    function keyboard(event: KeyboardEvent) {
      const width = column!.getBoundingClientRect().width;
      const steps: Record<string, number> = { ArrowLeft: 32, ArrowRight: -32 };
      if (event.key === "Home") {
        event.preventDefault();
        reset();
      } else if (event.key in steps) {
        event.preventDefault();
        setWidth(width + steps[event.key]);
        save();
      }
    }

    handle.addEventListener("pointerdown", pointerDown);
    handle.addEventListener("pointermove", pointerMove);
    handle.addEventListener("pointerup", stop);
    handle.addEventListener("pointercancel", stop);
    handle.addEventListener("lostpointercapture", stop);
    handle.addEventListener("dblclick", reset);
    handle.addEventListener("keydown", keyboard);
    return () => {
      stop();
      handle.removeEventListener("pointerdown", pointerDown);
      handle.removeEventListener("pointermove", pointerMove);
      handle.removeEventListener("pointerup", stop);
      handle.removeEventListener("pointercancel", stop);
      handle.removeEventListener("lostpointercapture", stop);
      handle.removeEventListener("dblclick", reset);
      handle.removeEventListener("keydown", keyboard);
    };
  }, [storageKey]);

  return (
    <div
      ref={handleRef}
      className="adm-split-resizer"
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      title="Drag to widen · double-click to reset"
      tabIndex={0}
    />
  );
}

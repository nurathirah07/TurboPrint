"use client";

import { useEffect } from "react";

/*
 * Shared behaviour for everything that covers the page (DESIGN.md, Revision 15): the phone menu,
 * the home row's close-up and the product photo full screen.
 *
 * Page scroll lock: one counter for the whole page. The first overlay to open locks scrolling and
 * the last one to close unlocks it, so two overlays can never undo each other's lock.
 * (globals.css keeps the scrollbar's room, so the page doesn't shift when it locks.)
 */

let locks = 0;
let savedOverflow = "";

function lockScroll() {
  if (locks++ === 0) {
    savedOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
}

function unlockScroll() {
  if (locks > 0 && --locks === 0) document.body.style.overflow = savedOverflow;
}

/** Locks page scrolling while `active` (counted across every overlay on the page). */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    lockScroll();
    return unlockScroll;
  }, [active]);
}

/** While `active`, Escape calls `onEscape` (one listener, removed as soon as it's inactive). */
export function useEscape(active: boolean, onEscape: () => void) {
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onEscape();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [active, onEscape]);
}

/**
 * When an overlay closes, focus goes back to whatever had it when the overlay opened (the
 * button that opened it), so keyboard and screen-reader users carry on where they were.
 */
export function useFocusReturn(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return () => {
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [active]);
}

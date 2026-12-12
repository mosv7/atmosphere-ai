"use client";

import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

const preference = "(prefers-reduced-motion: reduce)";
export function reducedMotion() {
  return window.matchMedia?.(preference).matches ?? false;
}
function subscribe(change: () => void) {
  const media = window.matchMedia?.(preference);
  media?.addEventListener("change", change);
  return () => media?.removeEventListener("change", change);
}
export function useReducedMotion() {
  return useSyncExternalStore(subscribe, reducedMotion, () => true);
}

export function switchTheme(button: HTMLButtonElement, toggle: () => void) {
  if (reducedMotion() || !document.startViewTransition) {
    toggle();
    return;
  }
  const { x, y, width, height } = button.getBoundingClientRect();
  const root = document.documentElement;
  root.style.setProperty("--theme-x", x + width / 2 + "px");
  root.style.setProperty("--theme-y", y + height / 2 + "px");
  document.startViewTransition(() => flushSync(toggle));
}

// Track the selected label even when text, breakpoints or font metrics change.
export function SlidingHighlight({ value }: { value: string | number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const pill = ref.current!;
    const parent = pill.parentElement!;
    const selected = parent.querySelector<HTMLElement>(
      '[aria-current="page"],[aria-pressed="true"]',
    );
    if (!selected || typeof ResizeObserver === "undefined") return;
    const place = () => {
      pill.style.width = selected.offsetWidth + "px";
      pill.style.height = selected.offsetHeight + "px";
      pill.style.transform = `translate3d(${selected.offsetLeft}px,${selected.offsetTop}px,0)`;
      pill.dataset.ready = "true";
    };
    place();
    const observer = new ResizeObserver(place);
    for (const sibling of parent.children)
      if (sibling !== pill) observer.observe(sibling);
    observer.observe(parent);
    return () => observer.disconnect();
  }, [value]);
  return <span className="sliding-highlight" ref={ref} aria-hidden="true" />;
}

"use client";

import { type CSSProperties, useEffect, useRef } from "react";

/**
 * Highlighter, from Qbix Motion: a bar slides across a key phrase as the page
 * scrolls, carrying an ink copy of the words that counter-slides, so the type
 * never moves and each letter turns as the bar reaches it. The bar is carried
 * by the scroll from where the page was when the phrase came up past nine
 * tenths of the screen: a third of a screen more and it is whole. Every marker
 * on the page shares one scroll listener. Pass `mark` (0 … 1) to drive it from
 * outside instead (ScrollLit does). Styles: globals.css `.mk*`.
 */
type Entry = { y0: number | null };
const markers = new Map<HTMLElement, Entry>();
const ease = (x: number) => x * x * (3 - 2 * x);
let raf = 0;
let listening = false;

function paint() {
  raf = 0;
  const vh = window.innerHeight, y = window.scrollY;
  const maxScroll = document.documentElement.scrollHeight - vh;
  const range = vh * 0.32;
  markers.forEach((m, el) => {
    const r = el.getBoundingClientRect();
    if (m.y0 === null) {
      if (r.top > vh * 0.9 || r.bottom < 0) return el.style.setProperty("--mark", "0");
      m.y0 = r.top < vh * 0.6 ? y - range : y; // already well on screen: drawn
    }
    const room = Math.max(1, Math.min(range, maxScroll - m.y0)); // near the end, finish where the page does
    const p = Math.min(1, Math.max(0, (y - m.y0) / room));
    el.style.setProperty("--mark", ease(p).toFixed(4));
  });
}
const request = () => {
  if (!raf) raf = requestAnimationFrame(paint);
};
const remeasure = () => {
  markers.forEach((m) => (m.y0 = null));
  request();
};

export function Marker({ children, bar, ink, mark, className = "" }: { children: string; bar: string; ink: string; mark?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const driven = mark !== undefined;

  useEffect(() => {
    const el = ref.current;
    if (!el || driven) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    markers.set(el, { y0: null });
    if (!listening) {
      listening = true;
      window.addEventListener("scroll", request, { passive: true });
      window.addEventListener("resize", remeasure);
    }
    request();
    return () => {
      markers.delete(el);
      if (!markers.size && listening) {
        listening = false;
        window.removeEventListener("scroll", request);
        window.removeEventListener("resize", remeasure);
      }
    };
  }, [driven]);

  const style = { "--mk-bar": bar, "--mk-ink": ink, ...(driven ? { "--mark": mark } : {}) } as CSSProperties;
  return (
    <span ref={ref} className={`mk ${className}`} style={style}>
      {children}
      <span className="mk-bar" aria-hidden>
        <span className="mk-in">{children}</span>
      </span>
    </span>
  );
}

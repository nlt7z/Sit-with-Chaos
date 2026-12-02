"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/**
 * Spotlight tour: one picture of the whole screen, and a light that moves from
 * part to part while everything else steps back (the tour on O2's claim page;
 * Qbix Motion's "Spotlight tour"). The parts are named by the chips under the
 * picture: the light walks through them while the picture is on screen, rests
 * on the whole picture, and starts again. Choosing a chip takes the light
 * there and holds it. Reduced motion: no walk; the chips still move the light.
 * Styles: globals.css `.spot`.
 */
export type TourStep = { label: string; /** x, y, width, height on the picture, in its own px */ rect: [number, number, number, number] };

const STEP_MS = 3200;
const REST_MS = 2400;
const HOLD_MS = 9000;

export function SpotTour({
  src,
  alt,
  width,
  height,
  steps,
  lead,
  priority = false,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  steps: TourStep[];
  /** the words before the chips */
  lead?: string;
  priority?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  // -1: the whole picture
  const [at, setAt] = useState(-1);
  const [seen, setSeen] = useState(false);
  const [holdUntil, setHoldUntil] = useState(0);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.55 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // the walk: one step at a time, then a rest on the whole picture
  useEffect(() => {
    if (!seen) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wait = Math.max(at < 0 ? REST_MS : STEP_MS, holdUntil - Date.now());
    const id = window.setTimeout(() => setAt((v) => (v + 1 >= steps.length ? -1 : v + 1)), wait);
    return () => clearTimeout(id);
  }, [seen, at, holdUntil, steps.length]);

  const pad = 6;
  const r = at >= 0 ? steps[at].rect : steps[0].rect;
  const spot = {
    left: `${((r[0] - pad) / width) * 100}%`,
    top: `${((r[1] - pad) / height) * 100}%`,
    width: `${((r[2] + pad * 2) / width) * 100}%`,
    height: `${((r[3] + pad * 2) / height) * 100}%`,
  };

  return (
    <figure className="mt-2">
      <div ref={box} className="relative overflow-hidden rounded-[14px] bg-white ring-1 ring-black/[0.08] shadow-[0_40px_100px_-50px_rgba(0,0,0,0.25)]">
        <Image src={src} alt={alt} width={width} height={height} priority={priority} className="h-auto w-full" />
        <div aria-hidden className={`spot ${at >= 0 ? "on" : ""}`} style={spot} />
      </div>
      <figcaption className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-2 text-[13px] font-medium tracking-[-0.005em] text-textSecondary">
        {lead ? <span className="text-textPrimary">{lead}</span> : null}
        {steps.map((s, i) => (
          <button
            key={s.label}
            type="button"
            aria-pressed={at === i}
            onClick={() => {
              setAt(at === i ? -1 : i);
              setHoldUntil(Date.now() + HOLD_MS);
            }}
            className={`rounded-full border px-2.5 py-1 transition-colors duration-300 ease-portfolio focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-textPrimary focus-visible:ring-offset-2 ${
              at === i ? "border-textPrimary bg-textPrimary text-white" : "border-black/10 bg-black/[0.03] text-textPrimary hover:bg-black/[0.07]"
            }`}
          >
            {s.label}
          </button>
        ))}
      </figcaption>
    </figure>
  );
}

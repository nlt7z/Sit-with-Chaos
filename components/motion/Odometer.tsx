"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";

/**
 * Odometer, from Qbix Motion: a figure rolls into place like a mechanical
 * counter. Each digit is a 0–9 strip inside its own mask, turning to its value
 * one digit after the next (80 ms, then 70 ms a digit, 1250 ms expo out) when
 * it comes on screen; everything that is not a digit stands still. A visually
 * hidden copy carries the plain value. A value without digits is plain text.
 * Styles: globals.css `.odo-*`.
 */
export function Odometer({ value, className = "" }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [on, setOn] = useState(false);
  // the cell's height and the strip's row height, on whole pixels
  const [box, setBox] = useState<{ lh: string; rh: string } | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // the digit height on whole pixels: a digit at rest never sits on a half pixel
    const fit = () => {
      const size = parseFloat(getComputedStyle(el).fontSize);
      setBox({ lh: `${Math.round(size * 1.05)}px`, rh: `${Math.round(size * 0.8) * 2}px` });
    };
    fit();
    window.addEventListener("resize", fit);
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setOn(true);
        io.disconnect();
      },
      { rootMargin: "-15% 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  if (!/\d/.test(value)) return <span className={className}>{value}</span>;

  let d = 0;
  return (
    <span ref={ref} className={`odo ${on ? "is-in" : ""} ${className}`} style={box ? ({ "--lh": box.lh, "--rh": box.rh } as CSSProperties) : undefined}>
      <span className="sr-only">{value}</span>
      <span className="odo-row" aria-hidden>
        {Array.from(value).map((ch, i) =>
          /\d/.test(ch) ? (
            <span key={i} className="odo-cell">
              <span className="odo-ghost">{ch}</span>
              <span className="odo-strip" style={{ "--to": `${-Number(ch) * 10}%`, "--at": `${80 + d++ * 70}ms` } as CSSProperties} />
            </span>
          ) : (
            <span key={i} className="odo-ch">
              {ch}
            </span>
          ),
        )}
      </span>
    </span>
  );
}

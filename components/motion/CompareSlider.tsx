"use client";

import Image from "next/image";
import { type KeyboardEvent, type PointerEvent, useEffect, useRef } from "react";

/**
 * Compare slider, from Qbix Motion: one knob, 0 … 1, cut across two pictures
 * of the same thing. The "before" picture is clipped to the left of a line
 * whose ends trail the knob on a spring, so the line bows when the knob is
 * pulled and settles straight when it rests. Drag anywhere on the frame; a
 * flick carries on to its edge; arrow keys move it a tenth. Each picture is
 * shown whole on its own ground (`contain`), since before and after are rarely
 * the same shape. Reduced motion: the knob jumps and the line stays straight.
 */
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function CompareSlider({
  before,
  after,
  beforeAlt,
  afterAlt,
  beforeGround = "#0b0b0c",
  afterGround = "#f1ede6",
  className = "",
}: {
  before: string;
  after: string;
  beforeAlt: string;
  afterAlt: string;
  beforeGround?: string;
  afterGround?: string;
  className?: string;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const grip = useRef<HTMLSpanElement>(null);
  const tagL = useRef<HTMLSpanElement>(null);
  const tagR = useRef<HTMLSpanElement>(null);
  // the piece's own state, kept out of React: nothing re-renders while the knob moves
  const api = useRef<{ down: (e: PointerEvent) => void; move: (e: PointerEvent) => void; up: (fling: boolean) => void; key: (e: KeyboardEvent) => void } | null>(null);

  useEffect(() => {
    const el = frame.current;
    if (!el || !top.current || !line.current || !grip.current) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 1, H = 1;
    let cur = 0.5, target: number | null = null, raf = 0;
    const ends = { x: 0.5, v: 0 };
    let drag: { s: [number, number][] } | null = null;

    const draw = () => {
      const x = cur * W, bend = clamp((cur - ends.x) * W * 0.5, -22, 22), t = x - bend;
      const q = `Q ${(x + bend).toFixed(2)} ${H / 2} ${t.toFixed(2)} ${H}`;
      top.current!.style.clipPath = `path('M 0 0 L ${t.toFixed(2)} 0 ${q} L 0 ${H} Z')`;
      line.current!.setAttribute("d", `M ${t.toFixed(2)} 0 ${q}`);
      grip.current!.style.left = `${x}px`;
      if (tagL.current) tagL.current.style.opacity = String(clamp((cur - 0.2) * 4, 0, 1));
      if (tagR.current) tagR.current.style.opacity = String(clamp((0.8 - cur) * 4, 0, 1));
      el.setAttribute("aria-valuenow", String(Math.round(cur * 100)));
    };
    // one loop for the glide toward a target and the ends catching up with the knob
    const wake = () => {
      if (raf) return;
      let prev = performance.now();
      const step = (now: number) => {
        const dt = Math.min(0.033, (now - prev) / 1000);
        prev = now;
        if (target !== null) {
          cur += (target - cur) * (1 - Math.pow(0.0004, dt));
          if (Math.abs(target - cur) < 0.0005) {
            cur = target;
            target = null;
          }
        }
        ends.v += ((cur - ends.x) * 620 - ends.v * 44) * dt;
        ends.x += ends.v * dt;
        draw();
        if (target === null && Math.abs(cur - ends.x) < 0.0006 && Math.abs(ends.v) < 0.002) {
          ends.x = cur;
          ends.v = 0;
          draw();
          raf = 0;
          return;
        }
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    const at = (cx: number) => {
      const r = el.getBoundingClientRect();
      return clamp((cx - r.left) / r.width, 0, 1);
    };
    const jump = (v: number) => {
      cur = v;
      target = null;
      ends.x = v;
      ends.v = 0;
      draw();
    };
    const glide = (v: number) => {
      if (still) return jump(v);
      target = v;
      wake();
    };

    api.current = {
      down: (e) => {
        try {
          el.setPointerCapture(e.pointerId);
        } catch {}
        const v = at(e.clientX);
        drag = { s: [[performance.now(), v]] };
        el.dataset.held = "";
        glide(v);
      },
      move: (e) => {
        if (!drag) return;
        const v = at(e.clientX), now = performance.now();
        drag.s.push([now, v]);
        drag.s = drag.s.filter((s) => now - s[0] < 160);
        target = null;
        cur = v;
        if (still) jump(v);
        else wake();
      },
      up: (fling) => {
        const d = drag;
        drag = null;
        delete el.dataset.held;
        if (!d || !fling) return;
        const now = performance.now(), s = d.s.filter((q) => now - q[0] < 140);
        if (s.length < 2) return;
        const v = (s[s.length - 1][1] - s[0][1]) / Math.max(40, s[s.length - 1][0] - s[0][0]); // fractions of the width per ms
        if (Math.abs(v) > 0.0009) glide(v > 0 ? 1 : 0); // a flick carries on to its edge
      },
      key: (e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          glide(clamp((target ?? cur) - 0.1, 0, 1));
        }
        if (e.key === "ArrowRight") {
          e.preventDefault();
          glide(clamp((target ?? cur) + 0.1, 0, 1));
        }
      },
    };

    const ro = new ResizeObserver(([e]) => {
      W = e.contentRect.width || 1;
      H = e.contentRect.height || 1;
      draw();
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      if (raf) cancelAnimationFrame(raf);
      api.current = null;
    };
  }, []);

  const TAG = "pointer-events-none absolute top-3 z-20 rounded-full px-2.5 py-1 text-[12px] font-medium leading-none tracking-[-0.005em]";

  return (
    <div
      ref={frame}
      role="slider"
      tabIndex={0}
      aria-label="Before and after"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={50}
      aria-valuetext="Left of the line is before, right of it is after"
      onPointerDown={(e) => api.current?.down(e)}
      onPointerMove={(e) => api.current?.move(e)}
      onPointerUp={() => api.current?.up(true)}
      onPointerCancel={() => api.current?.up(false)}
      onKeyDown={(e) => api.current?.key(e)}
      className={`group relative aspect-[16/10] w-full cursor-ew-resize touch-pan-y select-none overflow-hidden rounded-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-textPrimary focus-visible:ring-offset-4 ${className}`}
      style={{ background: afterGround }}
    >
      <Image src={after} alt={afterAlt} fill sizes="(max-width: 1024px) 100vw, 1100px" draggable={false} className="pointer-events-none object-contain" />
      <div ref={top} className="absolute inset-0" style={{ background: beforeGround, clipPath: "inset(0 50% 0 0)" }}>
        <Image src={before} alt={beforeAlt} fill sizes="(max-width: 1024px) 100vw, 1100px" draggable={false} className="pointer-events-none object-contain" />
      </div>
      <svg aria-hidden className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible">
        <path ref={line} fill="none" stroke="#fff" strokeWidth={2} style={{ filter: "drop-shadow(0 0 1px rgba(0,0,0,0.45))" }} />
      </svg>
      <span
        ref={grip}
        aria-hidden
        className="pointer-events-none absolute top-1/2 z-20 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[#1d1d1f] shadow-[0_2px_10px_rgba(0,0,0,0.3)] transition-transform duration-150 ease-portfolio group-data-[held]:scale-90"
        style={{ left: "50%" }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m9 7-5 5 5 5" />
          <path d="m15 7 5 5-5 5" />
        </svg>
      </span>
      <span ref={tagL} className={`${TAG} left-3 bg-white/90 text-[#1d1d1f]`}>
        Before
      </span>
      <span ref={tagR} className={`${TAG} right-3 bg-[#1d1d1f]/85 text-white`}>
        After
      </span>
    </div>
  );
}

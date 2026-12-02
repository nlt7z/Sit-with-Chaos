"use client";

import { useEffect, useRef } from "react";

import { noise3 } from "@/lib/noise";

/**
 * Rising ridges, from Qbix Motion (Backgrounds · "Rising ridges", the site's
 * components/scene/Generative.tsx): fine lines lifted into peaks, each line's
 * hill hiding the lines behind it, drifting slowly on 3D noise. The peaks rise
 * around each `centers` point (0 left, 1 right) and the lines stay flat
 * elsewhere, so words sit on the flat part. Redrawn `fps` times a second
 * while it is on screen and the tab is open; a still for reduced motion or
 * `moves={false}`. Colours are 'r, g, b'.
 */
export function Ridges({
  className = "",
  seed = 7,
  ink = "210, 255, 0",
  ground = "10, 11, 12",
  alpha = 0.2,
  lines = 40,
  /** how tall the peaks are, as a share of the height */
  amp = 0.18,
  ampOfWidth = 0,
  centers = [0.5],
  /** how wide each rise is, as a share of the width */
  spread = 0.17,
  /** the first and last line, as shares of the height */
  top = 0.2,
  bottom = 0.92,
  speed = 0.12,
  fps = 24,
  moves = true,
  maxDensity = 1.5,
}: {
  className?: string;
  seed?: number;
  ink?: string;
  ground?: string;
  alpha?: number;
  lines?: number;
  amp?: number;
  /** when set, the peaks are also never taller than this share of the width (a phone gets low hills) */
  ampOfWidth?: number;
  centers?: number[];
  spread?: number;
  top?: number;
  bottom?: number;
  speed?: number;
  fps?: number;
  moves?: boolean;
  /** canvas pixels per css pixel, at most */
  maxDensity?: number;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const at = centers.join(",");

  useEffect(() => {
    const cv = ref.current;
    const g = cv?.getContext("2d", { alpha: false });
    if (!cv || !g) return;
    const n = noise3(seed);
    const rises = at.split(",").map(Number);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const live = moves && !calm;
    const t0 = performance.now();
    let W = 0, H = 0, k = 1, seen = false, raf = 0, last = -1e9, stale = true;

    const paint = (t: number) => {
      g.fillStyle = `rgb(${ground})`;
      g.fillRect(0, 0, W, H);
      const y1 = H * top, y2 = H * bottom;
      const gap = (y2 - y1) / Math.max(1, lines - 1);
      const A = ampOfWidth ? Math.min(H * amp, W * ampOfWidth) : H * amp;
      const step = Math.max(3, Math.round(5 * k));
      g.lineWidth = Math.max(1, 1.1 * k);
      g.lineJoin = "round";
      g.strokeStyle = `rgba(${ink}, ${alpha})`;
      const xs = Math.ceil(W / step) + 2;
      const ys = new Float32Array(xs);
      const env = new Float32Array(xs);
      for (let j = 0; j < xs; j++) {
        const u = (j * step) / W;
        let e = 0;
        for (const c of rises) e += Math.exp(-Math.pow((u - c) / spread, 2));
        env[j] = Math.min(1, e);
      }
      const line = () => {
        g.moveTo(0, ys[0]);
        for (let j = 1; j < xs; j++) g.lineTo(j * step, ys[j]);
      };
      for (let i = 0; i < lines; i++) {
        const y0 = y1 + i * gap;
        for (let j = 0; j < xs; j++) {
          const x = j * step;
          const big = Math.max(0, n(x / (90 * k), i * 0.31, t * speed));
          const fine = n(x / (16 * k), i * 0.9 + 40, t * speed * 1.6) * 0.18;
          ys[j] = y0 - A * env[j] * (big * big * 1.6 + Math.max(0, fine) * 0.6) - A * 0.02 * fine;
        }
        // the hill under the line hides the lines behind it
        g.fillStyle = `rgb(${ground})`;
        g.beginPath();
        line();
        g.lineTo(W + step, y0 + 2);
        g.lineTo(0, y0 + 2);
        g.closePath();
        g.fill();
        g.beginPath();
        line();
        g.stroke();
      }
    };

    const loop = (now: number) => {
      raf = 0;
      if (!seen || document.hidden || !W) return;
      if (stale || (live && now - last >= 1000 / fps - 2)) {
        last = now;
        stale = false;
        paint(live ? (now - t0) / 1000 : 0);
      }
      if (live) raf = requestAnimationFrame(loop);
    };
    const wake = () => {
      if (!raf && seen) raf = requestAnimationFrame(loop);
    };
    const ro = new ResizeObserver(([e]) => {
      const d = Math.min(window.devicePixelRatio || 1, maxDensity);
      const w = Math.round(e.contentRect.width * d), h = Math.round(e.contentRect.height * d);
      if (w < 2 || h < 2 || (w === W && h === H)) return;
      W = cv.width = w;
      H = cv.height = h;
      k = W / Math.max(1, cv.clientWidth);
      stale = true;
      wake();
    });
    ro.observe(cv);
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      wake();
    });
    io.observe(cv);
    document.addEventListener("visibilitychange", wake);
    return () => {
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", wake);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [seed, ink, ground, alpha, lines, amp, ampOfWidth, at, spread, top, bottom, speed, fps, moves, maxDensity]);

  return <canvas ref={ref} className={className} aria-hidden />;
}

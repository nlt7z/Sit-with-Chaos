"use client";

import { useEffect, useRef } from "react";

/**
 * The band from O2's claim page (O2-artifacts/claim-onboarding, "silk"): fine
 * points that never stop flowing across the whole screen. Along its length the
 * band swells into a broad sheet and pinches to a thread, and it turns over
 * slowly in depth, so wide and narrow sit side by side. The pointer leans it a
 * little. Each frame is laid over a 66% veil of the page colour, which leaves
 * a short trail and nothing that builds up. It moves only while the tab is
 * open; reduced motion gets a still. Colours are 'r, g, b'.
 */
export function SilkBand({
  className = "",
  ground = "10, 11, 12",
  ink = "235, 235, 240",
  /** where the band's middle crosses, as a share of the height */
  at = 0.6,
}: {
  className?: string;
  ground?: string;
  ink?: string;
  at?: number;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const TAU = Math.PI * 2, S = Math.sin, C = Math.cos;
    const frac = (x: number) => x - Math.floor(x);
    const N = window.innerWidth < 700 ? 1500 : 2900;
    const LEVELS = 6;
    const F = 3.6; // the eye's distance, in band units

    // each point: where along the band it starts, where across it sits, its pace and its size
    const U0 = new Float32Array(N), V = new Float32Array(N), SP = new Float32Array(N), BIG = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      U0[i] = Math.random();
      V[i] = Math.random() + Math.random() - 1;
      SP[i] = 0.8 + Math.random() * 0.4;
      BIG[i] = Math.random() < 0.14 ? 5.4 : Math.random() < 0.5 ? 3.8 : 2.8;
    }
    // the band's own tilt: rotZ(-0.12) · rotX(0.25)
    const cz = C(-0.12), sz = S(-0.12), cx = C(0.25), sxr = S(0.25);
    const M = [cz, -sz * cx, sz * sxr, sz, cz * cx, -cz * sxr, 0, sxr, cx];

    const sx = new Float32Array(N), sy = new Float32Array(N), sb = new Uint8Array(N);
    let W = 0, H = 0, raf = 0;
    let px = 0, py = 0, pxTo = 0, pyTo = 0;

    const render = (now: number) => {
      raf = 0;
      if (!W || document.hidden) return;
      const t = calm ? 12 : now / 1000;
      const ax = W / 2, ay = H * at, aR = Math.max(W * 0.52, 300);
      px += (pxTo - px) * 0.03;
      py += (pyTo - py) * 0.03;
      const yaw = S(t * 0.17) * 0.06 + px * 0.1, pitch = py * 0.07;
      const cy = C(yaw), syw = S(yaw), cp = C(pitch), sp = S(pitch);
      for (let i = 0; i < N; i++) {
        // a thread, then a sheet, turning over
        const u = frac(U0[i] + t * 0.055 * SP[i]);
        const wide = 0.07 + 0.56 * Math.pow(0.5 + 0.5 * S(u * TAU * 1.3 - t * 0.2), 2.6);
        const tw = u * TAU * 0.75 + t * 0.22, w = V[i] * wide;
        const ox = (u - 0.5) * 3.1;
        const oy = S(u * TAU * 0.9 + t * 0.16) * 0.2 + S(u * TAU * 2.1 - t * 0.11) * 0.05 + w * C(tw);
        const oz = w * S(tw);
        const vis = Math.pow(S(Math.PI * u), 0.6);
        const x = M[0] * ox + M[1] * oy + M[2] * oz, y = M[3] * ox + M[4] * oy + M[5] * oz, z = M[6] * ox + M[7] * oy + M[8] * oz;
        const x1 = x * cy + z * syw, z1 = -x * syw + z * cy, y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
        const s = F / (F + z2);
        sx[i] = ax + x1 * aR * s;
        sy[i] = ay - y1 * aR * s;
        const edge = 1 - 0.5 * Math.abs(V[i]), depth = Math.max(0.3, Math.min(1, 0.75 - z2 * 0.7));
        sb[i] = Math.min(LEVELS - 1, Math.floor(vis * edge * depth * LEVELS));
      }
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = calm ? `rgb(${ground})` : `rgba(${ground}, 0.66)`;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      // one path per brightness, across all the points of that brightness
      for (let b = 1; b < LEVELS; b++) {
        ctx.fillStyle = `rgba(${ink}, ${((b / LEVELS) * 0.5).toFixed(3)})`;
        ctx.beginPath();
        for (let i = 0; i < N; i++) {
          if (sb[i] !== b) continue;
          const r = BIG[i] * 0.5 * (b > 3 ? 1 : 0.82);
          ctx.moveTo(sx[i] + r, sy[i]);
          ctx.arc(sx[i], sy[i], r, 0, TAU);
        }
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
      if (!calm) raf = requestAnimationFrame(render);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(render);
    };

    const ro = new ResizeObserver(([e]) => {
      const w = Math.round(e.contentRect.width), h = Math.round(e.contentRect.height);
      if (w < 2 || h < 2 || (w === W && h === H)) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = w;
      H = h;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = `rgb(${ground})`;
      ctx.fillRect(0, 0, W, H);
      wake();
    });
    ro.observe(cv);
    const lean = (e: PointerEvent) => {
      pxTo = (e.clientX / window.innerWidth) * 2 - 1;
      pyTo = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", lean, { passive: true });
    document.addEventListener("visibilitychange", wake);
    return () => {
      ro.disconnect();
      window.removeEventListener("pointermove", lean);
      document.removeEventListener("visibilitychange", wake);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ground, ink, at]);

  return <canvas ref={ref} className={className} aria-hidden />;
}

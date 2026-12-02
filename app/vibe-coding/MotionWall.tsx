"use client";

/**
 * MotionWall — the Lab page: work from the Qbix Motion library as a waterfall
 * of tiles. Each tile is the piece's own hover film (720 × 450, from the
 * library) cropped to where the piece sits in its frame, so every tile keeps
 * the piece's own shape. Films play while their tile is on screen; a tile
 * opens the live piece on qbix.space/motion.
 *
 * /vibe-coding?pick shows every recent piece and turns a click into a tick:
 * the bar at the foot counts the ticks and copies their ids, which go into
 * selected.ts.
 */

import { useEffect, useMemo, useRef, useState } from "react";

import { Action, actionClass } from "@/components/Action";
import { RAIL_CLEARANCE } from "@/components/bento/railClearance";

import PIECES from "./motion-pieces.json";
import { SELECTED } from "./selected";

type Piece = { id: string; title: string; cat: string; added: string; box: number[] };

const ALL = PIECES as Piece[];
const BY_ID = new Map(ALL.map((p) => [p.id, p]));
const LIBRARY = "https://qbix.space/motion";
const STORE = "yf-lab-picks-v1";

// the library films a piece in an 800 × 500 frame
const FRAME = { w: 800, h: 500 };
// air kept around the piece when its tile is cropped, in frame px
const AIR = 24;

/** The part of the frame a tile shows: the piece's box plus some air, never
 *  wider than 2.4:1 nor taller than 4:5, so the wall keeps an even rhythm. */
function crop(box: number[]) {
  let [x, y, w, h] = box;
  x = Math.max(0, x - AIR);
  y = Math.max(0, y - AIR);
  w = Math.min(FRAME.w - x, w + AIR * 2);
  h = Math.min(FRAME.h - y, h + AIR * 2);
  const grow = (want: number, have: number, at: number, max: number) => {
    const size = Math.min(max, want);
    const start = Math.max(0, Math.min(max - size, at - (size - have) / 2));
    return [start, size] as const;
  };
  if (w / h > 2.4) [y, h] = grow(w / 2.4, h, y, FRAME.h);
  if (w / h < 0.8) [x, w] = grow(h * 0.8, w, x, FRAME.w);
  return { x, y, w, h };
}

function useColumns() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const fit = () => {
      const w = window.innerWidth;
      setN(w < 640 ? 1 : w < 1024 ? 2 : w < 1280 ? 3 : w < 1900 ? 4 : 5);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return n;
}

/* One tile. The thumbnail stays on top until the film is really playing; the
   film loads the first time the tile comes on screen and plays only while most
   of it is visible (with reduced motion, only under the pointer). */
function Tile({ piece, pick, picked, onToggle }: { piece: Piece; pick: boolean; picked: boolean; onToggle: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const c = crop(piece.box);

  useEffect(() => {
    const el = box.current;
    const v = video.current;
    if (!el || !v) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = false, over = false;
    const sync = () => {
      const run = calm ? over : seen;
      if (run) {
        if (!v.src) v.src = `/assets/motion/${piece.id}.mp4`;
        v.play().catch(() => {});
      } else v.pause();
    };
    const io = new IntersectionObserver(
      ([e]) => {
        seen = e.isIntersecting;
        sync();
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    const enter = () => ((over = true), sync());
    const leave = () => ((over = false), sync());
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    return () => {
      io.disconnect();
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
    };
  }, [piece.id]);

  // the whole frame, placed so that the crop fills the tile
  const frame = {
    left: `${(-c.x / c.w) * 100}%`,
    top: `${(-c.y / c.h) * 100}%`,
    width: `${(FRAME.w / c.w) * 100}%`,
    height: `${(FRAME.h / c.h) * 100}%`,
  };

  const media = (
    <div ref={box} className="relative overflow-hidden rounded-[14px] bg-[#f3f4f5]" style={{ aspectRatio: `${c.w} / ${c.h}` }}>
      <div className="absolute" style={frame}>
        <video ref={video} muted loop playsInline preload="none" aria-hidden onPlaying={() => setPlaying(true)} className="absolute inset-0 h-full w-full" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/assets/motion/${piece.id}.jpg`}
          alt=""
          loading="lazy"
          decoding="async"
          className={`absolute inset-0 h-full w-full transition-opacity duration-300 ${playing ? "opacity-0" : "opacity-100"}`}
        />
      </div>
      {pick ? (
        <span
          aria-hidden
          className={`absolute right-3 top-3 grid h-7 w-7 place-items-center rounded-full text-[14px] transition-colors duration-150 ${
            picked ? "bg-nltLime text-[#0a0b0c]" : "bg-[#0a0b0c]/25 text-transparent group-hover:bg-[#0a0b0c]/60 group-hover:text-white"
          }`}
        >
          ✓
        </span>
      ) : null}
    </div>
  );

  const caption = (
    <span className="mt-2.5 flex items-baseline justify-between gap-3 px-1 text-[13px] font-medium tracking-[-0.005em]">
      <span className="text-white/80 transition-colors duration-150 group-hover:text-white">{piece.title}</span>
      <span className="shrink-0 text-white/40">{piece.cat}</span>
    </span>
  );

  const shell = "group block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nltLime/70 focus-visible:ring-offset-4 focus-visible:ring-offset-[#0a0b0c] rounded-[14px]";

  return pick ? (
    <button type="button" onClick={onToggle} aria-pressed={picked} className={shell}>
      {media}
      {caption}
    </button>
  ) : (
    <a href={`${LIBRARY}/#/${piece.id}`} target="_blank" rel="noopener noreferrer" aria-label={`${piece.title} (opens in a new tab)`} className={shell}>
      {media}
      {caption}
    </a>
  );
}

export function MotionWall() {
  const cols = useColumns();
  const [pick, setPick] = useState(false);
  const [picks, setPicks] = useState<string[]>(SELECTED);
  const [copied, setCopied] = useState(false);

  // ?pick turns the wall into the chooser; ticks survive a reload
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("pick")) return;
    setPick(true);
    try {
      const saved = JSON.parse(window.localStorage.getItem(STORE) || "null");
      if (Array.isArray(saved)) setPicks(saved.filter((id) => BY_ID.has(id)));
    } catch {}
  }, []);

  const toggle = (id: string) => {
    setCopied(false);
    setPicks((now) => {
      const next = now.includes(id) ? now.filter((x) => x !== id) : [...now, id];
      try {
        window.localStorage.setItem(STORE, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const shown = useMemo(() => (pick ? ALL : SELECTED.map((id) => BY_ID.get(id)).filter((p): p is Piece => !!p)), [pick]);

  // the waterfall: each piece goes to the column that is shortest so far
  const columns = useMemo(() => {
    if (!cols) return [];
    const out: Piece[][] = Array.from({ length: cols }, () => []);
    const tall = new Array(cols).fill(0);
    for (const p of shown) {
      const c = crop(p.box);
      const i = tall.indexOf(Math.min(...tall));
      out[i].push(p);
      tall[i] += c.h / c.w + 0.14; // the tile plus its caption, in column widths
    }
    return out;
  }, [cols, shown]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(picks.join(", "));
      setCopied(true);
    } catch {}
  };

  return (
    <div className={`mx-auto w-full max-w-[1760px] px-5 pb-32 pt-10 md:pr-8 md:pt-14 ${RAIL_CLEARANCE}`}>
      <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5 pb-10 md:pb-14">
        <div>
          <p className="text-[13px] font-medium tracking-[-0.005em] text-white/60">{pick ? `Pick · ${ALL.length} pieces` : "Selected work"}</p>
          <h1 className="mt-3 font-display text-[clamp(2.2rem,4.4vw,3.6rem)] font-light leading-[1.02] tracking-[-0.02em] text-white">Qbix Motion</h1>
        </div>
        <Action href={LIBRARY} variant="label" tone="dark">
          Open the library
        </Action>
      </header>

      <div className="flex items-start gap-4 md:gap-5">
        {columns.map((col, i) => (
          <div key={i} className="flex min-w-0 flex-1 flex-col gap-7">
            {col.map((p) => (
              <Tile key={p.id} piece={p} pick={pick} picked={picks.includes(p.id)} onToggle={() => toggle(p.id)} />
            ))}
          </div>
        ))}
      </div>

      {pick ? (
        <div className="fixed inset-x-0 bottom-5 z-40 flex justify-center px-4">
          <div className="flex items-center gap-5 rounded-full bg-[#1b1c1d] py-2 pl-6 pr-2 text-[13px] font-medium tracking-[-0.005em] text-white/80">
            <span role="status">{copied ? `Copied ${picks.length}` : `${picks.length} picked`}</span>
            <button type="button" onClick={() => (setCopied(false), setPicks([]), window.localStorage.removeItem(STORE))} className={actionClass("label", "dark")}>
              Clear
            </button>
            <button type="button" onClick={copy} disabled={!picks.length} className={`${actionClass("primary", "dark")} !h-9 !px-5 !text-[13px] disabled:pointer-events-none disabled:opacity-40`}>
              Copy list
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

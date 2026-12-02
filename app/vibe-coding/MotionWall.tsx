"use client";

/**
 * MotionWall — the Lab page: one long waterfall, three tiles to a row. Its
 * first screen holds one of each kind of work. After that comes the motion
 * challenge (a motion a day, from the Qbix Motion library): the pieces Yuan
 * has downloaded a film of, the other dated ones newest first, the early ones
 * and the 3D ones, with the earlier Lab work (prototypes, sites, a game)
 * scattered through the wall and the art practice through its second half.
 *
 * A motion tile is the piece's own hover film (720 × 450) cropped to where the
 * piece sits in its frame, playing while it is on screen; it opens the live
 * piece on qbix.space/motion. A work tile is a still whose film, when it has
 * one, plays while the tile is pointed at. The wall is rendered a batch at a
 * time as the reader nears its end.
 */

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

import { Action } from "@/components/Action";
import { RAIL_CLEARANCE } from "@/components/bento/railClearance";

import PIECES from "./motion-pieces.json";
import { ART, WORKS, type Work } from "./works";

type Piece = { id: string; title: string; cat: string; added?: string; downloaded?: string; tier: number; box: number[] };
type Item = { kind: "piece"; key: string; piece: Piece } | { kind: "work"; key: string; work: Work };

const ALL = PIECES as Piece[];
const LIBRARY = "https://qbix.space/motion";
const BATCH = 40;

const piecesOf = (...tiers: number[]): Item[] => ALL.filter((p) => tiers.includes(p.tier)).map((piece) => ({ kind: "piece", key: piece.id, piece }));
const worksOf = (list: Work[]): Item[] => list.map((work) => ({ kind: "work", key: work.title, work }));

/** A small seeded generator (mulberry32), so the scatter is the same on the server, in the browser and on every visit. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Scatter `extra` through `base` from `from` on (a share of its length): the
 *  stretch is cut into as many parts as there are tiles to place, and each
 *  tile lands at a random place in its own part, so they never bunch up. */
function scatter(base: Item[], extra: Item[], from: number, seed: number): Item[] {
  const rnd = seeded(seed);
  const order = extra.map((it) => ({ it, k: rnd() })).sort((a, b) => a.k - b.k).map((x) => x.it);
  const start = Math.round(base.length * from);
  const part = (base.length - start) / order.length;
  const at = order.map((_, i) => start + Math.floor((i + rnd()) * part));
  const out = base.slice();
  // from the back, so earlier places stay where they were drawn
  for (let i = order.length - 1; i >= 0; i--) out.splice(at[i], 0, order[i]);
  return out;
}

// The first screen shows one of each kind (Yuan: "第一屏里能看见这些每样一个"):
// a downloaded motion, an earlier work, a 3D motion, a dated motion, an art
// piece and one more downloaded motion: two rows of three.
function opening(): { first: Item[]; rest: Item[]; works: Item[]; art: Item[] } {
  const motion = piecesOf(1, 2, 3, 4);
  const works = worksOf(WORKS);
  const art = worksOf(ART);
  const take = (list: Item[], test: (it: Item) => boolean) => list.splice(list.findIndex(test), 1)[0];
  const tier = (n: number) => (it: Item) => it.kind === "piece" && it.piece.tier === n;
  const first = [take(motion, tier(1)), take(works, () => true), take(motion, tier(4)), take(motion, tier(2)), take(art, () => true), take(motion, tier(1))];
  return { first, rest: motion, works, art };
}

// after the first screen: the motions in order (downloaded, dated, early, 3D),
// with the earlier work scattered among them and the art through the second half
const OPEN = opening();
const WALL: Item[] = [...OPEN.first, ...scatter(scatter(OPEN.rest, OPEN.art, 0.5, 11), OPEN.works, 0, 7)];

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

/** a tile's height in column widths (its picture, without the caption) */
const tall = (it: Item) => {
  if (it.kind === "work") return it.work.h / it.work.w;
  const c = crop(it.piece.box);
  return c.h / c.w;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-12-01" → "Dec 1" */
const day = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}`;

function useColumns() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const fit = () => {
      const w = window.innerWidth;
      setN(w < 640 ? 1 : w < 1024 ? 2 : 3); // three to a row on a desktop
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return n;
}

const SHELL =
  "group block w-full rounded-[14px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nltLime/70 focus-visible:ring-offset-4 focus-visible:ring-offset-[#0a0b0c]";

function Caption({ title, when }: { title: string; when?: string }) {
  return (
    <span className="mt-2.5 flex items-baseline justify-between gap-3 px-1 text-[13px] font-medium tracking-[-0.005em]">
      <span className="text-white/80 transition-colors duration-150 group-hover:text-white">{title}</span>
      {when ? <span className="shrink-0 tabular-nums text-white/40">{when}</span> : null}
    </span>
  );
}

/* A film in a tile. The still stays on top until the film is really playing.
   `mode` "seen": loads the first time the tile comes on screen and plays while
   most of it is visible (with reduced motion, only under the pointer);
   "hover": loads and plays only while the tile is pointed at. */
function useTileFilm(src: string | undefined, mode: "seen" | "hover") {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const el = box.current;
    const v = video.current;
    if (!el || !v || !src) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = false, over = false;
    const sync = () => {
      const run = mode === "hover" || calm ? over : seen;
      if (run) {
        if (!v.src) v.src = src;
        v.play().catch(() => {});
      } else {
        v.pause();
        if (mode === "hover") setPlaying(false);
      }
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
  }, [src, mode]);
  return { box, video, playing, setPlaying };
}

function PieceTile({ piece }: { piece: Piece }) {
  const { box, video, playing, setPlaying } = useTileFilm(`/assets/motion/${piece.id}.mp4`, "seen");
  const c = crop(piece.box);
  // the whole frame, placed so that the crop fills the tile
  const frame = {
    left: `${(-c.x / c.w) * 100}%`,
    top: `${(-c.y / c.h) * 100}%`,
    width: `${(FRAME.w / c.w) * 100}%`,
    height: `${(FRAME.h / c.h) * 100}%`,
  };
  return (
    <a href={`${LIBRARY}/#/${piece.id}`} target="_blank" rel="noopener noreferrer" aria-label={`${piece.title} (opens in a new tab)`} className={SHELL}>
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
      </div>
      <Caption title={piece.title} when={piece.added ? day(piece.added) : undefined} />
    </a>
  );
}

function WorkTile({ work }: { work: Work }) {
  const { box, video, playing, setPlaying } = useTileFilm(work.film, "hover");
  const fit = `absolute inset-0 h-full w-full object-cover ${work.top ? "object-top" : ""}`;
  const body = (
    <>
      <div ref={box} className="relative overflow-hidden rounded-[14px] bg-[#141416]" style={{ aspectRatio: `${work.w} / ${work.h}` }}>
        {work.film ? <video ref={video} muted loop playsInline preload="none" aria-hidden onPlaying={() => setPlaying(true)} className={fit} /> : null}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={work.poster} alt="" loading="lazy" decoding="async" className={`${fit} transition-opacity duration-300 ${playing ? "opacity-0" : "opacity-100"}`} />
      </div>
      <Caption title={work.title} when={work.when} />
    </>
  );
  if (!work.href) return <div className={SHELL}>{body}</div>;
  return /^https?:/.test(work.href) ? (
    <a href={work.href} target="_blank" rel="noopener noreferrer" aria-label={`${work.title} (opens in a new tab)`} className={SHELL}>
      {body}
    </a>
  ) : (
    <Link href={work.href} className={SHELL}>
      {body}
    </Link>
  );
}

export function MotionWall() {
  const cols = useColumns();
  const [count, setCount] = useState(BATCH);
  const more = useRef<HTMLDivElement>(null);

  // the next batch arrives before the reader reaches the end
  useEffect(() => {
    const el = more.current;
    if (!el || count >= WALL.length) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setCount((n) => Math.min(WALL.length, n + BATCH));
      },
      { rootMargin: "1400px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [count]);

  // the waterfall: each tile goes to the column that is shortest so far, so
  // the tiles already placed never move when a batch is added
  const columns = useMemo(() => {
    if (!cols) return [];
    const out: Item[][] = Array.from({ length: cols }, () => []);
    const height = new Array(cols).fill(0);
    for (const it of WALL.slice(0, count)) {
      const i = height.indexOf(Math.min(...height));
      out[i].push(it);
      height[i] += tall(it) + 0.14; // the tile plus its caption, in column widths
    }
    return out;
  }, [cols, count]);

  return (
    <div className={`mx-auto w-full max-w-[1760px] px-5 pb-32 pt-10 md:pr-8 md:pt-14 ${RAIL_CLEARANCE}`}>
      <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5 pb-10 md:pb-14">
        <div>
          <p className="text-[13px] font-medium tracking-[-0.005em] text-white/60">Lab</p>
          <h1 className="mt-3 font-display text-[clamp(2.2rem,4.4vw,3.6rem)] font-light leading-[1.02] tracking-[-0.02em] text-white">Motion challenge</h1>
          <p className="mt-4 text-[15px] leading-[1.5] text-white/70">One motion every day.</p>
        </div>
        <Action href={LIBRARY} variant="label" tone="dark">
          Open the library
        </Action>
      </header>

      <div className="flex items-start gap-4 md:gap-5">
        {columns.map((col, i) => (
          <div key={i} className="flex min-w-0 flex-1 flex-col gap-7">
            {col.map((it) => (it.kind === "piece" ? <PieceTile key={it.key} piece={it.piece} /> : <WorkTile key={it.key} work={it.work} />))}
          </div>
        ))}
      </div>
      <div ref={more} aria-hidden className="h-px" />
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";

import { playInView } from "@/lib/playInView";

/**
 * A silent screen recording that loads when it nears the screen, plays while
 * it is on it and loops. The still stays on top until the film really plays.
 */
export function LoopFilm({ src, poster, label, className = "" }: { src: string; poster: string; label: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    return playInView(v, src, 0.2);
  }, [src]);
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <video ref={ref} muted loop playsInline preload="none" aria-label={label} onPlaying={() => setPlaying(true)} className="absolute inset-0 h-full w-full object-cover" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={poster} alt="" aria-hidden className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${playing ? "opacity-0" : "opacity-100"}`} />
    </div>
  );
}

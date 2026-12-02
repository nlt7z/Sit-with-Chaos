"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";

import { Marker } from "@/components/motion/Marker";

/**
 * Scroll-lit paragraph, from Qbix Motion: a line read at the speed of the
 * scroll. Its words light from a faint tint to full ink, one after another, as
 * the paragraph passes up the screen; a ==marked== phrase is drawn by the
 * highlighter when the reading reaches it (marked last when it closes the
 * line, as in the piece). **emphasis** keeps `emClass`. Scrolling back unlights
 * it. Screen readers get one plain copy. Styles: globals.css `.sl-w`.
 *
 * `text` may be several lines (an array): they are read as one run.
 */
// `from` and `span`: where the token sits in the reading and how much of it it takes, in words
type Token = { kind: "word" | "mark"; text: string; em: boolean; line: number; from: number; span: number };

const smooth = (x: number) => x * x * (3 - 2 * x);

export function ScrollLit({
  text,
  emClass = "",
  bar = "#d2ff00",
  ink = "#0a0b0c",
  lineClass = "block",
}: {
  text: string | string[];
  emClass?: string;
  /** the highlighter's bar and the ink of the words on it */
  bar?: string;
  ink?: string;
  /** class of each line when `text` is an array */
  lineClass?: string;
}) {
  const lines = useMemo(() => (Array.isArray(text) ? text : [text]), [text]);
  const tokens = useMemo(() => {
    const out: Token[] = [];
    let n = 0;
    lines.forEach((line, li) => {
      for (const seg of line.split(/(==[^=]+==|\*\*[^*]+\*\*)/g)) {
        if (!seg) continue;
        if (seg.startsWith("==")) {
          const phrase = seg.slice(2, -2);
          // the bar takes the stretch of scroll its words would have taken, and a little more
          const span = phrase.split(/\s+/).length + 2;
          out.push({ kind: "mark", text: phrase, em: false, line: li, from: n, span });
          n += span;
        } else {
          const em = seg.startsWith("**");
          for (const w of (em ? seg.slice(2, -2) : seg).split(/(\s+)/)) {
            if (!w) continue;
            const space = /^\s+$/.test(w);
            out.push({ kind: "word", text: w, em, line: li, from: n, span: space ? 0 : 1 });
            if (!space) n += 1;
          }
        }
      }
    });
    return out;
  }, [lines]);
  const total = tokens.length ? tokens[tokens.length - 1].from + tokens[tokens.length - 1].span : 1;
  const plain = lines.map((l) => l.replace(/==|\*\*/g, "")).join(" ");

  const ref = useRef<HTMLSpanElement>(null);
  // how far the reading has got, in words (a fraction while a mark is being drawn); null = all lit
  const [at, setAt] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let a = 0, b = 1, raf = 0, last = -1;
    const paint = () => {
      raf = 0;
      const y = window.scrollY;
      if (y === last) return;
      last = y;
      const t = Math.min(1, Math.max(0, (y - a) / Math.max(1, b - a)));
      // steps of a twentieth of a word: enough for the mark's bar, few renders
      setAt(Math.round(t * total * 20) / 20);
    };
    const measure = () => {
      const vh = window.innerHeight;
      const r = el.getBoundingClientRect();
      const top = r.top + window.scrollY;
      // from the paragraph coming up past 85% of the screen to its end reaching 45%
      a = top - vh * 0.85;
      b = top + r.height - vh * 0.45;
      last = -1;
      paint();
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [total]);

  const several = lines.length > 1;
  return (
    <span ref={ref}>
      <span className="sr-only">{plain}</span>
      <span aria-hidden>
        {lines.map((_, li) => {
          const body = tokens.map((tk, i) => {
            if (tk.line !== li) return null;
            if (tk.kind === "mark") {
              const m = at === null ? 1 : smooth(Math.min(1, Math.max(0, (at - tk.from) / tk.span)));
              return (
                <Marker key={i} bar={bar} ink={ink} mark={m}>
                  {tk.text}
                </Marker>
              );
            }
            if (/^\s+$/.test(tk.text)) return <Fragment key={i}> </Fragment>;
            return (
              <span key={i} className={`sl-w ${at === null || tk.from < at ? "on" : ""} ${tk.em ? emClass : ""}`}>
                {tk.text}
              </span>
            );
          });
          return several ? (
            <span key={li} className={lineClass}>
              {body}
            </span>
          ) : (
            <Fragment key={li}>{body}</Fragment>
          );
        })}
      </span>
    </span>
  );
}

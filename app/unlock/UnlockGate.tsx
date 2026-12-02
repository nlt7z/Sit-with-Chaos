"use client";

import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "framer-motion";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";

import { actionClass } from "@/components/Action";
import { SilkBand } from "@/components/SilkBand";
import { SplitTextChars } from "@/components/SplitBtn";
import { EASE, REVEAL, STAGGER } from "@/lib/motion";

import { requestAccess, unlockSite } from "./actions";

const LENGTH = 4;

// opaque (white 6% / 8% over #0a0b0c) so the points behind never run under the text
const FIELD =
  "w-full rounded-[14px] bg-[#191a1b] px-4 text-[16px] text-white outline-none transition-[background-color,box-shadow] duration-150 ease-portfolio placeholder:text-white/35 focus:bg-[#1e1f20] focus:shadow-[inset_0_0_0_1px_rgba(210,255,0,0.7)] md:text-[15px]";

// small text keeps a soft halo of the page colour, so the band passing behind never cuts through it
const HALO = "[text-shadow:0_0_6px_#0a0b0c,0_0_14px_#0a0b0c,0_0_24px_#0a0b0c]";

const NOTE = `text-[13px] font-medium tracking-[-0.005em] text-white/60 ${HALO}`;

type State = "idle" | "checking" | "wrong" | "open";

// Qbix Motion's curves: expo out for what arrives, the exit curve for what leaves
const EXPO = [0.16, 1, 0.3, 1] as const;
const EXIT = [0.5, 0, 0.75, 0] as const;
// one cell and the gap after it (w-14 + gap-3), in px
const PITCH = 68;
// a wrong code: a damped sine, sin(4πp) · 6px · (1 − p)², over 460 ms
const SHAKE = Array.from({ length: 24 }, (_, i) => {
  const p = i / 23;
  return +(Math.sin(p * Math.PI * 4) * 6 * (1 - p) * (1 - p)).toFixed(2);
});

/**
 * The password screen. One real <input> sits transparent over four cells, so
 * typing, paste, backspace and the phone keypad all behave natively; the cells
 * only draw what it holds. The fourth digit submits. The cells move as Qbix
 * Motion's "Code cells" do: each dot rises through its cell's mask, one caret
 * springs from cell to cell, a wrong code shakes the row on a damped sine and
 * the dots drop out, the right one turns the cells lime one after another,
 * then a full load of `next`. Behind it, the turning band of points from O2's
 * claim page (SilkBand). Below, "Request access" opens a short note that is
 * emailed to Yuan.
 */
export function UnlockGate({ next }: { next: string }) {
  const [code, setCode] = useState("");
  const [state, setState] = useState<State>("idle");
  const [focused, setFocused] = useState(false);
  const [ask, setAsk] = useState<"closed" | "open" | "sent">("closed");
  const inputRef = useRef<HTMLInputElement>(null);
  const row = useAnimationControls();
  const reduced = !!useReducedMotion();

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const submit = async (value: string) => {
    setState("checking");
    const ok = await unlockSite(value).catch(() => false);
    if (ok) {
      setState("open");
      window.setTimeout(() => window.location.replace(next), reduced ? 0 : 640);
      return;
    }
    setState("wrong");
    if (!reduced) await row.start({ x: SHAKE, transition: { duration: 0.46, ease: "linear" } });
    setCode("");
    inputRef.current?.focus();
  };

  const onChange = (raw: string) => {
    if (state === "checking" || state === "open") return;
    const value = raw.replace(/\D/g, "").slice(0, LENGTH);
    setCode(value);
    if (state === "wrong" && value) setState("idle");
    if (value.length === LENGTH) void submit(value);
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (code.length === LENGTH && state !== "checking" && state !== "open") void submit(code);
  };

  const enter = (i: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: REVEAL.y },
          animate: { opacity: 1, y: 0 },
          transition: { duration: REVEAL.duration, ease: EASE, delay: i * STAGGER },
        };

  const swap = reduced
    ? {}
    : {
        initial: { opacity: 0, y: 10 },
        animate: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EXPO, delay: 0.08 } },
        exit: { opacity: 0, y: -8, transition: { duration: 0.18, ease: EXIT } },
      };

  const busy = state === "checking" || state === "open";
  const caretAt = focused && !busy ? Math.min(code.length, LENGTH - 1) : -1;

  return (
    <main className="relative min-h-[100svh] bg-[#0a0b0c] text-white">
      <motion.div
        aria-hidden
        className="pointer-events-none fixed inset-0"
        {...(reduced ? {} : { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 1.6, ease: EASE } })}
      >
        <SilkBand className="h-full w-full" />
      </motion.div>

      {/* top-anchored (not centred) so the note opening below never moves the code */}
      <div className="relative flex min-h-[100svh] flex-col items-center px-6 pb-16 pt-[clamp(6rem,30svh,17rem)]">
        <motion.div {...enter(0)} className="text-center">
          <p className="font-display text-[clamp(2.4rem,5vw,3.2rem)] font-light italic leading-[0.85] text-nltLime">yuan</p>
          <p className="mt-1 font-sans text-[clamp(1.4rem,2.8vw,1.85rem)] font-light uppercase tracking-[0.12em] text-nltLime/60">
            Fang
          </p>
        </motion.div>

        <motion.form {...enter(1)} onSubmit={onSubmit} className="mt-16 flex flex-col items-center" autoComplete="off">
          <label htmlFor="site-password" className={NOTE}>
            Password
          </label>

          <motion.div animate={row} className="relative mt-4 flex gap-3">
            {Array.from({ length: LENGTH }, (_, i) => {
              const filled = i < code.length;
              const open = state === "open";
              return (
                <motion.div
                  key={i}
                  aria-hidden
                  // the right code: lime, one cell after another, each with a small lift
                  animate={open && !reduced ? { scale: [1, 1.06, 1] } : { scale: 1 }}
                  transition={{ duration: 0.5, times: [0, 0.3, 1], ease: EXPO, delay: open ? i * 0.06 : 0 }}
                  style={{ transitionDelay: open && !reduced ? `${i * 60}ms` : "0ms" }}
                  className={`relative h-16 w-14 overflow-hidden rounded-[14px] transition-[background-color,box-shadow] ease-portfolio ${
                    open ? "bg-nltLime duration-300" : i === caretAt ? "bg-[#1e1f20] shadow-[inset_0_0_0_1px_rgba(210,255,0,0.7)] duration-150" : "bg-[#191a1b] duration-150"
                  }`}
                >
                  {/* the dot rises through the cell's mask; erased, it drops back out */}
                  <AnimatePresence initial={false}>
                    {filled ? (
                      <motion.span
                        key="dot"
                        className="absolute inset-0 grid place-items-center"
                        initial={reduced ? false : { y: "100%" }}
                        animate={{ y: 0, transition: { duration: 0.38, ease: EXPO } }}
                        exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { y: "100%", transition: { duration: 0.26, ease: EXIT } }}
                      >
                        <span
                          style={{ transitionDelay: open && !reduced ? `${i * 60}ms` : "0ms" }}
                          className={`h-2.5 w-2.5 rounded-full transition-colors duration-300 ${open ? "bg-[#0a0b0c]" : "bg-white"}`}
                        />
                      </motion.span>
                    ) : null}
                  </AnimatePresence>
                </motion.div>
              );
            })}
            {/* one caret for the row: it springs between the cells and breathes while it waits */}
            <motion.span
              aria-hidden
              className="pointer-events-none absolute left-0 top-5 h-6 w-px"
              initial={false}
              animate={{ x: Math.max(0, caretAt) * PITCH + 27.5, opacity: caretAt >= 0 ? 1 : 0 }}
              transition={reduced ? { duration: 0 } : { x: { type: "spring", stiffness: 260, damping: 26 }, opacity: { duration: 0.15 } }}
            >
              <motion.span
                key={caretAt}
                className="block h-full w-full bg-nltLime"
                animate={reduced ? undefined : { opacity: [1, 0.1, 1] }}
                transition={{ duration: 1.25, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
              />
            </motion.span>
            <input
              ref={inputRef}
              id="site-password"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={LENGTH}
              autoComplete="off"
              spellCheck={false}
              value={code}
              onChange={(e) => onChange(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              readOnly={busy}
              aria-invalid={state === "wrong"}
              aria-describedby="site-password-status"
              className="absolute inset-0 h-full w-full cursor-text bg-transparent text-[16px] text-transparent caret-transparent outline-none selection:bg-transparent"
            />
          </motion.div>

          {/* the line under the cells is uncovered from below and leaves upward */}
          <p id="site-password-status" role="status" className={`relative mt-5 h-5 w-56 overflow-hidden text-center ${NOTE}`}>
            <AnimatePresence initial={false}>
              {state === "wrong" ? (
                <motion.span
                  key="wrong"
                  className="absolute inset-x-0 top-0"
                  initial={reduced ? false : { y: "100%" }}
                  animate={{ y: 0, transition: { duration: 0.42, ease: EXPO } }}
                  exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { y: "-100%", transition: { duration: 0.42, ease: EXPO } }}
                >
                  Wrong password
                </motion.span>
              ) : null}
            </AnimatePresence>
          </p>
        </motion.form>

        <motion.div {...enter(2)} className="mt-8 grid justify-items-center">
          {/* the button leaves as the note arrives: both sit in the same grid cell, each centred on its own,
              so they overlap in time (no empty beat) and neither is moved by the other */}
          <AnimatePresence initial={false}>
            {ask === "closed" ? (
              <motion.button key="ask" {...swap} type="button" onClick={() => setAsk("open")} className={`[grid-area:1/1] self-start ${actionClass("label", "dark")} ${HALO}`}>
                Request access
              </motion.button>
            ) : ask === "sent" ? (
              <motion.p key="sent" {...swap} role="status" className={`[grid-area:1/1] self-start ${NOTE}`}>
                Message sent
              </motion.p>
            ) : (
              <motion.div key="form" className="[grid-area:1/1]" {...(reduced ? {} : { exit: { opacity: 0, y: 8, transition: { duration: 0.2, ease: EXIT } } })}>
                <RequestForm next={next} reduced={reduced} onSent={() => setAsk("sent")} onCancel={() => setAsk("closed")} />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </main>
  );
}

// the note opens piece by piece: each field rises 16px into place, 70 ms after the one above it
const NOTE_IN = { hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: 0.04 } } };
const PIECE_IN = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EXPO } } };

function RequestForm({ next, reduced, onSent, onCancel }: { next: string; reduced: boolean; onSent: () => void; onCancel: () => void }) {
  const first = useRef<HTMLInputElement>(null);
  // focused as it mounts (still inside the tap, so a phone raises its keyboard), without scrolling the page
  useLayoutEffect(() => {
    first.current?.focus({ preventScroll: true });
  }, []);
  const piece = reduced ? {} : { variants: PIECE_IN };
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const [trap, setTrap] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "error">("idle");

  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!contact.trim() || state === "sending") return;
    setState("sending");
    const ok = await requestAccess({ contact, message, next, trap }).catch(() => false);
    if (ok) onSent();
    else setState("error");
  };

  return (
    <motion.form
      onSubmit={send}
      className="relative flex w-[min(20rem,calc(100vw-3rem))] flex-col gap-3"
      {...(reduced ? {} : { variants: NOTE_IN, initial: "hidden", animate: "show" })}
    >
      <label htmlFor="ask-contact" className="sr-only">
        Your email or LinkedIn
      </label>
      <motion.input
        {...piece}
        ref={first}
        id="ask-contact"
        required
        maxLength={200}
        autoComplete="email"
        value={contact}
        onChange={(e) => setContact(e.target.value)}
        placeholder="Your email or LinkedIn"
        className={`${FIELD} h-12`}
      />
      <label htmlFor="ask-message" className="sr-only">
        Message
      </label>
      <motion.textarea
        {...piece}
        id="ask-message"
        rows={3}
        maxLength={2000}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Message (optional)"
        className={`${FIELD} resize-none py-3`}
      />
      {/* honeypot: hidden from people, filled in by form bots */}
      <input
        type="text"
        name="company"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        value={trap}
        onChange={(e) => setTrap(e.target.value)}
        className="pointer-events-none absolute left-0 top-0 h-px w-px opacity-0"
      />

      <motion.div {...piece} className="mt-2 flex items-center justify-between">
        <button type="button" onClick={onCancel} className={`${actionClass("label", "dark")} ${HALO}`}>
          Cancel
        </button>
        <button
          type="submit"
          disabled={!contact.trim() || state === "sending"}
          className={`${actionClass("primary", "dark")} disabled:pointer-events-none disabled:opacity-40`}
        >
          <span className="sr-only">Send</span>
          <span aria-hidden className="flex select-none items-center leading-[1.1]">
            <SplitTextChars text={state === "sending" ? "Sending" : "Send"} />
          </span>
        </button>
      </motion.div>

      <p role="alert" className={`h-5 text-center ${NOTE}`}>
        {state === "error" ? "Couldn't send. Try again." : ""}
      </p>
    </motion.form>
  );
}

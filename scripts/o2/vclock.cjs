// The virtual clock the O2 films are made on (after Qbix Motion's tools/vclock.cjs, without its
// video stepping). Installed in every frame of a page before its own scripts run, it drives timers,
// animation frames, Date, performance.now and every CSS and Web Animation from one number, which
// window.__vt.advance(ms) steps. Used by film-site.cjs, film-dfm.cjs and film-claim.cjs.
// Videos are left alone unless window.__vtVideos is set before the page loads: then every video is
// held and shown at the clock's time (looping), for pages whose hero is a film playing by itself.
const CLOCK = () => {
  // every frame gets its own clock (a cross-origin child cannot reach the top one's); all are stepped together
  const T = (window.__vt = { now: 0 });
  const S = { seq: 1, timers: new Map(), rafs: new Map(), tracked: new WeakMap(), videos: new WeakMap() };
  const RealDate = Date;
  const base = RealDate.now();
  performance.now = () => T.now;
  window.Date = class extends RealDate {
    constructor(...a) { if (a.length) super(...a); else super(base + T.now); }
    static now() { return base + T.now; }
  };
  window.setTimeout = (fn, ms = 0, ...args) => { const id = S.seq++; S.timers.set(id, { at: T.now + Math.max(0, Number(ms) || 0), fn, args }); return id; };
  window.setInterval = (fn, ms = 0, ...args) => { const every = Math.max(1, Number(ms) || 0); const id = S.seq++; S.timers.set(id, { at: T.now + every, fn, args, every }); return id; };
  window.clearTimeout = window.clearInterval = (id) => S.timers.delete(id);
  window.requestAnimationFrame = (fn) => { const id = S.seq++; S.rafs.set(id, fn); return id; };
  window.cancelAnimationFrame = (id) => S.rafs.delete(id);
  const call = (fn, args) => { try { typeof fn === "function" ? fn(...args) : new Function(fn)(); } catch (e) { console.error(e); } };
  T.advance = (dt) => {
    const now = (T.now += dt);
    for (let guard = 0; guard < 2000; guard++) {
      let next = null;
      for (const e of S.timers) if (e[1].at <= now && (!next || e[1].at < next[1].at)) next = e;
      if (!next) break;
      const [id, t] = next;
      if (t.every) t.at += t.every; else S.timers.delete(id);
      call(t.fn, t.args);
    }
    const due = Array.from(S.rafs.values());
    S.rafs.clear();
    due.forEach((fn) => call(fn, [now]));
    for (const a of document.getAnimations()) {
      if (a.timeline && a.timeline !== document.timeline) continue;
      let start = S.tracked.get(a);
      if (start === undefined) { if (a.playState === "paused") continue; start = now; S.tracked.set(a, start); }
      if (a.playState === "running") a.pause();
      const t = (now - start) * (a.playbackRate || 1);
      const end = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming().endTime : Infinity;
      if (Number.isFinite(end) && t >= end) { a.currentTime = end; try { a.finish(); } catch (e) {} }
      else a.currentTime = t;
    }
    if (window.__vtVideos) {
      document.querySelectorAll("video").forEach((v) => {
        let from = S.videos.get(v);
        if (from === undefined) { from = now; S.videos.set(v, from); }
        if (!v.paused) v.pause();
        const d = v.duration;
        if (Number.isFinite(d) && d > 0) { const at = ((now - from) / 1000) % d; if (Math.abs(v.currentTime - at) > 0.02) v.currentTime = at; }
      });
    }
  };
};

module.exports = CLOCK;

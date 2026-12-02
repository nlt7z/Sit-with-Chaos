// Film a live site frame by frame on a virtual clock, for the SiteWindow previews of sites that
// refuse to be framed (after Qbix Motion's tools/vclock.cjs, without its video stepping). Timers,
// animation frames, CSS and Web Animations all step 1/30 s a frame, so every frame lands however
// slow the Mac is. A real-time screencast of these pages only reached about 2 frames a second.
//
//   URL=<page> W=<px> H=<px> FIRST=<seconds held before the first wheel> \
//     node scripts/o2/film-site.cjs <out.mp4 | --dry> <wheel stops> <seconds per stop>
//
// The landing page (snaps one section per wheel; 10 stops reach its foot), 2026-12-01:
//   URL=https://landing.ui.o2tech.ai/ W=1440 H=900 FIRST=3.5 node scripts/o2/film-site.cjs public/assets/o2/o2-landing.mp4 10 4.4
// BOM V2's welcome page (no scrolling):
//   URL=https://bom.o2tech.ai/welcome W=1280 H=800 FIRST=16 node scripts/o2/film-site.cjs public/assets/o2/live/bom-o2tech.mp4 0 0
// OHub (its body is a framed community.ui.o2tech.ai, which only O2's own pages may frame):
//   URL=https://net.ui.o2tech.ai/ W=1280 H=800 FIRST=14 node scripts/o2/film-site.cjs public/assets/o2/live/ohub.mp4 0 0
// --dry prints the scroll position over time without filming.
const puppeteer = require("puppeteer-core");
const { spawn } = require("child_process");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const CLOCK = () => {
  // every frame gets its own clock (a cross-origin child cannot reach the top one's); all are stepped together
  const T = (window.__vt = { now: 0 });
  const S = { seq: 1, timers: new Map(), rafs: new Map(), tracked: new WeakMap() };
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
  };
};
(async () => {
  const out = process.argv[2];
  const dry = out === "--dry";
  const STOPS = +process.argv[3], HOLD = +process.argv[4], FPS = 30, FIRST = +process.env.FIRST, LAST = 0;
  const browser = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true, args: ["--hide-scrollbars"] });
  const page = await browser.newPage();
  await page.setViewport({ width: +process.env.W, height: +process.env.H, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(CLOCK);
  await page.goto(process.env.URL, { waitUntil: "load", timeout: 60000 });
  // let the page boot: 6 s of its own time, with real time for the network between steps
  const step = async () => {
    for (const f of page.frames()) if (f !== page.mainFrame()) await f.evaluate(() => window.__vt && window.__vt.advance(1000 / 30)).catch(() => {});
    return page.evaluate(() => { window.__vt.advance(1000 / 30); return Math.round(scrollY); });
  };
  for (let i = 0; i < 180; i++) { await step(); await wait(25); }
  await page.mouse.move(1180, 520);
  const total = Math.round((FIRST + STOPS * HOLD + LAST) * FPS);
  const wheelAt = new Set(Array.from({ length: STOPS }, (_, i) => Math.round((FIRST + i * HOLD) * FPS)));
  let ff = null;
  if (!dry) ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "21", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], { stdio: ["pipe", "inherit", "inherit"] });
  for (let f = 0; f < total; f++) {
    if (wheelAt.has(f)) await page.mouse.wheel({ deltaY: 120 });
    const y = await step();
    if (dry) { if (f % 6 === 0) process.stdout.write(`${(f / FPS).toFixed(1)}s:${y} `); continue; }
    const buf = await page.screenshot({ type: "jpeg", quality: 93 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
    if (f % 150 === 0) console.log(`frame ${f}/${total} y=${y}`);
  }
  if (ff) { ff.stdin.end(); await new Promise((r) => ff.on("close", r)); }
  await browser.close();
  console.log("\ndone");
})().catch((e) => { console.error("ERR", e); process.exit(1); });

// Film a live site frame by frame on a virtual clock, for the SiteWindow previews of sites that
// refuse to be framed, on the clock in vclock.cjs: timers, animation frames, CSS and Web Animations
// all step 1/30 s a frame, so every frame lands however slow the Mac is. A real-time screencast of these pages only reached about 2 frames a second.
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
// CRM and ERP (their sign-in pages, which animate by themselves):
//   URL=https://crm.ui.o2tech.ai/ W=1280 H=800 FIRST=14 node scripts/o2/film-site.cjs public/assets/o2/live/crm.mp4 0 0
//   URL=https://erp.ui.o2tech.ai/ W=1280 H=800 FIRST=14 node scripts/o2/film-site.cjs public/assets/o2/live/erp.mp4 0 0
// --dry prints the scroll position over time without filming. The DFM workbench and the claim page
// need a hand on the page: film-dfm.cjs and film-claim.cjs.
const puppeteer = require("puppeteer-core");
const { spawn } = require("child_process");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const CLOCK = require("./vclock.cjs");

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

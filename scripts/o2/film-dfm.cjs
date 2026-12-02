// Film the PCB DFM Workbench (dfm.ui.o2tech.ai) on the virtual clock. Its home page stands still, so
// the film opens a finished run and only touches view controls: the finding as it opens, Fit (the
// whole board), 3D, then the Top and Iso cameras. Nothing in the run is changed: never click Fixed,
// Reopen, Skip, Star, Edit or Delete here, they change what everyone else sees.
//
//   node scripts/o2/film-dfm.cjs public/assets/o2/live/dfm.mp4 [job id]
const puppeteer = require("puppeteer-core");
const { spawn } = require("child_process");
const CLOCK = require("./vclock.cjs");

const FPS = 30;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const out = process.argv[2];
  const job = process.argv[3] || "7eff0f611e38"; // run 32964-002
  const browser = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true, args: ["--hide-scrollbars", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(CLOCK);
  await page.goto(`https://dfm.ui.o2tech.ai/#job=${job}`, { waitUntil: "load", timeout: 60000 });
  const step = () => page.evaluate(() => window.__vt.advance(1000 / 30));
  // the run and its board arrive over the network: 10 s of the page's time, with real time between steps
  for (let i = 0; i < 300; i++) { await step(); await wait(30); }

  const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "21", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], { stdio: ["pipe", "inherit", "inherit"] });
  let n = 0;
  const frames = async (seconds) => {
    for (let f = 0; f < Math.round(seconds * FPS); f++) {
      await step();
      const buf = await page.screenshot({ type: "jpeg", quality: 93 });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
      if (++n % 150 === 0) console.log(`frame ${n}`);
    }
  };
  // a view control, pressed in the page so no pointer hovers anything
  const press = (label) =>
    page.evaluate((label) => {
      const b = [...document.querySelectorAll("button")].find((e) => e.innerText.trim() === label && e.offsetParent);
      if (!b) throw new Error(`no ${label} button`);
      b.click();
    }, label);

  await frames(2.6); // the finding the run opens on
  await press("Fit");
  await frames(3.2); // the whole board
  await press("3D");
  await frames(5);
  await press("Top");
  await frames(3);
  await press("Iso");
  await frames(3.6);

  ff.stdin.end();
  await new Promise((r) => ff.on("close", r));
  console.log(`done, ${n} frames`);
  await browser.close();
  process.exit(0);
})().catch((e) => { console.error("ERR", e); process.exit(1); });

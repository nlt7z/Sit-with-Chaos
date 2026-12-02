// Render the BOM V2 film: film.html is a pure function of the frame number, so this asks it for each
// frame, takes its picture and pipes it to ffmpeg. It expects the frames in ./film/f beside this
// file's working copy (see README.md).
//   node render.cjs out.mp4            the whole film (about 6 minutes)
//   node render.cjs check.jpg 600      one frame, to look at a shot
const puppeteer = require("puppeteer-core");
const { spawn } = require("child_process");
(async () => {
  const out = process.argv[2];
  const browser = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true, args: ["--hide-scrollbars", "--allow-file-access-from-files"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
  await page.goto("file://" + (process.env.FILM || __dirname + "/film.html"), { waitUntil: "networkidle2" });
  await page.evaluate(() => document.fonts.ready);
  const { fps, frames } = await page.evaluate(() => window.FILM);
  const first = +process.argv[3] || 0, last = process.argv[4] ? +process.argv[4] : frames - 1;
  if (out.endsWith(".jpg")) {
    await page.evaluate((f) => window.renderFrame(f), first);
    await page.screenshot({ path: out, type: "jpeg", quality: 88 });
  } else {
    const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", String(fps), "-i", "-", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], { stdio: ["pipe", "inherit", "inherit"] });
    for (let f = first; f <= last; f++) {
      await page.evaluate((f) => window.renderFrame(f), f);
      const buf = await page.screenshot({ type: "jpeg", quality: 94 });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
      if (f % 150 === 0) console.log(`frame ${f}/${last}`);
    }
    ff.stdin.end();
    await new Promise((r) => ff.on("close", r));
  }
  console.log("done", out, "frames", frames, "seconds", (frames / fps).toFixed(1));
  await browser.close();
  process.exit(0);
})().catch((e) => { console.error("ERR", e); process.exit(1); });

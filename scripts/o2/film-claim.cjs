// Film O2's claim page (~/Documents/O2-artifacts/claim-onboarding/index.html) from the first screen
// to "Your turn", frame by frame on the virtual clock: the email is typed, the two fields filled, an
// answer picked, the credit lands, the tour of the BOM page plays, the last screen holds.
//
//   node scripts/o2/film-claim.cjs public/assets/o2/o2-claim.mp4
const puppeteer = require("puppeteer-core");
const { spawn } = require("child_process");
const os = require("os");
const path = require("path");
const CLOCK = require("./vclock.cjs");

const PAGE = "file://" + path.join(os.homedir(), "Documents/O2-artifacts/claim-onboarding/index.html");
const FPS = 30;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const out = process.argv[2];
  const browser = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true, args: ["--hide-scrollbars", "--allow-file-access-from-files"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(CLOCK);
  await page.goto(PAGE, { waitUntil: "load", timeout: 60000 });
  const step = () => page.evaluate(() => window.__vt.advance(1000 / 30));
  // let the fonts arrive and the band spread out before the film starts
  for (let i = 0; i < 150; i++) { await step(); await wait(20); }
  await page.evaluate(() => document.fonts.ready);

  const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], { stdio: ["pipe", "inherit", "inherit"] });
  let n = 0;
  const frames = async (seconds) => {
    for (let f = 0; f < Math.round(seconds * FPS); f++) {
      await step();
      const buf = await page.screenshot({ type: "jpeg", quality: 93 });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
      if (++n % 150 === 0) console.log(`frame ${n}`);
    }
  };
  const type = async (selector, text, per = 0.07) => {
    await page.focus(selector);
    for (const ch of text) { await page.keyboard.type(ch); await frames(per); }
  };

  await frames(3.2); // the claim screen
  await type("#s-email", "alex@baycircuits.com");
  await frames(0.5);
  await page.keyboard.press("Enter"); // → who should we credit
  await frames(1.6);
  await type("#f-name", "Alex Chen");
  await frames(0.3);
  await type("#f-company", "Bay Circuits");
  await frames(0.4);
  await page.click('input[name="pain"][value="messy"]');
  await frames(0.9);
  await page.click('#form button[type="submit"]'); // → the credit lands, then the tour plays by itself
  await frames(4.3 + 0.9 + 5 * 4.6 + 0.6);
  await frames(3.6); // "Your turn."

  ff.stdin.end();
  await new Promise((r) => ff.on("close", r));
  console.log(`done, ${n} frames`);
  await browser.close();
  process.exit(0);
})().catch((e) => { console.error("ERR", e); process.exit(1); });

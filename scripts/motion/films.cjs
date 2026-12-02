// Film the Lab wall's motion pieces in high definition.
//
//   node scripts/motion/films.cjs                 every piece whose film is missing or older than its demo
//   node scripts/motion/films.cjs <id> …          just these
//   node scripts/motion/films.cjs --all           every piece again
//   node scripts/motion/films.cjs --shard 1/3     one share of the work (run three of these side by side)
//
// The library's own hover films are 720 × 450 at CRF 30, made for small cards; on the Lab wall a tile is
// three to a row and cropped to the piece, so they were stretched two to three times and looked soft.
// This films each piece the way the library does (tools/preview.cjs: the demo as a tile, on the library's
// virtual clock, a few seconds long) but at two device pixels a CSS pixel: 1600 × 1000, CRF 26, into
// public/assets/motion/<id>.mp4, with a 1280 × 800 still beside it. The library's server must be running
// (python3 -I tools/serve.py in ~/Desktop/qbix/motion, http://localhost:5180). Nothing in the library is written.
const puppeteer = require("puppeteer-core");
const { spawn, execFileSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const LIB = path.join(os.homedir(), "Desktop/qbix/motion");
const OUT = path.resolve(__dirname, "../../public/assets/motion");
const CLOCK = require(path.join(LIB, "tools/vclock.cjs"));
const FPS = 24;

const metaOf = (id) => {
  const src = fs.readFileSync(path.join(LIB, "demos", `${id}.html`), "utf8");
  const m = src.match(/<script type="application\/json" id="qm-meta">\s*([\s\S]*?)\s*<\/script>/);
  try { return m ? JSON.parse(m[1]) : {}; } catch { return {}; }
};
// long enough for one turn of the piece's own loop, no longer (as tools/preview.cjs)
const secsFor = (m) => {
  switch (m.kind) {
    case "states": return Math.min(9, 1.8 * ((m.n || 3) + 1));
    case "scroll": return 8;
    case "pointer": case "loop": return 5;
    case "hover": return 4.5;
    default: return 4;
  }
};

(async () => {
  const args = process.argv.slice(2);
  const all = args.includes("--all");
  const shardAt = args.indexOf("--shard");
  const [part, parts] = shardAt >= 0 ? args[shardAt + 1].split("/").map(Number) : [1, 1];
  const asked = args.filter((a, i) => !a.startsWith("--") && (shardAt < 0 || i !== shardAt + 1));
  const mark = path.resolve(__dirname, "hd.txt"); // films made here are listed in this file, so the library's small ones are told apart
  const hd = new Set(fs.existsSync(mark) ? fs.readFileSync(mark, "utf8").split("\n").filter(Boolean) : []);
  const demos = fs.readdirSync(path.join(LIB, "demos")).filter((f) => f.endsWith(".html")).map((f) => f.slice(0, -5)).sort();
  const ids = (asked.length ? asked : demos.filter((id) => {
    if (all) return true;
    const v = path.join(OUT, `${id}.mp4`);
    return !hd.has(id) || !fs.existsSync(v) || fs.statSync(v).mtimeMs < fs.statSync(path.join(LIB, "demos", `${id}.html`)).mtimeMs;
  })).filter((_, i) => i % parts === part - 1);

  const browser = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true, args: ["--hide-scrollbars", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
  let done = 0;
  for (const id of ids) {
    if (!fs.existsSync(path.join(LIB, "demos", `${id}.html`))) continue;
    const m = metaOf(id);
    const P = m.preview && typeof m.preview === "object" ? m.preview : {};
    const speed = Math.max(0.25, Number(P.speed) || 1), stepMs = (1000 / FPS) * speed;
    const n = Math.round((Number(P.secs) || secsFor(m)) * FPS);
    const out = path.join(OUT, `${id}.mp4`), tmp = path.join(OUT, `${id}.part.mp4`);
    const page = await browser.newPage();
    let ff = null;
    try {
      await page.setViewport({ width: 800, height: 500, deviceScaleFactor: 2 });
      await page.evaluateOnNewDocument(CLOCK);
      await page.goto(`http://localhost:5180/demos/${id}.html?tile`, { waitUntil: "load", timeout: 120000 });
      await page.evaluate(() => (document.fonts ? document.fonts.ready.then(() => 1) : 1)).catch(() => {});
      await new Promise((r) => setTimeout(r, 300));
      await page.evaluate(() => { for (let i = 0; i < 3; i++) window.__vt.advance(1000 / 24); });
      for (let gone = 0; gone < (Number(P.skip) || 0); gone += 1000 / FPS) {
        await page.evaluate((dt) => window.__vt.advance(dt), 1000 / FPS);
        await page.screenshot({ type: "jpeg", quality: 60 });
      }
      ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", "26", "-pix_fmt", "yuv420p", "-an", "-movflags", "+faststart", tmp], { stdio: ["pipe", "inherit", "inherit"] });
      const closed = new Promise((r) => ff.on("close", r));
      for (let i = 0; i < n; i++) {
        await page.evaluate((dt) => window.__vt.advance(dt), stepMs);
        const buf = await page.screenshot({ type: "jpeg", quality: 92 });
        if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
      }
      ff.stdin.end();
      if ((await closed) !== 0) throw new Error("ffmpeg failed");
      fs.renameSync(tmp, out);
      // the still: the moment the library takes its thumbnail at, or two fifths of the way in
      const at = Math.min((n - 1) / FPS, m.shot ? Number(m.shot) / 1000 / speed : (n / FPS) * 0.4);
      execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", at.toFixed(2), "-i", out, "-frames:v", "1", "-vf", "scale=1280:-2:flags=lanczos", "-q:v", "4", path.join(OUT, `${id}.jpg`)]);
      fs.appendFileSync(mark, id + "\n");
      done++;
      console.log(`✓ ${id}  ${(fs.statSync(out).size / 1024).toFixed(0)} KB  ${(n / FPS).toFixed(1)} s`);
    } catch (e) {
      console.log(`✗ ${id}  ${String(e.message).slice(0, 120)}`);
      try { ff && ff.kill("SIGKILL"); } catch {}
      try { fs.unlinkSync(tmp); } catch {}
    } finally {
      await page.close().catch(() => {});
    }
  }
  await browser.close();
  console.log(`${done}/${ids.length} films`);
  process.exit(0);
})();

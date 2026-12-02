// Sync the Lab wall with the Qbix Motion library on this Mac.
//
//   node scripts/motion/sync.cjs
//
// Reads ~/Desktop/qbix/motion (data.js = the catalogue, tools/boxes.json = where
// each piece's content sits in its 800 × 500 tile), takes the Studio pieces
// (the ones with an `added` date), copies each one's hover film and thumbnail
// into public/assets/motion/, and writes app/vibe-coding/motion-pieces.json,
// newest first. Which of them the Lab page shows is app/vibe-coding/selected.ts.
const fs = require("fs");
const path = require("path");
const os = require("os");

const LIB = path.join(os.homedir(), "Desktop/qbix/motion");
const ROOT = path.resolve(__dirname, "../..");
const OUT = path.join(ROOT, "public/assets/motion");

const w = {};
new Function("window", fs.readFileSync(path.join(LIB, "data.js"), "utf8"))(w);
const lib = w.QMLIB;
const items = lib.items || Object.values(lib).find(Array.isArray);
const boxes = JSON.parse(fs.readFileSync(path.join(LIB, "tools/boxes.json"), "utf8"));
const cats = Object.fromEntries(lib.cats.map((c) => [c.id, c.title]));

fs.mkdirSync(OUT, { recursive: true });
const pieces = [];
for (const it of items) {
  if (!it.added) continue;
  const film = path.join(LIB, "previews", `${it.id}.mp4`);
  const thumb = path.join(LIB, "thumbs", `${it.id}.jpg`);
  if (!fs.existsSync(film) || !fs.existsSync(thumb)) {
    console.log("! no film or thumbnail:", it.id);
    continue;
  }
  fs.copyFileSync(film, path.join(OUT, `${it.id}.mp4`));
  fs.copyFileSync(thumb, path.join(OUT, `${it.id}.jpg`));
  pieces.push({
    id: it.id,
    title: it.title,
    cat: cats[it.cat] || it.cat,
    added: it.added,
    // x, y, width, height of the content inside the 800 × 500 tile
    box: boxes[it.id] || [0, 0, 800, 500],
  });
}
// newest first; within a day, the catalogue's own order
pieces.sort((a, b) => b.added.localeCompare(a.added));

// drop films of pieces that left the library
const keep = new Set(pieces.flatMap((p) => [`${p.id}.mp4`, `${p.id}.jpg`]));
for (const f of fs.readdirSync(OUT)) if (!keep.has(f)) fs.unlinkSync(path.join(OUT, f));

fs.writeFileSync(path.join(ROOT, "app/vibe-coding/motion-pieces.json"), JSON.stringify(pieces, null, 1) + "\n");
console.log(`${pieces.length} pieces → public/assets/motion, app/vibe-coding/motion-pieces.json (library built ${lib.built})`);

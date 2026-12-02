// Sync the Lab wall with the Qbix Motion library on this Mac.
//
//   node scripts/motion/sync.cjs
//
// Reads ~/Desktop/qbix/motion (data.js = the catalogue, tools/boxes.json = where
// each piece's content sits in its 800 × 500 tile, exports/ = the films Yuan
// has downloaded), and writes app/vibe-coding/motion-pieces.json in the order
// the Lab page shows them (below). A piece that has no high-definition film yet
// gets the library's small hover film and thumbnail in public/assets/motion/;
// run `node scripts/motion/films.cjs` afterwards to film the new ones properly.
//   1. the pieces Yuan has downloaded a film of, latest download first
//   2. the other dated pieces, newest first
//   3. the early pieces (no date), in the catalogue's order
//   4. the 3D pieces (three.js), last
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

// the films downloaded from the library: exports/<id>-<format>-<secs>s.mp4, by the time each was made
const downloaded = {};
for (const f of fs.readdirSync(path.join(LIB, "exports"))) {
  const m = f.match(/^(.+)-(?:16x9|1x1|9x16)-\d+s\.mp4$/);
  if (!m) continue;
  const at = fs.statSync(path.join(LIB, "exports", f)).mtime.toISOString();
  if (!downloaded[m[1]] || at > downloaded[m[1]]) downloaded[m[1]] = at;
}

fs.mkdirSync(OUT, { recursive: true });
const hdList = path.join(__dirname, "hd.txt");
const HD = new Set(fs.existsSync(hdList) ? fs.readFileSync(hdList, "utf8").split("\n").filter(Boolean) : []);
const pieces = [];
items.forEach((it, i) => {
  const film = path.join(LIB, "previews", `${it.id}.mp4`);
  const thumb = path.join(LIB, "thumbs", `${it.id}.jpg`);
  if (!fs.existsSync(film) || !fs.existsSync(thumb)) {
    console.log("! no film or thumbnail:", it.id);
    return;
  }
  // a piece filmed in high definition (scripts/motion/films.cjs lists them in hd.txt) keeps that film;
  // a new piece gets the library's small one until films.cjs is run
  if (!HD.has(it.id) || !fs.existsSync(path.join(OUT, `${it.id}.mp4`))) {
    fs.copyFileSync(film, path.join(OUT, `${it.id}.mp4`));
    fs.copyFileSync(thumb, path.join(OUT, `${it.id}.jpg`));
  }
  const demo = fs.readFileSync(path.join(LIB, "demos", `${it.id}.html`), "utf8");
  const three = /three(\.min|-plus)\.js/.test(demo);
  const group = downloaded[it.id] ? 1 : three ? 4 : it.added ? 2 : 3;
  pieces.push({
    id: it.id,
    title: it.title,
    cat: cats[it.cat] || it.cat,
    ...(it.added ? { added: it.added } : {}),
    ...(downloaded[it.id] ? { downloaded: downloaded[it.id].slice(0, 10) } : {}),
    // x, y, width, height of the content inside the 800 × 500 tile
    box: boxes[it.id] || [0, 0, 800, 500],
    // 1 downloaded · 2 dated · 3 early · 4 3D
    tier: group,
    _k: group === 1 ? downloaded[it.id] : it.added || "",
    _i: i,
  });
});
// by group; inside a group latest first, then the catalogue's own order
pieces.sort((a, b) => a.tier - b.tier || b._k.localeCompare(a._k) || a._i - b._i);
for (const p of pieces) {
  delete p._k;
  delete p._i;
}

// drop films of pieces that left the library
const keep = new Set(pieces.flatMap((p) => [`${p.id}.mp4`, `${p.id}.jpg`]));
for (const f of fs.readdirSync(OUT)) if (!keep.has(f)) fs.unlinkSync(path.join(OUT, f));

fs.writeFileSync(path.join(ROOT, "app/vibe-coding/motion-pieces.json"), JSON.stringify(pieces, null, 1) + "\n");
console.log(`${pieces.length} pieces → public/assets/motion, app/vibe-coding/motion-pieces.json (library built ${lib.built})`);

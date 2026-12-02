// Stop-motion capture of one signed-in Chrome window (view only): set a scroll position in the page, take a
// still of that one window by its CoreGraphics id, repeat. Nothing is pressed except the BOM panel's Open and
// Close. See README.md for how the window is opened and what win.txt and cg.txt hold.
//   node capture.cjs panel | chat | panel2
const { execFileSync } = require("child_process");
const fs = require("fs");
const WIN = fs.readFileSync("win.txt", "utf8").trim(), CG = fs.readFileSync("cg.txt", "utf8").trim();
const js = (code) => execFileSync("osascript", ["-e", `on run argv\ntell application "Google Chrome" to return execute (active tab of window id ${WIN}) javascript (item 1 of argv)\nend run`, code], { encoding: "utf8" }).trim();
const shot = (file) => execFileSync("screencapture", ["-x", "-o", "-t", "jpg", `-l${CG}`, file]);
const wait = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const ease = (p) => p * p * p * (p * (p * 6 - 15) + 10);
const Q = (sel) => `document.querySelector(${JSON.stringify(sel)})`;
function seq(name, n, set) {
  for (let i = 0; i < n; i++) {
    js(set(ease(i / (n - 1))));
    wait(70);
    shot(`cap/${name}_${String(i).padStart(4, "0")}.jpg`);
  }
  console.log(name, n, "frames");
}
const press = (label) => js(`(() => { const b = [...document.querySelectorAll("button")].find((e) => (e.innerText || e.getAttribute("aria-label") || e.title || "").trim().replace(/\\s+/g, " ") === ${JSON.stringify(label)} && e.getClientRects().length); if (!b) return "no ${label}"; b.click(); return "ok"; })()`);

const part = process.argv[2];
if (part === "panel") {
  // the BOM panel is open: the table, down its 39 lines, then across to its prices
  js(`(${Q(".chat-feed")}.scrollTop = 0, ${Q(".table-wrap")}.scrollTop = 0, ${Q(".table-wrap")}.scrollLeft = 0, "reset")`);
  wait(600);
  shot("cap/panel_top.jpg");
  seq("tableX", 50, (p) => `(${Q(".table-wrap")}.scrollLeft = ${190} * ${p}, "x")`);
  js(`(${Q(".table-wrap")}.scrollLeft = 0, "x0")`);
  wait(300);
  seq("tableY", 170, (p) => `(${Q(".table-wrap")}.scrollTop = ${1079} * ${p}, "y")`);
}
if (part === "chat") {
  // the panel closed: the conversation alone
  console.log("close:", press("Close the BOM"));
  wait(1500);
  js(`(${Q(".chat-feed")}.scrollTop = 0, "reset")`);
  wait(600);
  shot("cap/chat_top.jpg");
  const rail = js(`(() => { const t = ${Q(".summary-rail-track")}; return t ? String(t.scrollWidth - t.clientWidth) : "0"; })()`);
  console.log("summary rail can move", rail);
  seq("rail", 70, (p) => `(${Q(".summary-rail-track")}.scrollLeft = ${Number(rail)} * ${p}, "r")`);
  js(`(${Q(".summary-rail-track")}.scrollLeft = 0, "r0")`);
  wait(300);
  const far = Number(js(`String(${Q(".chat-feed")}.scrollHeight - ${Q(".chat-feed")}.clientHeight)`));
  console.log("chat can scroll", far);
  seq("chat", 130, (p) => `(${Q(".chat-feed")}.scrollTop = ${far} * ${p}, "c")`);
}
if (part === "panel2") {
  // the table again, down its lines with the supplier and stock columns in view, so the film can go across and then down in one move
  console.log("open:", press("Open"));
  wait(2500);
  js(`(${Q(".chat-feed")}.scrollTop = 0, ${Q(".table-wrap")}.scrollTop = 0, ${Q(".table-wrap")}.scrollLeft = 190, "reset")`);
  wait(600);
  seq("tableYB", 170, (p) => `(${Q(".table-wrap")}.scrollLeft = 190, ${Q(".table-wrap")}.scrollTop = ${1079} * ${p}, "y")`);
  console.log("close:", press("Close the BOM"));
}

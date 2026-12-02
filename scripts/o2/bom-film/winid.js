// the CoreGraphics ids and bounds of Chrome's on-screen windows, for screencapture -l
ObjC.import("CoreGraphics");
function run() {
  const list = ObjC.deepUnwrap(ObjC.castRefToObject($.CGWindowListCopyWindowInfo($.kCGWindowListOptionOnScreenOnly, 0)));
  return list.filter((e) => e.kCGWindowOwnerName === "Google Chrome" && e.kCGWindowLayer === 0).map((e) => `${e.kCGWindowNumber}:${e.kCGWindowBounds.X},${e.kCGWindowBounds.Y},${e.kCGWindowBounds.Width}x${e.kCGWindowBounds.Height}`).join(" ");
}

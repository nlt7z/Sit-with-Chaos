# BOM V2 product film

`public/assets/o2/o2-bom-film.mp4` (35 s, 1920 × 1080): the landing hero and one landing section, then the
signed-in product on test1 (a finished quote for the STM32F3348 Discovery board, a public eval board): the
quote and its summary, the conversation, the BOM table, the export bar, the end card. Captions are the
product's own sentences.

## How it is made

1. **Landing clips** come from the frame-by-frame recording of `https://test1.ui.o2tech.ai/welcome`
   (`scripts/o2/film-site.cjs` with GLIDE): frames 0 to 3.6 s (`hero_%04d.jpg`) and 7.4 to 11 s (`land_%04d.jpg`).
2. **Product footage** needs a signed-in session, which only Yuan's own Chrome has. With Chrome's
   View > Developer > Allow JavaScript from Apple Events turned on:
   - `open -na "Google Chrome" --args --profile-directory="Profile 11" --new-window https://test1.ui.o2tech.ai/bom`
   - put Chrome's AppleScript id of that window in `win.txt`, and its CoreGraphics id (from
     `osascript -l JavaScript winid.js`, matched by bounds) in `cg.txt`
   - open a BOM in it, then `node capture.cjs panel`, `chat`, `panel2`: each sets a scroll position by
     script and takes a still of that one window (`screencapture -l`), so it works while other windows
     cover it and never touches the real mouse or keyboard.
   - crop the browser chrome off: `ffmpeg -i cap/chat_%04d.jpg -vf "crop=2880:1756:0:174" -q:v 3 film/f/chat_%04d.jpg`
3. **The cut** is `film.html`: scenes, camera moves and captions as a function of the frame number.
   `node render.cjs out.mp4` renders it.

Only view actions: scrolling, the panel's Open and Close. Never Export, Share, Create order, Mark
reviewed, Accept, or sending a message.

The frames (about 600 JPEGs) are kept outside the repo, in `~/Downloads/o2-feature-film/bom-v2/`.

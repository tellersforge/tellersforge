# Tools for the JavaScript skins in the app

The Story Guide app paints every skin after Deep Hauler with the skin's own JavaScript (`skins/` at the top of
the project). These tools read the skins' preview pages and make the app's catalogue. Node with Playwright and
Python 3 with fontTools (and skia-pathops) are needed. Run from `story-guide-screen/`, with a small static
server on `skins/` (for example `python3 -m http.server 8000` in `skins/`).

1. `probe.js`: opens each preview and records which painter paints which part (wall, header, page, hero card,
   button, status lamp) and with what options. Its output was turned into `SKINS` in
   `hostApp/src/main/resources/web/skins/app/app-skins.js` (edit that by hand for a new skin; copy a similar row).
2. `looks.js`: reads each preview's colours, fonts and text styles into `looks.json`.
3. `gen_looks.py looks.json`: makes `shared/.../screens/SkinLooks.kt`, `web/skins/app/looks.js`, `fonts.json`, and
   the `SkinId` lines (in `/tmp/enum.txt`) to paste into `shared/.../game/StoryPack.kt`.
4. `fetch_fonts.py`: fetches the fonts in `fonts.json` from Google Fonts and cuts them (Latin only, overlaps removed)
   into `hostApp/src/main/resources/web/fonts/`. Add each new family's licence file there too.
5. `ref.js` and `cmp.py`: paint every part in Chromium and compare with the app's pictures (a check, not a step).

A new skin also needs its script lines in `web/skins/app/scripts.txt` (in the order its preview loads them) and,
if it has decor, a line in `DECOR` or `OWN_DECOR` in `app-skins.js`.

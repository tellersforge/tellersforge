# Teller's Forge app skins

Skins for the Teller's Forge apps (Story Guide app first, later the Writing Suite and others).
A skin is chosen on two axes, era x style, and is set per game in the story's brief.
Every texture is painted in code at load time from noise. No picture files.

| Skin | Era | Textures | Status |
|---|---|---|---|
| [Tavern Table](tavern-table/) | Fantasy | oak plank table, parchment, tooled leather with saddle stitching, aged brass | Approved by Danny 2026-12-07 |
| [Wildlands](wildlands/) | Post-apocalyptic | barn boards, manila card with masking tape, rusted corrugated steel, chipped enamel | First preview 2026-12-07 |

Shared code: `lib/textures.js` holds the helpers (seeded random, value noise, fBm, cellular noise) and the first painters (plank table, parchment, leather, brass).

Each skin folder holds:
- its own painters where needed (for example `wildlands/wildlands.js`).
- `index.html`: a preview of the skin on a sample Story Guide host screen. Open it in a browser.
- `SOURCES.md`: the tutorials each texture follows.

Rules from Danny's reviews (apply to every skin):
- Fine detail such as brush strokes is painted at the screen's real pixel size and repainted on zoom, so it always looks barely big enough to see.
- Wood grain parts around a knot, centred on it in both directions.
- Emboss light comes from the top left. Keep emboss soft (feathered about 1 px).
- A stitch is one straight line between two holes and never bends; stitches may share a corner hole. Holes are barely bigger than the thread. Threads are round in profile.

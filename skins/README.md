# Teller's Forge app skins

Skins for the Teller's Forge apps (Story Guide app first, later the Writing Suite and others).
A skin is chosen on two axes, era x style, and is set per game in the story's brief.
Every texture is painted in code at load time from noise. No picture files.

| Skin | Era | Textures | Status |
|---|---|---|---|
| [Tavern Table](tavern-table/) | Fantasy | oak plank table, parchment, tooled leather with saddle stitching, aged brass | Approved by Danny 2026-12-07 |
| [Wildlands](wildlands/) | Post-apocalyptic | barn boards, manila card with masking tape, ripped notebook page, rusted corrugated steel, chipped porcelain enamel, stains | Approved by Danny 2026-12-07 |
| [Deep Hauler](hauler/) | Far-future sci-fi | rubber deck mat, brushed aluminium, worn hazard paint, frosted backlit acrylic keys, black screen | Approved by Danny 2026-12-07 |
| [Georgian Study](imperial/) | 18th century (1700s England, Roman touches) | mahogany writing desk, Portland stone frieze with Roman capitals, laid paper, red morocco book-label buttons, tooled morocco inlay | Approved by Danny 2026-12-07 (18th century, not Mireth-specific) |
| [Captain's Cabin](cabin/) | 18th century, tropical pirates (from Georgian Study) | salt-bleached teak deck, painted name board, tarred rope, sea chart paper with stains, verdigris brass buttons, salt-stained log, wax seals | Approved by Danny 2026-12-07 |
| [Trading Post](trading/) | 18th century, colonial Boston (from Georgian Study) | half-timbered oak frame with plastered brick fill, fallen patches showing the red brick; solid oak signboard header with white painted title; the rest from the Georgian Study (laid paper, red morocco label buttons, wax seals) and a soft brown leather hero card | Approved 2026-12-07 |
| [Baroque Court](baroque/) | 18th century, Central Europe (from Georgian Study) | Elbe sandstone ashlar wall, cream stucco frieze with gilt mouldings and gilt Fraktur title, laid paper, Meissen-style porcelain buttons, crimson velvet hero card in gold braid, wax seals | Approved 2026-12-07 |
| [Medieval Hall](medieval/) | Middle Ages | coursed rubble-stone wall with sandy lime mortar, oak beam with beaten wrought-iron straps, vellum, beaten wrought-iron buttons with struck silver letters, wool tapestry hero card, wax seals | Approved 2026-12-07 |
| [Investigator's Office](office/) | 1920s (cosmic horror) | damask wallpaper with water stains, frosted glass door panel with gilt letters, typing bond, typewriter key buttons, manila case folder hero card, Bakelite pilot lamps | Approved 2026-12-07 |
| [Gothic Haven](gothic/) | Modern day (gothic horror) | black marble, black lacquer band with silver beads, ivory mourning card, garnet cabochon buttons, maroon leather hero card, candles | Approved 2026-12-07 |
| [Star Liner](starliner/) | far future (space opera, galactic empire) | tall typed steel wall panels with bright lit slot grilles, glossy dark deck band, grey steel frames around black face plates with framed control groups, large flat incandescent-backlit buttons (rectangles plus true circles, hexagons, octagons), dead decorative controls, amber readout, round indicator lamps | Approved 2026-12-08 |
| [Cathedral Ship](cathedral/) | far future (grimdark future fantasy) | dark stone nave bays with stained-glass windows lit from outside, blackened iron band with brass strips, aged parchment in iron frames, worn brass plate buttons, green phosphor screen in a brass bezel, wax seals with prayer strips | Approved 2026-12-08 |
| [Neon Alley](neon/) | near future (cyberpunk) | wet concrete wall panels lit by neon tube signs with invented glyphs, roller shutter header with a neon line, smoked polycarbonate panels with hex bolts, backlit mechanical keycap buttons, holographic foil ID card, LED lamps | Approved 2026-12-08 |
| [Border Town](border/) | 1870s frontier (Western) | whitewashed adobe with fallen patches showing mud bricks, sun-bleached false-front sign with a worn red painted name, wanted-poster handbills nailed up, saddle leather buttons with burnished edges, chalk slate in a pine frame, clay poker chips | Approved 2026-12-08 |
| [Inventor's Workshop](steam/) | Victorian steampunk | riveted copper boiler-house wall with brass pipes, valve wheel and gauge, brass band header, cyanotype blueprint pages with workshop things lying on them (pocket watch, goggles, clock key, spring, dividers, pencil, monocle, brass cogs; never over text), ivory keys in brass rims, steel plate hero with counter windows, filament bulbs | Approved 2026-12-08 |
| [Gothic Manor](manor/) | 1880s (Victorian gothic horror) | dark fumed oak linenfold panelling made to one pattern, carved oak cornice hung with a black crepe swag pinned with jet, black-bordered mourning paper, polished jet buttons, old foxed mirror hero card, oil lamp flames | Approved 2026-12-08 |
| [Roman Villa](roman/) | Early Roman Empire | Pompeian red fresco wall (crazed, flaked to plaster), white marble cornice with dentils, papyrus pages, black-and-white mosaic buttons, wax tablet hero with scratched letters (V for U), gold and bronze coins with a laureate profile | Approved 2026-12-08 |
| [Scribe's Hall](egypt/) | Ancient Egypt (New Kingdom Thebes) | painted limestone ashlar with block border and striped dado, gorge cornice header, papyrus pages with herbs, grain, beads and the odd implement lying on them (never over text), blue faience buttons, ebony hero card with ivory inlay, carnelian bead status | Approved 2026-12-08 |
| [Tea House](wa/) | Edo-period Japan | shoji screens lit from behind with ink-wash landscape sliding panels among them, cedar beam with bronze nail covers, washi pages with small ink paintings, plum petals and the odd brush or ink stick (never over text), black lacquer buttons with sprinkled gold, indigo cotton hero card with sashiko stitches, paper lamps; Yuji Boku brush lettering | Approved 2026-12-08 |
| [Warlord's Hold](hold/) | Bronze-age barbaric fantasy | cyclopean dry-stone wall, hammered bronze band, laced rawhide pages with plunder and feast leavings lying on them (torc, arm ring, hacksilver, amber, sling stones, wolf fangs, arrowhead, knife, knucklebones; never over text), bone plaque buttons, smoked leather hero card with whip-stitched thong, ember dish status | Approved 2026-12-08 |
| [Desert Refuge](dune/) | Desert-planet science fiction | rock-cut cross-bedded sandstone with pick marks, sand-scoured salvaged metal beam, woven tent cloth pages with a clay water cup, power cell, data chip, beetle, dates and the odd curved dagger lying on them (never over text), indigo-glazed tile buttons, amber-lit slate screen hero card, water-bead lamps | Approved 2026-12-08 |

In the Story Guide app (2026-12-07): all three skins are built in. The app uses Kotlin copies of these painters (`story-guide-screen/shared/src/commonMain/kotlin/org/tellersforge/screen/skin/`), checked pixel by pixel against the JavaScript; its browser page uses the JavaScript files here as they are. **Keep the two in step:** when a painter here changes, change its Kotlin copy too.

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
- Button wear and chips stay near the rim, sparse, and never under the text. Each button is painted at its own size.
- Fonts fit the world: no typewriters after the apocalypse; use handwriting.
- Any page may carry a water, ink or aged blood stain, rolled separately for each surface (Wildlands default 33%). A stain never spills onto another surface and never ends in a hard cut.
- Separate boards never share a shape: each long edge is cut straight or warped on its own, so gaps vary. The grain never follows the edge's wobble.
- Weathered edges wear back between the grain lines (soft early wood goes first, hard grain lines stay). Board ends keep a light ragged cut.
- Grain lines never cross or overlap; the fine fibres run along the year rings.
- No moire: fine detail is sized in screen pixels and never goes below about one screen pixel.
- Rust is speckles at screen-pixel size over a light tint, not a solid painted coat.
- Status lights are real LEDs; an off LED still shows as a dark lens in its bezel.
- Lit and unlit states must differ clearly (an unlit key is much darker than a lit one).
- No visible repeating tiles; a surface that would show a repeat is painted at its own size.
- Era-true hardware: on an old-style screen there are no buttons on the glass; its keys sit just off the screen, lined up with the rows they act on.
- Imperial era look (Danny): think 1700s English with Roman touches. Roman concrete must never look like modern concrete. No modern notebook ruling on period paper. Status marks are wax seals (on) and seal stains (off), not lights. Gold lettering: the dark reflection band takes most of each letter, at full brightness, pressed into the leather.

# Trading Post skin (18th century, colonial Boston): sources

Derived from the Georgian Study (../imperial/): same laid paper, deckled edges, wax seal status marks and gold lettering, moved to a colonial trading office in Boston (Danny: red brick like Boston). Uses ../lib/textures.js and ../imperial/imperial.js.

Fonts (Google Fonts, open licence): Stardos Stencil (shipping marks), Libre Caslon Text (everything else).

| Texture | How it is made | Sources |
|---|---|---|
| Plaster over brick | Danny's idea after bare brick and whitewash didn't work: an old lime plaster wall with a few patches fallen off, red Flemish-bond brick showing through. Patch shapes come from a large fBm field thresholded (about a quarter of the area at most), its edge broken up by fine fBm so it crumbles; the plaster lip is lit on the edge facing the light and dark on the far side, the brick inside is shadowed under the plaster rim (plaster has thickness), and a few loose crumbs of plaster cling near the edges. Plaster: warm lime with soft mottling and faint hairline cracks. Brick: Flemish bond (stretcher and header alternate in each course, headers over the middle of the stretchers), per-brick colour and tooth, lime mortar set back. Full screen resolution. | Wikipedia, Brickwork (Flemish bond), https://en.wikipedia.org/wiki/Brickwork#Flemish_bond ; Wikipedia, Lime plaster, https://en.wikipedia.org/wiki/Lime_plaster ; Inigo Quilez, fBm, https://iquilezles.org/articles/fbm ; Book of Shaders, Patterns, https://thebookofshaders.com/09/ |
| Tea-chest header | Pale pine boards (the shared plank wood in dusty pine). Title stencilled like a shipping mark in red-brown, worn by a noise mask (dry-brush gaps). | Lode V., https://lodev.org/cgtutor/randomnoise.html ; Inigo Quilez, fBm |
| Ledger paper | Laid paper from the Georgian Study, sun-faded paler, deckled; stains 33% per sheet, fading before the edge. | Wikipedia, Laid paper, https://en.wikipedia.org/wiki/Laid_paper |
| Pewter buttons | The shared brass painter (speckle + short motion blur) in grey, very gentle, so it reads as soft tin alloy, faintly mottled (fBm), darker aged rim, a soft dent here and there never under the lettering; soft sheen gradient in CSS; stamped dark lettering. Replaced woven cane and then milk paint (Danny liked neither). Each button at its own size. | Lode V., https://lodev.org/cgtutor/randomnoise.html ; Inigo Quilez, fBm, https://iquilezles.org/articles/fbm |
| Red lacquer panel | Deep red lacquer box lid, sun-faded toward one side, faint crazing along Worley cell borders, worn gilt line pressed in. At the card's own size. | POV-Ray, Crackle pattern, https://www.povray.org/documentation/view/3.6.1/372/ ; Book of Shaders, Cellular noise, https://thebookofshaders.com/12/ |
| Status marks | Wax seal with ribbon (on) and seal stain (off), from the Georgian Study. | see ../imperial/SOURCES.md |

trading.js also keeps the earlier wall painters (bare brick, whitewashed brick, limewash), unused in the preview.

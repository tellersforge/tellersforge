# Trading Post skin (18th century, colonial Boston): sources

Derived from the Georgian Study (../imperial/): same laid paper, deckled edges, wax seal status marks and gold lettering, moved to a colonial trading office in Boston (Danny: red brick like Boston). Uses ../lib/textures.js and ../imperial/imperial.js.

Fonts (Google Fonts, open licence): Stardos Stencil (shipping marks), Libre Caslon Text (everything else).

| Texture | How it is made | Sources |
|---|---|---|
| Whitewashed brick | Danny felt the bare brick was too much, so the wall is the brick under a coat of limewash: bricks show as faint relief (their light and shade carried through the wash) and a warm tint where the wash is thin; bare red brick shows only where the wash has flaked off. The brick underneath: Flemish bond: each course alternates stretcher and header, the next course shifted so each header sits over the middle of a stretcher. About half the headers are darker glazed bricks with a faint sheen (the checkered colonial look). Per-brick colour, fBm tone, one-pixel tooth, pits, softened edges, lit top-left arris; pale lime mortar set back, shadowed under each brick. Full screen resolution. | Wikipedia, Brickwork (Flemish bond), https://en.wikipedia.org/wiki/Brickwork#Flemish_bond ; Book of Shaders, Patterns, https://thebookofshaders.com/09/ ; Inigo Quilez, fBm, https://iquilezles.org/articles/fbm |
| Tea-chest header | Pale pine boards (the shared plank wood in dusty pine). Title stencilled like a shipping mark in red-brown, worn by a noise mask (dry-brush gaps). | Lode V., https://lodev.org/cgtutor/randomnoise.html ; Inigo Quilez, fBm |
| Ledger paper | Laid paper from the Georgian Study, sun-faded paler, deckled; stains 33% per sheet, fading before the edge. | Wikipedia, Laid paper, https://en.wikipedia.org/wiki/Laid_paper |
| Pewter buttons | The shared brass painter (speckle + short motion blur) in grey, very gentle, so it reads as soft tin alloy, faintly mottled (fBm), darker aged rim, a soft dent here and there never under the lettering; soft sheen gradient in CSS; stamped dark lettering. Replaced woven cane and then milk paint (Danny liked neither). Each button at its own size. | Lode V., https://lodev.org/cgtutor/randomnoise.html ; Inigo Quilez, fBm, https://iquilezles.org/articles/fbm |
| Red lacquer panel | Deep red lacquer box lid, sun-faded toward one side, faint crazing along Worley cell borders, worn gilt line pressed in. At the card's own size. | POV-Ray, Crackle pattern, https://www.povray.org/documentation/view/3.6.1/372/ ; Book of Shaders, Cellular noise, https://thebookofshaders.com/12/ |
| Status marks | Wax seal with ribbon (on) and seal stain (off), from the Georgian Study. | see ../imperial/SOURCES.md |

trading.js also keeps a whitewashed lime plaster painter (limewash) from the first idea, unused in the preview.

# Trading Post skin (18th century, colonial Boston): sources

Derived from the Georgian Study (../imperial/): same laid paper, deckled edges, wax seal status marks and gold lettering, moved to a colonial trading office in Boston (Danny: red brick like Boston). Uses ../lib/textures.js and ../imperial/imperial.js.

Fonts (Google Fonts, open licence): Stardos Stencil (shipping marks), Libre Caslon Text (everything else).

| Texture | How it is made | Sources |
|---|---|---|
| Colonial red brick | Flemish bond: each course alternates stretcher and header, the next course shifted so each header sits over the middle of a stretcher. About half the headers are darker glazed bricks with a faint sheen (the checkered colonial look). Per-brick colour, fBm tone, one-pixel tooth, pits, softened edges, lit top-left arris; pale lime mortar set back, shadowed under each brick. Full screen resolution. | Wikipedia, Brickwork (Flemish bond), https://en.wikipedia.org/wiki/Brickwork#Flemish_bond ; Book of Shaders, Patterns, https://thebookofshaders.com/09/ ; Inigo Quilez, fBm, https://iquilezles.org/articles/fbm |
| Tea-chest header | Pale pine boards (the shared plank wood in dusty pine). Title stencilled like a shipping mark in red-brown, worn by a noise mask (dry-brush gaps). | Lode V., https://lodev.org/cgtutor/randomnoise.html ; Inigo Quilez, fBm |
| Ledger paper | Laid paper from the Georgian Study, sun-faded paler, deckled; stains 33% per sheet, fading before the edge. | Wikipedia, Laid paper, https://en.wikipedia.org/wiki/Laid_paper |
| Woven cane buttons | Flat rattan strips in a calm, tight plain weave (Danny: the first try was far too noisy): wider strips, only a hairline between them, gentle light where a strip rises and shade where it dives under, almost no grain; a smooth sanded band behind the words; dark varnished rim in CSS. Each button at its own size. | Foundry Modo, Weave procedural, https://learn.foundry.com/modo/content/help/pages/shading_lighting/shader_items/weave.html |
| Red lacquer panel | Deep red lacquer box lid, sun-faded toward one side, faint crazing along Worley cell borders, worn gilt line pressed in. At the card's own size. | POV-Ray, Crackle pattern, https://www.povray.org/documentation/view/3.6.1/372/ ; Book of Shaders, Cellular noise, https://thebookofshaders.com/12/ |
| Status marks | Wax seal with ribbon (on) and seal stain (off), from the Georgian Study. | see ../imperial/SOURCES.md |

trading.js also keeps a whitewashed lime plaster painter (limewash) from the first idea, unused in the preview.

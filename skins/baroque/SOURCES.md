# Baroque Court skin: sources

Derived from the Georgian Study (../imperial/): same laid paper (no chain lines), deckled edges and wax seal status marks, moved to a Central European court of the 1700s (Vienna, Dresden). Uses ../lib/textures.js and ../imperial/imperial.js; new painters in baroque.js (TFBar).

| Texture | How it is made | Sources |
|---|---|---|
| Walnut panelling | The shared plank wood (oakTable) in European walnut: warm grey-brown, darker streaks, close grain, oiled. All the wood rules apply. Full screen resolution. | Lode V., Texture Generation using Random Noise, https://lodev.org/cgtutor/randomnoise.html ; Wikipedia, Juglans regia, https://en.wikipedia.org/wiki/Juglans_regia |
| Stucco frieze | Smooth cream lime stucco: slow fBm tone, a little darker toward the bottom, a very fine one-pixel tooth; two gilt astragals (round gold mouldings) along top and bottom drawn with a polished-gold gradient and a shadow. Title in gilt Fraktur (UnifrakturMaguntia) with the shared .gilt gold. | Wikipedia, Stucco, https://en.wikipedia.org/wiki/Stucco ; Wikipedia, Fraktur, https://en.wikipedia.org/wiki/Fraktur ; Inigo Quilez, fBm, https://iquilezles.org/articles/fbm |
| Laid paper | The Georgian Study's laidPaper with opt.chain 0 (Danny saw chain lines as stray vertical lines in the Trading Post), deckled edge, stains at 33%. | Wikipedia, Laid paper, https://en.wikipedia.org/wiki/Laid_paper |
| Porcelain buttons | Each button painted at its own size: white glaze with a faint cool tint, lighter at the top, edge falling away from the light, rare pinhole; a soft window reflection top left; a hand-painted cobalt line inset (corners nudged by a fraction of a pixel, like a brush); cobalt dots at each end clear of the text (opt.textW); a gilt rim. Lettering in cobalt (CSS). | Wikipedia, Meissen porcelain, https://en.wikipedia.org/wiki/Meissen_porcelain |
| Crimson velvet panel | Painted at the hero card's size: two crimsons mixed by a slow fBm "crush" field (pile brushed different ways), a one-pixel pile speckle, sheen where the pile is brushed, darker toward the edges; a gold galloon braid border of diagonal twill strokes with its shadow on the velvet. | Wikipedia, Velvet, https://en.wikipedia.org/wiki/Velvet ; Wikipedia, Galloon, https://en.wikipedia.org/wiki/Galloon |
| Wax seals | The Georgian Study's waxSeal: On = red seal with green ribbon, Off = the stain where a seal had been. | (see ../imperial/SOURCES.md) |

Round 2 (Danny): the velvet read as a CG render of red clouds; crush contrast cut to about a fifth and the sheen to about a fifth, so the velvet is an even crimson with only a faint pile change.
Round 3 (Danny asked which country; Dresden, Saxony): wall moved from walnut to cut Elbe sandstone ashlar (TFBar.ashlar: 92 px courses, blocks about 200-300 px, thin lime joints, per-block tone, sand grain, faint tooling, rare iron bands, lit/shadowed arrises). Walnut painter kept.
Round 4 (Danny: stone in the Lake Constance region carried far more relief than American brick): ashlar now has relief from a height map: ragged bevelled edges (7 px), a rough tooled face (fBm, about 14 px of depth), recessed shadowed joints, lit from the top left by the height map's slope (opt.relief to scale it).
Round 5: relief lighting was inverted (Danny); slope sign fixed so block faces rise toward the light (lit upper-left bevels, shadowed lower-right).
Round 6 (Danny: more stone mass than mortar): joints cut to a 1 px hairline, bevel 5 px; ashlar was fitted tight with joints of a few millimetres.
Round 7: wall darkened like the Trading Post (CSS 50% black overlay plus the soft radial shade). Danny may do the same for all backgrounds.

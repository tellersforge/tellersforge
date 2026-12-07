# Medieval Hall skin: sources

A great hall or scriptorium of the high and late Middle Ages. Uses ../lib/textures.js and ../imperial/imperial.js (laidPaper as vellum, deckle, waxSeal); new painters in medieval.js (TFMed).

| Texture | How it is made | Sources |
|---|---|---|
| Rubble-stone wall | Worley cells (wider than tall) as roughly squared stones; a height map domes each stone up from the lime mortar with a rough fBm face; lit from the top left by the height map's slope (same method as the Baroque ashlar); per-stone limestone tone. Wall darkened 50% in CSS like the other skins. | Book of Shaders, Cellular noise, https://thebookofshaders.com/12/ ; Wikipedia, Rubble masonry, https://en.wikipedia.org/wiki/Rubble_masonry ; Inigo Quilez, fBm, https://iquilezles.org/articles/fbm |
| Oak beam with iron straps | oakTable opt.oneBoard in dark aged oak; forged iron straps every ~340 px: hammer dents (Worley), lit left edge, dark right edge, two domed nail heads, shadow cast to the right. Title in Grenze Gotisch (blackletter). | Lode V., Texture Generation using Random Noise, https://lodev.org/cgtutor/randomnoise.html ; Wikipedia, Blackletter, https://en.wikipedia.org/wiki/Blackletter |
| Vellum | laidPaper in vellum cream (#e8d9b5), chain 0, deckle, stains at 33%. | Wikipedia, Vellum, https://en.wikipedia.org/wiki/Vellum |
| Forged iron buttons | Blackened iron plate per button: hammer dents (Worley f1), soft tone, lit upper-left and dark lower-right edges, domed rivets at each end clear of the text (opt.textW). Pale tinned lettering in CSS. | Wikipedia, Wrought iron, https://en.wikipedia.org/wiki/Wrought_iron |
| Wool tapestry panel | Weft-faced weave: vertical warp ribs about 2 px apart (sine), wool speckle, hatching where two woad blues blend (fBm threshold plus a 2-colour hatch), madder red border with an ochre stripe. | Wikipedia, Tapestry, https://en.wikipedia.org/wiki/Tapestry |
| Wax seals | The Georgian Study's waxSeal. | (see ../imperial/SOURCES.md) |

## Round 2 (Danny's notes, 2026-12-07)

- Stone read as generic CG: rebuilt as coursed rubble with irregular stone sizes, a rounded-rectangle outline wobbled at two scales, a small tilt per stone, a greyer palette and gritty mortar with shading in the joints.
- Iron texture on the beam straps was wrong, and the buttons did not read as forged iron: both now share one iron colour (faint hammer facets from Cells, mill-scale blotches, tiny pits, sparse rust specks) and round domed rivet heads lit from the top left.
- Tapestry looked computer generated: the darker blended patches are gone; only the fine woven rib and thread speckle remain on an even field.
- Vellum unchanged (approved).
- Buttons round 3 (Danny: wrought iron is beaten into shape, so edges are never straight and the face is pitted and dented): each plate now has a ragged outline (two noise scales) on a clear background with its own soft cast shadow, an edge thinned by the hammer, round hammer dents (fewer and shallower under the words) and small pits, all as a height map lit from the top left.
- Buttons round 4 (Danny): letters struck into the iron with a silvery sheen (silver gradient clipped to the letters, shadow upper-left rim, lit lower-right rim); a soft satin sheen of grey metal on the lit high points between dents (oiled, hand-rubbed finish), hollows and pits stay dark.
- Mortar (Danny): sandy texture. Lime mortar is roughly three parts sharp sand to one part lime (Wikipedia, Lime mortar), so the joint face is now a field of one-screen-pixel sand grains in the height map, each with its own tint (quartz, ochre, dark flint), plus the odd small pebble, all lit from the top left.
- Stone edges (Danny: a line border like a cartoon): the outline came from a step in the height map (mortar sunk 3 px straight down, and each stone's tilt not fading at its edge). Now the mortar is packed up against each stone and the stone's dome and tilt start from zero at its edge, so there is no step; edge pixels blend stone and mortar over about one screen pixel, and the joint is no longer darkened along its middle. Edges show only by the change in colour, grain and light.
- Mortar sand softened halfway (Danny): grain and pebble relief halved, grain tints pulled halfway back toward the mortar colour.
- Iron sheen made readable (Danny couldn't see it): a soft diagonal satin band across the upper-left of each plate on high ground, plus small sharp glints on slopes facing the light (dent rims, edges); sheen colour a brighter grey-silver.
- Button dents and pits at half depth (Danny).
- Iron sheen set halfway between the faint first try and the stronger second (Danny).
- Beam straps (Danny): now painted by the same beaten-iron painter as the buttons (ragged edges, shallow dents and pits, satin sheen and glints, own cast shadow), stood on end and run past the beam's top and bottom; ironPlate takes opt.rivets [[x,y],...] and opt.rivetR.

Approved by Danny 2026-12-07 ("lock the theme").

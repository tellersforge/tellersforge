# Captain's Cabin skin (18th century, tropical pirates): sources

Derived from the Georgian Study (../imperial/): same laid paper, deckled edges, wax seal status marks and gold tooling, moved to an 18th-century captain's cabin in the tropics. Uses ../lib/textures.js and ../imperial/imperial.js.

Fonts (Google Fonts, open licence): IM Fell Great Primer SC (name board; the Fell types are 17th-century English), Libre Caslon Text (everything else).

| Texture | How it is made | Sources |
|---|---|---|
| Teak deck | The shared plank wood (all of Danny's wood rules) in salt-bleached silver-gold, with drying cracks; seams caulked as a shipwright did: oakum (tarred hemp) driven in and payed with hot pitch, drawn as wider seams of glossy black pitch, lighter along the middle where it bulges (oakTable opt.pitch, opt.gap). Full screen resolution. | Lode V., https://lodev.org/cgtutor/randomnoise.html |
| Painted name board | Teak painted sea green along the board, worn through in patches (fBm threshold) and first at the edges, a pale lip at chipped paint edges, brush streak noise in the paint. Painted at the header's own size. | Inigo Quilez, fBm, https://iquilezles.org/articles/fbm |
| Tarred rope | Three-strand lay: slanted round strands repeating along the rope (one shape per tile along a line), lit on top, dark in the grooves, the whole rope shaded as a cylinder, one-pixel fibres along each strand, tar in patches. Each twist stands out as its own round bump on both edges of the rope (Danny), so the outline is scalloped, never a straight line. | Book of Shaders, Patterns, https://thebookofshaders.com/09/ |
| Sea chart paper | Laid paper (laid and chain lines, foxing, aged rim) a shade more yellow, deckled edges; any sheet may carry a water, ink or blood stain (33%, rolled per sheet, fades before its edge). | Wikipedia, Laid paper, https://en.wikipedia.org/wiki/Laid_paper ; Inigo Quilez, fBm |
| Verdigris brass buttons | Shared brass (speckle + short motion blur, kept faint so it never reads as wood), sharp sheen band in CSS, crisp, strong green-blue verdigris along the rim and in a few cellular-noise blooms, never under the lettering (text width measured). Stamped dark lettering. | Lode V., Random Noise ; Book of Shaders, Cellular noise, https://thebookofshaders.com/12/ |
| Ship's log cover | Shared leather in sea-worn brown (softened considerably per Danny: emboss 0.12, creases close to the base colour, spots 0.15, 1.5 px feather, brightness 1.1), one pale tide line where sea water dried (an fBm level line) with a faint salt bloom inside, at a third of the first strength (Danny), one gold fillet pressed in. Painted at the card's own size. | Autodesk Maya, Leather node, https://download.autodesk.com/us/maya/2011help/files/Shading_Nodes_Leather.htm |
| Status marks | Wax seal with ribbon (on) and seal stain (off), from the Georgian Study. | see ../imperial/SOURCES.md |

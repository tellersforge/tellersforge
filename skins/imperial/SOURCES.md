# Imperial skin: sources

Mireth's Empire, drawn as a Georgian study (Danny: "think more along the lines of 1700s English, with some Roman touches"). The Georgians borrowed from Rome themselves, which gives the Roman touches: Portland stone cut with Roman capitals and Roman capitals. Mahogany writing desk, laid paper with deckled edges, red morocco book-label buttons, a tooled green morocco writing inlay for the hero card, signal jewels in brass bezels (lit or dark).

Fonts (Google Fonts, open licence): Cinzel (Roman capitals, cut into the stone), Libre Caslon Text (everything else; Caslon was the type of 1700s England).

| Texture | How it is made | Sources |
|---|---|---|
| Mahogany writing desk | The shared plank table (wood rings, all of Danny's wood rules) in deep red-brown, close grain, no nails; French-polish sheen in CSS. Painted at full screen resolution. | Lode V., https://lodev.org/cgtutor/randomnoise.html |
| Portland stone frieze | Cream-grey limestone: fBm tone, one-pixel grain, small Worley cells as the round ooid grains, rare bright shell flecks, lit and shadowed mouldings. Lettering cut in CSS (dark upper edge, lit lower edge). Painted at the header's own size. | Book of Shaders, Cellular noise, https://thebookofshaders.com/12/ ; Inigo Quilez, fBm, https://iquilezles.org/articles/fbm |
| Laid paper | Close laid lines across and wider chain lines down (from the paper mould's wires), soft tone, foxing, darker aged rim, one-pixel tooth, deckled edge as a clip-path. No printed ruling. Painted at each sheet's own size. | Wikipedia, Laid paper, https://en.wikipedia.org/wiki/Laid_paper ; Inigo Quilez, fBm |
| Red morocco label buttons | Like the title labels on a Georgian book spine: the shared leather (Worley cells) in red, fine grain, soft emboss (0.2), pared edges darker, a gold double fillet pressed in (light and dark edge), a gold dot at each end clear of the lettering (measured from the text width), gold-leaf lettering in CSS. Each button painted at its own size. Replaced Wedgwood-style jasper (Danny: too ornate); the jasper painter stays in imperial.js. | Autodesk Maya, Leather node, https://download.autodesk.com/us/maya/2011help/files/Shading_Nodes_Leather.htm ; Book of Shaders, Cellular noise, https://thebookofshaders.com/12/ |
| Tooled morocco inlay | The shared leather (Worley cells) in deep green (emboss 0.245, brightness 1.1, 1 px feather: Danny's earlier leather steps, green and saturation kept), painted at the panel's own size so nothing repeats, with a gold double fillet and corner dots. | Autodesk Maya, Leather node, https://download.autodesk.com/us/maya/2011help/files/Shading_Nodes_Leather.htm ; Book of Shaders, Cellular noise |

Roman concrete, if it is ever used, must show period aggregate (tuff, brick bits, white lime clasts in warm lime mortar), never modern grey concrete (Danny's rule). Background: MIT, Roman concrete lime clasts, https://news.mit.edu/2023/roman-concrete-durability-lime-casts-0106

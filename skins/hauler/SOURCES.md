# Deep Hauler skin: sources

Far-future era, working-freighter style. A cargo ship decades in service: rubber deck mat, brushed aluminium panels, worn hazard paint, frosted backlit acrylic keys. Kept clear of known looks (no rounded colour bars, no green CRT text, no chrome bridge).

Fonts (Google Fonts, open licence): Saira Stencil One (stencilled on the header beam), Chakra Petch (panel labels and keys), Barlow (text), Share Tech Mono (numbers).

| Texture | How it is made | Sources |
|---|---|---|
| Rubber deck mat | A raised round stud in every grid tile, every other row shifted half a tile. Studs are a height map lit from the top left. Dust in the low ground, rubbed stud tops where feet pass, one-pixel matte grain. Painted at full screen resolution. | Book of Shaders, Patterns, https://thebookofshaders.com/09/ ; Shapes, https://thebookofshaders.com/07/ |
| Brushed aluminium | Grey gradient, fine noise smeared along one direction (motion blur) at screen-pixel size, a few long faint scratches, a one-pixel bevel, socket-head screws in the corners. Each panel is painted for its own size. | Purdy, "Brushed aluminum", https://purdy.gatech.edu/wp-content/uploads/2012/07/brushed_aluminum.pdf ; "Scratched and brushed surfaces", https://www.moddb.com/tutorials/scratched-and-brushed-surfaces-embossed-effects |
| Worn hazard paint | Diagonal stripes from fract() of a diagonal coordinate, over dark brushed steel. One wear noise plus a threshold removes paint, more along the band edges; thin dark rim where the paint layer ends. | Book of Shaders, Patterns ; Procedural wear from A to Z in Blender, https://docs.google.com/document/u/2/d/1fWaorEppgDpnP08XbTKipR7S0JdARZgoMI9ApmCmBa4/mobilebasic ; Substance 3D Painter, Metal Edge Wear, https://experienceleague.adobe.com/en/docs/substance-3d-painter/using/effects/generators/metal-edge-wear |
| Frosted backlit acrylic | Smoked acrylic with a frosted face (one-pixel light and dark specks), soft light from behind, lit top edge, glowing engraved lettering. The hero display is the same acrylic, edge-lit. | Josh W. Comeau, "Next-level frosted glass with backdrop-filter", https://www.joshwcomeau.com/css/backdrop-filter/ ; web.dev, backdrop-filter, https://web.dev/articles/backdrop-filter |

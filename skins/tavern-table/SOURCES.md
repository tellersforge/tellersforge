# Tavern Table skin: texture sources

Fantasy era, "Tavern Table" style. All textures are painted by `textures.js` at load time. No picture files.

| Texture | Technique | Source followed |
|---|---|---|
| Oak plank table | Wood rings (distance from a tree centre + turbulence, through a sine/fraction), squeezed sideways for plank figure; plank layout, knots, bevels and dirt from the parchment.js desk recipe | Lode Vandevenne, "Texture Generation using Random Noise", https://lodev.org/cgtutor/randomnoise.html ; Inigo Quilez, "fBm", https://iquilezles.org/articles/fbm |
| Parchment | Clustered log-uniform blob mottles, fine grain, stains, tint, torn clip-path edges, drop shadow on outline | Danny's parchment.js recipe (project thread "Write up parchment.js texture recipe", 2026-12-05) |
| Tooled leather | Worley cellular noise F2-F1 for pebble cells and creases, larger cell layer for deep creases, fBm colour "spottyness", domain warp, height-map lighting | The Book of Shaders ch. 12, https://thebookofshaders.com/12/ ; S. Worley, "A Cellular Texture Basis Function", SIGGRAPH 1996 ; Autodesk Maya Leather node parameters, https://download.autodesk.com/us/maya/2011help/files/Shading_Nodes_Leather.htm ; Inigo Quilez, "Domain warping", https://iquilezles.org/articles/warp |
| Aged brass | Per-pixel noise + horizontal motion blur (two box passes, wrapping), stroke length adjustable (Danny: short strokes read as sanded/brushed metal); CSS sheen gradient; cellular tarnish spots | "Scratched and brushed surfaces" tutorial (JediKnight.net, mirrored), https://www.moddb.com/tutorials/scratched-and-brushed-surfaces-embossed-effects ; Book of Shaders ch. 12 |

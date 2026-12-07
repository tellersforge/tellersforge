# Wildlands skin: texture sources

Post-apocalyptic era, salvage style. Painted by `wildlands.js` using the shared helpers in `../lib/textures.js`.
Kept clear of any Fallout look (no vault colours, no green screen text); see project IP rule.

| Texture | Technique | Source followed |
|---|---|---|
| Barn boards | Shared plank table (lodev wood rings, squeezed) in a grey dried palette; drying cracks where slow along-grain noise crosses its midpoint, in fBm patches; nail heads with rust halos at board ends | https://lodev.org/cgtutor/randomnoise.html ; "Creating old wood planks in Substance 3D Designer", https://www.adobe.com/learn/substance-3d-designer/web/creating-old-wood-planks-in-substance-3d-designer |
| Manila card | fBm colour blotches + ~14,000 faint short fibre strokes at random angles, wrapped for a seamless tile; masking-tape strips with ragged clip-path ends | Quilez fBm, https://iquilezles.org/articles/fbm ; parchment.js "many faint layers" lesson |
| Rusted corrugated steel | Sine ridges lit from the left; galvanised spangle from big Worley cells; rust where noise + downward streaks + valley bias passes a threshold, with patch-to-patch strength (67-93%), part-dull colours, and drawn as pixel-sized speckles (each screen pixel is rust or metal at random, odds = rust amount) over a light tint; painted at devicePixelRatio; Worley pits | OpenGL 4 Shading Language Cookbook, "Creating a rusted metal effect", https://www.packtpub.com/en-GR/product/opengl-4-shading-language-cookbook-9781789342253/chapter/using-noise-in-shaders-9/section/creating-a-rusted-metal-effect-ch09lvl1sec88 ; Book of Shaders ch. 12 |
| Chipped porcelain enamel | Glossy even colour coat over a near-black ground coat; small sharp chips from one shared wear fBm (coat > ground ring > rusted steel); chip edge thickness lit toward top-left; CSS sharp window reflection, rolled dark rim, rounded corners; each button painted at its own size with chips only near its rim, sparse, never under the text (Danny) | "Procedural wear from A to Z in Blender", https://docs.google.com/document/u/2/d/1fWaorEppgDpnP08XbTKipR7S0JdARZgoMI9ApmCmBa4/mobilebasic |

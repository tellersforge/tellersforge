# Gothic Haven: sources and notes

Skin 10, in Danny's most-played order: modern-day gothic horror (the night-world of vampire games is a mood reference only; nothing is copied from any game).

Setting: an old city house kept by something that never sees the sun; the modern night, elegant and cold.

| Element | Texture | How it is painted | Sources |
|---|---|---|---|
| Wall | Black marble (Nero Marquina style) | Round 2 (Danny: the sine veins read as CG lightning): veins are healed fractures, drawn as cell borders (Worley F2-F1) of a stretched, domain-warped cell field with a small extra wander so no edge is straight; hard one-pixel edge, no glow; main fractures 0.6-4.6 px wide, varying along their length, some segments nearly gone, gathered in wandering bands; sparse fine hairlines on a second cell field; calcite not one flat white. Large slabs, half-bond, each with its own vein direction; hairline joints, polished arris. Darkened 50% like every wall. | https://thebookofshaders.com/12/, https://iquilezles.org/articles/warp/, https://en.wikipedia.org/wiki/Marble |
| Header | Piano-black lacquer band | Near textureless (faint orange-peel), depth from a soft top glow and a window reflection; silver bead mouldings read from their reflections. Title silver (.silver CSS gradient). | https://en.wikipedia.org/wiki/Lacquer |
| Pages | Mourning card | Georgian Study laidPaper, bone ivory #ece6da, chain 0, cut straight; black mourning border (2 px + hairline) in CSS. | https://en.wikipedia.org/wiki/Mourning |
| Buttons | Garnet cabochons | Pill-shaped dome in a silver bezel: dark wine above, light exiting low on the far side glows red, a soft window crescent near the top left. | https://en.wikipedia.org/wiki/Cabochon, https://en.wikipedia.org/wiki/Garnet |
| Hero card | Maroon leather | Georgian Study morocco in maroon #4e1c1e (Danny: not everything black; not violet; maroon), soft leather (emboss 0.12, bigCrease 0.1, feather 1.5), silver fillet; bright silver lettering. | https://thebookofshaders.com/12/ |
| Status | Candles | Ivory stub with a drip; On = flame (blue root, white-yellow core, orange tip) with halo; Off = snuffed wick with a smoke wisp. | |

Fonts: Pirata One (title), Cormorant SC (headings), Cormorant Garamond (body). Google Fonts, OFL.
- Polished marble reflects the room (Danny): a soft blurred window with cross bars and a broad glare, added under the veins (then doubled in strength, Danny); each slab has a slightly different tilt, so the reflection jumps a little at every joint.

Approved by Danny 2026-12-07 ("lock it. we may decide to modify this if players give feedback").

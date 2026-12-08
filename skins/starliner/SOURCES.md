# Star Liner: sources

Space opera, far future: the bridge of a capital warship in a galactic empire. The big space-opera films are a mood reference only; no look, names, symbols, lettering or art is copied from them.

Every texture is painted in code (`starliner.js`, `TFStar`) from noise and a seed, using the shared library in `../lib/textures.js`.

| Texture | How it is made | Sources |
|---|---|---|
| Steel wall panels | Pressed steel panels in courses; each course and panel rolls its own size, tone and fittings (vent grille, raised plate). Satin paint, brushed grain, lit top-left bevels, dark seams. Recessed light-strip courses spill cool light onto nearby panels. | [Inigo Quilez, fBm](https://iquilezles.org/articles/fbm), [Sheet metal](https://en.wikipedia.org/wiki/Sheet_metal), [Cove lighting](https://en.wikipedia.org/wiki/Cove_lighting) |
| Deck band | Glossy dark plating read from its reflections: soft sheen band, faint joints, light strip along the foot. | [Specular reflection](https://en.wikipedia.org/wiki/Specular_reflection) |
| Console panels | Chunky grey steel frame with cut corners and corner screws, holding a matte black face a step below; control groups framed with thin printed lines (CSS). | [Control panel (engineering)](https://en.wikipedia.org/wiki/Control_panel_(engineering)), [Chamfer](https://en.wikipedia.org/wiki/Chamfer) |
| Backlit buttons | Big flat frosted lenses (cream, red, blue) lit by incandescent bulbs, not LEDs: warm, brightest over the bulb, soft falloff, colour washing toward yellow-white at the hot centre; bulb position rolled per button. | [Incandescent light bulb](https://en.wikipedia.org/wiki/Incandescent_light_bulb), [Black-body radiation](https://en.wikipedia.org/wiki/Black-body_radiation) |
| Readout display | Near-black screen deep in a steel bezel, inner shadow, faint amber glow, faint glass reflection. No grid. | [Bezel](https://en.wikipedia.org/wiki/Bezel) |
| Indicator lamps | Round frosted lens with a pea bulb behind it: hot yellow-white centre to amber when on, dull red lens with a glint when off. | [Pilot light](https://en.wikipedia.org/wiki/Pilot_light_(electrical)) |

Fonts (Google Fonts, SIL Open Font License): Oxanium, Titillium Web.

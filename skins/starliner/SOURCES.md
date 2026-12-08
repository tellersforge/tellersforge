# Star Liner: sources

Space opera, far future: the bridge of a capital warship in a galactic empire. The big space-opera films are a mood reference only; no look, names, symbols, lettering or art is copied from them.

Every texture is painted in code (`starliner.js`, `TFStar`) from noise and a seed, using the shared library in `../lib/textures.js`.

| Texture | How it is made | Sources |
|---|---|---|
| Steel wall panels | Pressed steel panels in courses; each course and panel rolls its own size, tone and fittings (vent grille, raised plate). Satin paint, brushed grain, lit top-left bevels, dark seams. Recessed light-strip courses spill cool light onto nearby panels. | [Inigo Quilez, fBm](https://iquilezles.org/articles/fbm), [Sheet metal](https://en.wikipedia.org/wiki/Sheet_metal), [Cove lighting](https://en.wikipedia.org/wiki/Cove_lighting) |
| Deck band | Glossy dark plating read from its reflections: soft sheen band, faint joints, light strip along the foot. | [Specular reflection](https://en.wikipedia.org/wiki/Specular_reflection) |
| Console panels | Satin grey steel with cut corners, bevels, recessed inset line, flush hex-socket corner screws clear of text. | [Chamfer](https://en.wikipedia.org/wiki/Chamfer), [Hex key](https://en.wikipedia.org/wiki/Hex_key) |
| Square keys | Dark grey moulded keys with broad lit top/left and dark bottom/right bevels, in a black recess, cut corners. | [Keyboard technology](https://en.wikipedia.org/wiki/Keyboard_technology) |
| Readout display | Near-black screen deep in a steel bezel, inner shadow, faint green glow, faint glass reflection. No grid. | [Bezel](https://en.wikipedia.org/wiki/Bezel) |
| Indicator lamps | Square lens in a steel bezel; lit green for On, dark red lens with a glint for Off. | [Pilot light](https://en.wikipedia.org/wiki/Pilot_light_(electrical)) |

Fonts (Google Fonts, SIL Open Font License): Oxanium, Titillium Web.

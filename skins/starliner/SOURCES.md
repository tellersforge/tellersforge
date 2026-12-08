# Star Liner: sources

Space opera, far future: the bridge of a capital warship in a galactic empire. The big space-opera films are a mood reference only; no look, names, symbols, lettering or art is copied from them.

Every texture is painted in code (`starliner.js`, `TFStar`) from noise and a seed, using the shared library in `../lib/textures.js`.

| Texture | How it is made | Sources |
|---|---|---|
| Steel wall panels | Tall narrow panels of a few common types (banded trapezoid plate, split trapezoids with louvres, equipment panel, lit slot grille), arranged the way such sets are built; grille slot lengths rolled per panel so none match a film panel. Distance-field shapes with bevels lit top-left; grille light spills onto neighbours. | [Inigo Quilez, 2D distance functions](https://iquilezles.org/articles/distfunctions2d/), [Sheet metal](https://en.wikipedia.org/wiki/Sheet_metal), [Set construction](https://en.wikipedia.org/wiki/Set_construction) |
| Deck band | Glossy dark plating read from its reflections: soft sheen band, faint joints, light strip along the foot. | [Specular reflection](https://en.wikipedia.org/wiki/Specular_reflection) |
| Console panels | Chunky grey steel frame with cut corners and corner screws, holding a matte black face a step below; control groups framed with thin printed lines (CSS). | [Control panel (engineering)](https://en.wikipedia.org/wiki/Control_panel_(engineering)), [Chamfer](https://en.wikipedia.org/wiki/Chamfer) |
| Backlit buttons | Big flat frosted lenses (cream, red, blue) in simple shapes: rectangles carry their legend; true circles, regular hexagons and regular octagons have the label printed beside them lit by incandescent bulbs, not LEDs: warm, brightest over the bulb, soft falloff, colour washing toward yellow-white at the hot centre; bulb position rolled per button. | [Incandescent light bulb](https://en.wikipedia.org/wiki/Incandescent_light_bulb), [Black-body radiation](https://en.wikipedia.org/wiki/Black-body_radiation) |
| Readout display | Near-black screen deep in a steel bezel, inner shadow, faint amber glow, faint glass reflection. No grid. | [Bezel](https://en.wikipedia.org/wiki/Bezel) |
| Indicator lamps | Round frosted lens with a pea bulb behind it: hot yellow-white centre to amber when on, dull red lens with a glint when off. | [Pilot light](https://en.wikipedia.org/wiki/Pilot_light_(electrical)) |
| Dead controls | Decorative strips of non-working hardware (square lamp banks, toggles, slide lever, knurled knob, hex/oct jewels), mix and order rolled per strip; canvas paths and gradients. About 45% of the lit lamps blink slowly and out of step (0.9 to 2.6 s per cycle), fading in and out like warming bulbs; off when the system asks for reduced motion. | [Toggle switch](https://en.wikipedia.org/wiki/Switch#Toggle_switch), [Knurling](https://en.wikipedia.org/wiki/Knurling), [Greeble](https://en.wikipedia.org/wiki/Greeble) |

Fonts (Google Fonts, SIL Open Font License): Oxanium, Titillium Web.

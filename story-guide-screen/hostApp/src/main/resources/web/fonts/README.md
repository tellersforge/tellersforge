# Skin fonts

The fonts the app's skins use (skins/ in the Teller's Forge project). All are free fonts from Google Fonts
(github.com/google/fonts), shipped here so the app works with no internet. Each font's licence file sits beside it:
SIL Open Font License 1.1 (`OFL-*.txt`), Apache 2.0 (`LICENSE-*.txt`) or the Ubuntu Font Licence (`UFL-*.txt`).

| Skin | Fonts |
|---|---|
| Tavern Table | IM Fell English, Alegreya |
| Wildlands | Rye, Permanent Marker, Kalam, Roboto Slab |
| Deep Hauler | Saira Stencil One, Chakra Petch, Barlow, Share Tech Mono |
| Georgian Study | Cinzel, Libre Caslon Text |
| Captain's Cabin | IM Fell Great Primer SC, Libre Caslon Text |
| Trading Post | Cinzel, Libre Caslon Text |
| Baroque Court | UnifrakturMaguntia, EB Garamond |
| Medieval Hall | Grenze Gotisch, Cardo |
| Investigator's Office | Limelight, Special Elite, Libre Baskerville |
| Gothic Haven | Pirata One, Cormorant SC, Cormorant Garamond |
| Star Liner | Oxanium, Titillium Web |
| Cathedral Ship | UnifrakturCook, Cinzel, Crimson Pro, VT323 |
| Neon Alley | Tilt Neon, Rajdhani, IBM Plex Sans, IBM Plex Mono |
| Border Town | Sancreek, Rye, Old Standard TT, Patrick Hand |
| Inventor's Workshop | Cinzel Decorative, Josefin Sans, Spectral, Courier Prime |
| Gothic Manor | Pirata One, IM Fell English SC, IM Fell English, Cormorant Garamond |
| Roman Villa | Marcellus SC, Gentium Book Plus, Architects Daughter, Cinzel |
| Scribe's Hall | Metamorphous, Crimson Text, Tenor Sans |
| Tea House | Yuji Boku, Zen Old Mincho, Shippori Mincho |
| Warlord's Hold | Germania One, Vollkorn, Vollkorn SC |
| Desert Refuge | Syncopate, Saira Semi Condensed, Alegreya Sans, Share Tech Mono |
| Philosopher's Stoa | Aboreto, Forum, GFS Didot |
| Deep Sea Salon | Bodoni Moda, Sorts Mill Goudy |
| Garden Pavilion | Lalezar, Amiri |
| Scholar's Studio | Noto Serif TC, Lora |
| Teak House | Chonburi, Taviraj |
| Haveli Court | Rozha One, Martel |
| Hill Country House | Bellefair, Frank Ruhl Libre |
| Mammoth Camp | Overlock, Alegreya Sans |
| Rainforest Shelter | Coustard, Alegreya Sans |
| Shell Beach Camp | Bree Serif, Alegreya Sans |
| Ochre Cliff Camp | Rakkas, Alegreya Sans |
| Snow House | Gentium Book Plus, Alegreya Sans |
| Victorian Parlour | Playfair Display, Libre Baskerville |
| Florentine Studio | Cinzel, Cormorant Garamond |
| Counting House | Texturina, Goudy Bookletter 1911 |
| House of Learning | El Messiri, Amiri |
| Salt Road House | Unna, Lora |
| Stone Enclosure | Fraunces, Source Serif 4 |
| Jungle Palace | Inknut Antiqua, Faustina |
| Mountain Hall | Rufina, Petrona |
| Cliff Dwelling | Alike Angular, Noticia Text |
| Cedar Plank House | Gelasio, Literata |
| Woodland Longhouse | Lustria, Merriweather |
| Mountain Castle | Almendra, Sorts Mill Goudy |
| Galvanic Laboratory | Bodoni Moda, Newsreader |
| Topsy-Turvy Parlour | Berkshire Swash, Alice |
| Resistance Bunker | Black Ops One, Chivo |
| Rocket Diner | Righteous, Questrial |
| Underworld Forge | Eczar, Domine |
| Lakeside Camp Cabin | Alfa Slab One, Karla |
| City Loft | Archivo Black, Work Sans |
| Research Lab | Michroma, Inter |
| Farmhouse Kitchen | Alfa Slab One, Lora |
| Subway Station | Oswald, Source Sans 3 |

Alegreya and Roboto Slab are published as one variable font each; the Regular and SemiBold files here are fixed
instances cut from them with fontTools (`varLib.instancer --remove-overlaps`), which the licences allow. Keep `--remove-overlaps`: without it the letters keep overlapping outline pieces, which the desktop app draws as pale patches.

The Android app carries a copy in `androidApp/src/main/assets/fonts/`.

The fonts of the skins after Deep Hauler (files named `Family-<weight>[i].ttf`) were fetched and cut by
`tools/skins/fetch_fonts.py`: Latin letters and signs only, overlaps removed, one file per weight the skin uses.
Their list is `tools/skins/fonts.json`, made by `tools/skins/gen_looks.py` from the skins' previews.
Those skins are desktop only for now (Android shows them as Plain), so they are not in the Android assets.

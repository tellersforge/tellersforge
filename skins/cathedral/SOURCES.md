# Cathedral Ship: sources

Grimdark future fantasy: the chapel deck of a vast, ancient warship built like a cathedral. The big grimdark science-fantasy wargames and books are a mood reference only; no look, names, symbols, lettering or art is copied from them, and none of their signature icons (skulls, eagles, cogs) appear.

Every texture is painted in code (`cathedral.js`, `TFCath`) from noise and a seed, using `../lib/textures.js`, `../imperial/imperial.js` and `../medieval/medieval.js` (its beaten wrought-iron painter: all iron here follows Danny's wrought-iron rules, beaten into shape with ragged edges, pitted and dented, satin only on lit high points).

| Texture | How it is made | Sources |
|---|---|---|
| Nave wall | Bays of dark coursed stone (each its own width) with fluted round piers; tall equilateral pointed-arch windows, wide bays with two lancets and an oculus. Glass pieced from a warped cell field in lead cames with saddle bars, mostly blue and ruby, laid out as medallions with pale borders. The glass is a separate layer above the wall darkening, with a soft bloom, and tints the nearby stone. | [Lancet window](https://en.wikipedia.org/wiki/Lancet_window), [Stained glass](https://en.wikipedia.org/wiki/Stained_glass), [Book of Shaders, Cellular noise](https://thebookofshaders.com/12/) |
| Iron band | Separate plates of beaten wrought iron (Medieval painter), riveted where they meet and blackened, clamped between worn brass strips with domed rivets. | [Mill scale](https://en.wikipedia.org/wiki/Mill_scale), [Inigo Quilez, fBm](https://iquilezles.org/articles/fbm) |
| Framed parchment | Shared parchment sheet toned older, smoke-darkened edges, in a frame of four riveted bars of beaten wrought iron, blackened, with cast brass corner caps. | [Parchment](https://en.wikipedia.org/wiki/Parchment) |
| Brass plate buttons | Shared brass painter (short strokes, tarnish), large clipped plate whose edge shows only by its bevel and soft cast shadow (no outline, Danny), hand-polished middle, rivets kept clear of the letters. | [Brass](https://en.wikipedia.org/wiki/Brass), [Tarnish](https://en.wikipedia.org/wiki/Tarnish) |
| Phosphor screen | Green phosphor tube in a heavy brass bezel: dark edges, soft central glow, curved corners. No scanlines or repeats. | [Monochrome monitor](https://en.wikipedia.org/wiki/Monochrome_monitor), [Phosphor](https://en.wikipedia.org/wiki/Phosphor) |
| Seals and prayer strips | Georgian Study wax seal with parchment tails; pinned to the pages and used for status (seal = On, stain = Off). | [Sealing wax](https://en.wikipedia.org/wiki/Sealing_wax) |

Fonts (Google Fonts, SIL Open Font License): UnifrakturCook, Cinzel, Crimson Pro, VT323.

# Skin fonts

The fonts the app's skins use (skins/ in the Teller's Forge project). All are free fonts from Google Fonts
(github.com/google/fonts), shipped here so the app works with no internet. Each font's licence file sits beside it:
SIL Open Font License 1.1 (`OFL-*.txt`) or Apache 2.0 (`LICENSE-*.txt`).

| Skin | Fonts |
|---|---|
| Tavern Table | IM Fell English, Alegreya |
| Wildlands | Rye, Permanent Marker, Kalam, Roboto Slab |
| Deep Hauler | Saira Stencil One, Chakra Petch, Barlow, Share Tech Mono |

Alegreya and Roboto Slab are published as one variable font each; the Regular and SemiBold files here are fixed
instances cut from them with fontTools (`varLib.instancer --remove-overlaps`), which the licences allow. Keep `--remove-overlaps`: without it the letters keep overlapping outline pieces, which the desktop app draws as pale patches.

The Android app carries a copy in `androidApp/src/main/assets/fonts/`.

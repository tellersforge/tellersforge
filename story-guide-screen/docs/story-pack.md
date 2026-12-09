# Story packs: how a story gets into the app

A story is **one `.zip` file**. Inside it:

- `story.md`: the story's game data, written like a wiki page (below).
- Pictures, in any folder (for example `pictures/`). The story file points at them.
- Optionally a licence file. The licence and credits lines in `story.md` are required either way.
- Optionally `context-map.md`: the AI helper's context map for the story (format in `ai-helper.md`).

The zip may also hold everything inside one top folder (what you get when you zip a folder). In the host app, press **Open story zip…** in the Story panel. The app checks the zip, keeps a copy with the game (`story.zip` in the game's folder), and shows the story's encounters in the Combat panel.

## The story file

```markdown
# The Old Mill

- **Licence:** CC BY 4.0
- **Credits:** Written by A. Writer.
- **Dice:** d20
- **Skin:** Tavern Table

Any other text, such as the story itself, is ignored by the app.

## Heroes

### Wren
- **Life** 12 · **Attack** 10 · **Courage** 10 · **Luck** 9
- **Items:**
  - Rope
  - Torch ×3: burns for an hour

## Creatures

### Mill Rat
![Mill Rat](pictures/mill-rat.jpg)
- **Life** 4 · **Attack** 9 · **Dodge** 9 · **Armour** 0 · **Courage** 14
- **Notes:** Bites 1d4, then runs.

### Landshark
- **Wiki:** burrowing-landshark
- **Life** 30

## Encounters

### In the cellar
- **Place:** Under the mill
- **Creatures:** Mill Rat ×2, Landshark
- **Notes:** The rats flee when the landshark surfaces.
```

Rules:

- **Title and licence:** the `# ` line is the story's name. `Licence` and `Credits` lines are required, because every story carries its own (the hard division rule).
- **Dice:** `d20` or `d100`, the edition of the rules the story's numbers are written for. Left out, it means d20. The d100 rules aren't finished yet; the app tracks numbers the same way for both.
- **Skin:** the app's look for this story: `Tavern Table` (fantasy), `Wildlands` (post-apocalyptic), `Deep Hauler` (far-future sci-fi) or `Plain` (the original black screen). Left out, it means Plain. The Story Guide can switch the look in the app at any time; that pick is saved with the game and goes to every phone and browser.
- **Numbers lines:** every `**Name** number` on a line becomes a stat the app tracks, in that order. `Threat` is shown in notes, not tracked. Courage sets the turn order; a wiki-style `**Attributes:** … COU 14` line also works.
- **Items:** a nested list under `**Items:**`, one item per line: `Name`, then optionally `×count`, then optionally `: note`.
- **Wiki creatures:** `**Wiki:** page-name` takes a creature from the wiki Bestiary (the page's file name without `.md`). Numbers written below it replace the wiki's. The heading is the name players see.
- **Encounters:** `**Creatures:**` lists creatures by their heading names, comma separated, with `×count` for more than one.
- **Pictures:** `![words](path)` under a creature or encounter. The picture must be in the zip.
- **Maps and scenery:** an optional `## Pictures` section, one `### Name` per picture with its `![words](path)` line (for example `### World map`). The Story Guide can put these on the Table screen from the host's Table screen panel; encounter pictures are offered there too. Any of them can also be opened in the map editor, which hides the unexplored parts from the Table (see decisions.md, 2026-12-09 maps).
- Names must be unique within heroes, creatures and encounters.

The test story `sample-game/eggs-over-sunburn/story.md` is a full example.

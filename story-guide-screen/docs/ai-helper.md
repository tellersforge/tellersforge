# The AI helper (Milestone 4)

The AI helper is on the Story Guide's computer only. No AI runs on any phone, tablet or the Table screen, and nothing from the AI helper is ever sent to them. It sits in the third column of the host window.

## The two stages

**Prep (before the session), with a big online AI.** Press **Copy prep packet** and paste it into a large online AI such as Claude Opus. The packet holds the story file and the exact layout of a *context map*. Copy the map the AI writes back, then press **Paste context map**. The app checks it against the story (every scene, encounter and creature must exist) and keeps it with the game as `context-map.md`. A broken map is refused with a plain message and the old one stays. A story zip may also ship its own `context-map.md` beside `story.md`; a pasted map wins over it.

**Prep from a book (no story file yet).** In the Story panel press **Prep from a book…** and pick the adventure book (PDF, Word, ODT, RTF, TXT, Markdown or EPUB) and its map pictures (several files at once). The app adds the pictures to the game as maps, gathers everything in the game's `Prep files` folder, opens that folder, and copies a packet. Drag the files into a new chat with a big online AI, paste the packet and send. The AI answers with two parts, each after a marker line: `=== STORY FILE ===` (the game data in the story-pack layout, docs/story-pack.md, numbers only as the book gives them, no pictures) and `=== CONTEXT MAP ===`. Copy the whole reply and press **Paste prep result**: the app checks the story file, saves both as the game's `story.zip`, opens it, and uses the map as the game's context map. A reply without the markers still works if the map starts with `# Context map`.

**The book's own maps and pictures.** The packet also asks for a third part, `=== BOOK PICTURES ===`: one line per map or picture printed in the book (`- Map: <name>: page <n>`, `- Picture: <name>: page <n>`, pages counted as a PDF reader counts them). On **Paste prep result** the app cuts each one out of the book PDF (the page's biggest picture, or the whole page when it has none) and adds it to the game, so every map is ready in the map editor and every picture on the Table panel without picking files. A name the Story Guide already handed in as a map picture is left alone. A short PDF with "map" in its name picked for prep is a map sheet: its pages become maps too. **Add a map to this game…** also takes a PDF: up to 6 pages all become maps; for a longer one the app asks which pages.

**Maps the AI draws.** A fourth part, `=== DRAWN MAPS ===`, holds maps the AI draws as SVG vector pictures: a clean redraw of each attached or book map (named "<map> (drawn)"), drawn for play (roads, landmarks and the story's places brought out, clutter left out), and maps of places that had none. Each sits under `### <name>`, with `- Note:` lines for the Story Guide (what was unclear or guessed); the notes show under the map in the map editor. The app keeps the SVG: the Table's painting draws the vector afresh at full size however far it is zoomed (phones and browsers still get a JPEG). If the AI runs out of room it writes `MORE MAPS FOLLOW`; tell it to continue and press **Paste prep result** again with the next reply, which only adds the maps and re-reads the context map so their spots count. **Add a map** takes SVG files too.

**Names players see.** The Table and phones show a picture's name without catalog numbers, source words or dates ("BE039 Bestiary Bearded Drake" shows as "Bearded Drake"). A story creature with its own numbers still borrows the wiki Bestiary's picture when the wiki has a page by its name (also without leading words: "Young Bearded Drake" uses `bearded-drake`).

**Maps in prep (location tracking).** If the story has maps (its `## Pictures`), press **Save maps for the AI**: the app saves them as picture files and opens their folder. Drag them into the same AI chat as the prep packet. The packet asks the AI to add a `- **Map:** <map name> @ <% from left>, <% from top>` line to each scene it finds on a map (two maps: join with `;`). In live play:
- When the AI helper's scene changes (a scene button or travel), the party marker moves to that place on the map, as a draft in the map editor. With **Live** on and that map on the Table, the Table follows; otherwise nothing reaches the Table until the Story Guide sends it.
- When the Story Guide clicks the party marker onto a map near a scene's spot (within a tenth of the map), the AI helper's scene follows.
- The small local AI is told where the party is on the map and which places lie around it, with direction and distance ("Sunburn Springs: south-west, a fair way").

**Play (at the table), with the local AI.** The local AI (Ollama, the one already set up for the Writing Suite) runs live from the map. It never gets everything at once, only these layers, picked by the app:

1. **Scene card, always:** where the party is (first line: "THE PARTY IS AT: …"; the AI is told never to place them elsewhere), who is present, the dice edition, turn order and conditions in a fight.
2. **Stats, only for who is here:** the heroes, plus the creatures in the fight (or the fights possible in this scene).
3. **What has happened:** the running summary, the session log of accepted events, and the table talk since the last summary. Every 4 minutes, or after about 3,000 characters of talk, the local AI shrinks the talk into the summary and the raw talk is dropped.
4. **Drawers, only when the talk calls for them:** a drawer opens when someone says its name or one of its keywords, or names the place it belongs to.

The whole packet is kept to about 8,000 characters (drawers and the oldest talk are trimmed first), which suits small local models.

## What the Story Guide sees

- **Listening.** Off until the Story Guide presses **Start listening…** and confirms the players have agreed. While on, a red "Listening to the table" line shows. Sound is sent only to Whisper on the same computer and never saved.
- **Tips:** short, quiet notes. **Done** clears one.
- **Cards** with **Accept**, **Edit** and **Decline**. A card may carry one change: a hero's stat, a hero's item, a condition in a fight, or a story fight. Accept puts it into the game at once (the hero's player gets the usual notice) and writes the event in the session log. Edit changes the words and the number first. Anything the AI names that isn't in the game (an unknown hero or stat) turns the card into a plain event, so a wrong guess can never change the wrong number. Declined ideas aren't shown again.
- **Scene and travel.** "Set scene" says where the party is, with no roll. "Travel to …" moves the party along a road: the host rolls the road's chance (the one roll the app makes) and on a hit shows a travel encounter card to Accept or Decline.
- **Ask AI:** copies a packet (the layers plus the Story Guide's question) and opens the chosen online AI (Claude, ChatGPT, Gemini, or copy only) in the browser. No paid service hookup: the Story Guide pastes it in.
- **Add to the table talk:** type what happened when not listening, or to correct Whisper.
- **AI settings:** the Ollama address and model, the Whisper address, and whether tips come by themselves after new talk. Saved per computer in `~/Teller's Forge Screen/ai-settings.json`.
- **Ask AI browser:** "Browser: … ›" picks Chrome, Edge, Firefox or the system default, so the AI opens in the browser that is signed in. If the chosen browser can't be found, the default one opens and the panel says so.
- **Repeats are dropped:** a tip or card is not added again when it says the same as one already shown, accepted or declined: most of its words match, or it makes the same change, or it is about the same hero or creature and shares a key word once names are left out (word families count as one, so "charges" and "stampede" are the same idea). The same idea about another hero still shows.
- **No invented names:** the AI is told never to make up names, and the app checks: a tip, card or summary with a capitalised name found nowhere in the game (heroes, creatures, the story, the map) is dropped. Possessives and plurals of known names ("Wren's", "Roaches") are fine. A summary gets one retry naming the made-up names; if it still invents them, it is skipped and the talk kept. New characters and names need the owner's approval.

## Running hard, then resting

Every program in the suite that uses the local AI follows the same rule (owner, 2026-12-27):

- **Quality before speed.** While it works, the local AI may use the whole computer.
- **Then it lets go.** When the last waiting job is done, the app tells Ollama to unload the model, so the memory and the graphics card are free again. The next job loads it again. Only models this app used are unloaded.
- **The app stands by.** It waits up to 30 minutes for one answer, and shows moving dots with the time so far in the AI helper and Quests panels, so a slow answer never looks like a stuck app.

## Setting up the local AI

1. **Ollama** (local AI): already installed for the Writing Suite. A 4B model (such as gemma3:4b) answers in seconds, a 12B model gives better tips. Until the Story Guide picks a model in AI settings, the app picks the first *general* chat model installed (gemma3, llama3.x, qwen, mistral, phi), never a custom one such as a writing model. With no general model installed it asks the Story Guide to pick one.
2. **Whisper** (speech to text): unzip whisper.cpp's server (`whisper-server`, in the Windows release zips of whisper.cpp) and a model file (such as `ggml-base.en.bin`) into `~/Teller's Forge Screen/whisper` (subfolders are fine). **Start listening…** starts it by itself when it isn't running, like Ollama; it also finds it under `%LOCALAPPDATA%\Programs\whisper.cpp` or on the PATH. By hand it is:

   ```
   whisper-server -m ggml-base.en.bin --host 127.0.0.1 --port 8080
   ```

   The app sends 20-second pieces of sound to `http://127.0.0.1:8080/inference`, with the names of heroes, creatures and places as a hint. Almost silent pieces are skipped.

Without Ollama, everything except tips, cards and the summary still works (map, layers, travel, Ask AI). Without Whisper, type the talk instead.

## Checking it without the window

`gradlew :hostApp:aiCheck` opens the test story with its test map in a scratch folder (never the real games), shows the layers, rolls a travel encounter, and asks the real local AI for a summary, tips and cards. It writes `context.txt`, `ask-ai-packet.txt` and `prep-packet.txt` to `hostApp/build/ai-check/`. Settings: `TF_OLLAMA` and `TF_MODEL` (otherwise the model picked in AI settings, else the first general chat model). It ends with "AI CHECK PASSED", or "NO OLLAMA" when Ollama can't be reached.

## The context map format

```markdown
# Context map: The Old Mill

## Scenes

### The Mill Yard
- **Where:** Mud, a broken wheel, crows.
- **Present:** The miller.
- **Encounters:** In the cellar
- **Leads to:** The Cellar
- **Notes:** The miller lies about the rats.

## Drawers

### The miller's debt
- **Place:** The Mill Yard
- **Keywords:** money, debt
The miller owes the baron forty silver.

## Routes

### The Mill Yard to The Cellar
- **Chance:** 2 in 6
- **Cards:** Rats on the stairs

## Encounter cards

### Rats on the stairs
- **Creatures:** Mill Rat ×2
- **Text:** Rats pour down the stairs.
```

- Scenes, drawers and encounter cards need unique names. "Leads to", drawer "Place" and route ends name scenes exactly.
- **Chance:** `2 in 6`, `1/4` or `30%`. Roads work both ways.
- An encounter card has an **Encounter** (a story encounter), or **Creatures** (story creatures with `×count`), or only **Text** (something that happens).
- Drawer text is every line under the drawer that isn't a `**Field:**` line.

## Docking the online AI's window

After **Ask AI** opens the service, the app puts the AI's window beside the screen: the Story Guide screen on the left (62% of the screen width), the AI on the right. It looks for a browser window whose title names the service ("Claude", "ChatGPT" or "Gemini") for about 9 seconds, then also accepts the AI's own app, and gives up after 12 seconds with a plain note. **Put AI window beside screen** docks it again at any time; **After Ask AI** turns the automatic docking off (`dockAi` in `ai-settings.json`). Code: `hostApp/.../WindowDock.kt`.

- **Windows:** through the system's window calls (JNA `User32`).
- **Linux:** through `wmctrl` (`sudo apt install wmctrl`). Without it, the note says to install it. Wayland desktops may refuse to move other apps' windows; an X11 session works.

## Not done yet

- d100: the dice edition reaches every AI packet, so the AI is told not to use d20 maths. Check helpers wait for the d100 rules.


## Table preview

The host's Table panel shows a small copy of the Table screen, laid out as the landscape tablet lays it out. With **Preview first** on (the default), changes made in the Table panel (place, situation, scenery picture) wait in the preview, marked "Preview: not sent yet", until **Send to Table**; **Discard** drops them. Nothing in a waiting draft can be fetched by any screen. Turning Preview first off sends what waits and makes later changes go at once. A fight's turn order and the map editor's own Send to Table / Live always go at once (the map editor has its own preview).

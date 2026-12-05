# Teller's Forge: Digital Story Guide Screen (Concept)

*Concept only. No code yet. December 4, 2026.*
*By the Teller's Forge Collaboration Team.*

## 1. What it is

A free helper app for Teller's Forge Story Guides. It replaces the paper screen, the index cards and the scrap paper. It runs on the Story Guide's computer, and players can join from their own phones, tablets or laptops.

The goal is simple: it must be faster than index cards, quick to set up, and keep everyone looking at each other, not at screens.

**The host has final say.** Anything a client can do, the host can always do too. The host is the final authority over the game.

**Spoken aloud first.** Most of what happens in Teller's Forge is said out loud at the table. The app keeps track; it does not replace talking. If a hero is hurt, the player says so.

## 2. Who it is for

- Our own home table first.
- Then a polished, free public download for every Teller's Forge Story Guide. Because it is public, it needs to be clean, stable and easy to learn.

## 3. How it connects

- **The host.** The Story Guide's computer runs the main app. Windows first, then Debian Linux. Any host computer can also act as a client.
- **The clients.** Everyone else joins over home Wi-Fi. Android devices are clients only, with two modes: Player and Table. Other devices with a web browser can join too.
- **Joining.** Scan a QR code on the host screen. No accounts, no passwords.
- **No internet needed** to play. Everything runs over the home network.
- **The host is in charge.** The host does the math and holds the master copy of the game. The Table screen has no controls at all: the host runs it directly, and it is just an optional extra display. Player screens track their own character and stay in sync with the host (see section 4). No AI runs on any client.
- **Solo mode.** The host works fine with nobody connected, as a plain Story Guide screen.

## 4. The three screens

**Story Guide (host): sees everything.**
Notes, plot, all stats, enemy details, hidden info, the AI helper. Nothing leaves this screen unless the Story Guide pushes it.

**Player screen: my character.**
Character sheet, stats and inventory. The player screen keeps its own copy and stays in sync with the host:
- **Starting stats.** A player can enter their character on their own screen and send it up to the host. Once the Story Guide accepts it, the character is tracked in both places and kept in sync from then on.
- **Story Guide changes take effect right away.** The player gets a notification, not a request. Example: a hero is hit for 1d6, rolls a 2, and the Story Guide clicks the hero's Life down twice. The player's screen updates and shows "Life -2".
- **Player changes need the Story Guide's approval.** If a player spends an item or changes a stat, the Story Guide gets an Approve / Decline prompt, and the change only sticks once approved.
- **Restore point.** Each stat shows its full total beside the current number. Double-click the stat to restore it to that total. No separate button.

**Table screen: the big shared view.**
No buttons, no touch controls. The host decides everything it shows. It is optional.
For a large tablet in the middle of the table, or in front of the Story Guide. Broad info only:
- World map or local map
- Scenery and landscape pictures
- Combat tracking (whose turn it is)
- The current situation
- Pictures of creatures and enemies in an encounter

Heroes' health never shows here. It stays private to the Story Guide and that player's own screen.

## 5. Combat

- **Turn order** follows the Story Guide rules: Initiative equals Courage, highest acts first, no roll. The app sorts everyone by Courage and highlights whose turn it is. The Story Guide can override the order at any time by dragging fighters up or down, for ties or whenever the story calls for it (for example, a fighter who must go last).
- **Story Guide view:** heroes on one side, enemies on the other. Tap the attacker, then tap the target.
- **What players see:** only the two fighters involved, portraits facing each other, like a classic console RPG battle screen.
- **Battle groups instead of a grid.** Fighters stand in clusters ("at the bridge", "on the ridge"). Anyone out of reach of the current fighter is grayed out. No squares to count.
- **Vague health for players.** Players see "healthy, hurt, badly hurt" for enemies, not exact numbers.
- **Conditions count themselves down.** Poisoned for 3 rounds drops to 2, then 1, then clears, with a reminder.
- **Stat blocks inside the tracker.** Tap an enemy to see its full stats. No flipping through books.

## 6. Look and feel

- Works for any genre, fantasy to sci-fi. No fantasy-only styling.
- Mostly plain black frames that show what is needed and nothing else.
- Scene pictures, shop windows, inventories and illustrations, reusing existing Teller's Forge art.

## 7. Game data

- **Pulled straight from the Teller's Forge wiki files.** Creatures, gear, powers and rolls come from there, so nothing is typed twice. The app reads the wiki files as they are, with no separate cleaned-up copy. During prep, the large AI pulls what the game needs from the wiki and breaks it down into simple packets (scene cards, stats bundles, drawers) for the local AI.
- **Both editions:** d20 and d100. (d100 is not built yet, but the app must be ready for it.)
- **Story Guides' own stuff.** Add your own monsters, maps and pictures.
- **Save and resume.** Pause tonight, open next week, and everything is exactly where you left it.
- **Normal upkeep is built in:** loot, damage, healing and session recaps.

## 8. The AI helper (host only)

**What it does**
- Reads the plot notes, character stats and inventory.
- Listens to the table through speech-to-text (for example, Whisper), so it knows what is happening.
- Sends the Story Guide quiet tips in a message window.
- Suggests events or changes as a prompt with three buttons: **Accept**, **Edit**, **Decline**. Examples:
  - "Bill steps on a stick and makes a loud noise."
  - "Captain Sweatpants has been poisoned by the Blood Bug."
- Accepting updates the game right away (for example, adds the Poisoned condition).
- **Random encounters while traveling.** When the party travels from one place to another, the host rolls for a random encounter and shows it as a card the Story Guide can Accept or Decline. The big AI prepares the encounter cards during prep so the local AI can use them. Story Guides can also make their own by hand.

**Which AI**
The rule is: the smartest AI available, online or offline.
- **Offline:** the local AI already set up for the Writing Suite (Ollama). Live listening works best here, because it all stays on the computer.
- **Online, with no paid service hookup:** a window handler docks the AI's own app or a browser window beside the screen. The screen builds starter prompts and "game data packets" (the current scene, stats and recent events), and the Story Guide copies and pastes them in. Several AI services are supported, not just one.

**AI by stage**
The work is split into two stages, so each AI does what it is best at.

*Prep stage (before the session).* A large online AI, such as Claude Opus, helps plan the game and builds a **context map**:
- A **scene card** for each location or setting.
- A **stats bundle** for each planned encounter.
- **Drawers**: the rest of the material (plot, wiki entries, other places), sorted by location so it can be pulled out when needed.

*Play stage (at the table).* The local AI runs live from that map. It never gets everything at once, only these layers:
1. **Scene card, always in:** where we are, who is present, turn order, active conditions.
2. **Full stats, only for who is in the current scene** or encounter.
3. **Running summary:** every few minutes the local AI shrinks the table talk into a short summary, and the raw transcript is dropped.
4. **Drawers, only when the scene calls for them.** For example, the party asks about a town they haven't visited.

The app picks the layers by itself, based on where the party is on the map and which encounter is running.

**Listening and cost.** Whisper turns speech into text all session, on the computer, for free. The online AI is optional during play: an **Ask AI** button builds a copy-and-paste packet for it when the Story Guide wants a smarter answer.

**Privacy**
Players should agree before the app listens. Listening is off until the Story Guide turns it on, and the app shows clearly when it is on.

## 9. Lessons from Story Guides online

From a scan of forums and Reddit threads about digital GM tools:
- Must be faster than index cards, or people stop using it.
- Setup has to be quick.
- Players prefer vague enemy health.
- Conditions that count down on their own are a favorite.
- Stat blocks belong in the tracker.
- Avoid tools that need heavy prep.
- Avoid screens that pull attention away from the table.

## 10. First test version

Everything in this document, not a cut-down version. The host does the heavy work, the Table screen just displays, and player screens only sync character data, so there is no reason to hold parts back.

## 11. Open questions

None right now. All questions from the first draft are answered above.
